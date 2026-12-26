"""Pure-Python Source Map v3 VLQ decoder and JS/TS stack-trace resolver."""

from __future__ import annotations

import json
import os
import re
from typing import Any, Optional

_BASE64_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"
_BASE64_MAP = {ch: idx for idx, ch in enumerate(_BASE64_CHARS)}

# Matches V8/Node/Chrome and Firefox stack frames:
#   at fnName (https://host/assets/app.min.js:1:4823)
#   at https://host/assets/app.min.js:1:4823
#   fnName@https://host/assets/app.min.js:1:4823
_FRAME_RE = re.compile(
    r"^(?P<prefix>\s*at\s+(?:(?P<fn>[^\s(]+)\s+\()?|(?P<ff_fn>[^@\s]*)@)"
    r"(?P<file>[^\s)]+):(?P<line>\d+):(?P<col>\d+)"
    r"(?P<suffix>\)?)\s*$"
)


def _safe_segment(value: str, fallback: str = "default") -> str:
    cleaned = re.sub(r"[^a-zA-Z0-9._-]", "_", (value or "").strip())
    return cleaned[:120] or fallback


def _decode_vlq_segment(segment: str) -> list[int]:
    values: list[int] = []
    shift = 0
    result = 0
    for ch in segment:
        digit = _BASE64_MAP.get(ch)
        if digit is None:
            continue
        continuation = digit & 32
        digit &= 31
        result += digit << shift
        if continuation:
            shift += 5
        else:
            is_negative = (result & 1) == 1
            decoded = result >> 1
            values.append(-decoded if is_negative else decoded)
            result = 0
            shift = 0
    return values


def _decode_mappings(mappings: str) -> list[list[tuple[int, int, int, int, Optional[int]]]]:
    """Decode Source Map v3 'mappings' string into per-line sorted segments.

    Each tuple is (generated_col, source_idx, orig_line_0based, orig_col_0based, name_idx).
    """
    lines: list[list[tuple[int, int, int, int, Optional[int]]]] = []
    source_idx = 0
    orig_line = 0
    orig_col = 0
    name_idx = 0

    for raw_line in mappings.split(";"):
        gen_col = 0
        line_entries: list[tuple[int, int, int, int, Optional[int]]] = []
        if raw_line:
            for seg in raw_line.split(","):
                if not seg:
                    continue
                fields = _decode_vlq_segment(seg)
                if not fields:
                    continue
                gen_col += fields[0]
                if len(fields) >= 4:
                    source_idx += fields[1]
                    orig_line += fields[2]
                    orig_col += fields[3]
                    current_name: Optional[int] = None
                    if len(fields) >= 5:
                        name_idx += fields[4]
                        current_name = name_idx
                    line_entries.append((gen_col, source_idx, orig_line, orig_col, current_name))
        line_entries.sort(key=lambda item: item[0])
        lines.append(line_entries)
    return lines


def _lookup_position(
    decoded_lines: list[list[tuple[int, int, int, int, Optional[int]]]],
    line_1based: int,
    col_1based: int,
    sources: list[str],
    names: list[str],
    sources_content: list[Optional[str]],
) -> Optional[dict[str, Any]]:
    line_idx = line_1based - 1
    col_idx = max(0, col_1based - 1)
    if line_idx < 0 or line_idx >= len(decoded_lines):
        return None
    entries = decoded_lines[line_idx]
    if not entries:
        return None

    best = None
    for entry in entries:
        if entry[0] <= col_idx:
            best = entry
        else:
            break
    if best is None:
        best = entries[0]

    _, src_idx, orig_line, orig_col, nm_idx = best
    if src_idx < 0 or src_idx >= len(sources):
        return None

    source_snippet = None
    if src_idx < len(sources_content) and isinstance(sources_content[src_idx], str):
        src_lines = sources_content[src_idx].splitlines()
        if 0 <= orig_line < len(src_lines):
            source_snippet = src_lines[orig_line].strip()[:240]

    return {
        "original_file": sources[src_idx],
        "original_line": orig_line + 1,
        "original_column": orig_col + 1,
        "name": names[nm_idx] if (nm_idx is not None and 0 <= nm_idx < len(names)) else None,
        "source_snippet": source_snippet,
    }


def _load_map_for_file(
    app_id: str,
    release: Optional[str],
    file_path: str,
    sourcemaps_root: str = "sourcemaps",
) -> Optional[dict[str, Any]]:
    safe_app = _safe_segment(app_id, "unknown")
    base_name = os.path.basename(file_path.split("?")[0].split("#")[0])
    if not base_name:
        return None

    candidate_releases: list[str] = []
    if release:
        candidate_releases.append(_safe_segment(release, "latest"))
    candidate_releases.append("latest")

    candidate_names = [
        base_name if base_name.endswith(".map") else f"{base_name}.map",
    ]
    for rel in candidate_releases:
        rel_dir = os.path.join(sourcemaps_root, safe_app, rel)
        if not os.path.isdir(rel_dir):
            continue
        for cname in candidate_names:
            full_path = os.path.join(rel_dir, _safe_segment(cname, cname))
            if os.path.isfile(full_path):
                try:
                    with open(full_path, "r", encoding="utf-8") as fh:
                        return json.load(fh)
                except Exception:
                    return None
    return None


def resolve_stack_trace(
    app_id: str,
    release: Optional[str],
    stack_trace: str,
    sourcemaps_root: str = "sourcemaps",
) -> tuple[Optional[str], list[dict[str, Any]]]:
    """Resolve minified JS/TS stack trace lines using uploaded .map files.

    Returns (resolved_stack_str_or_None, list_of_resolved_frame_dicts).
    """
    if not stack_trace or not app_id:
        return None, []

    cache: dict[str, Optional[tuple[list[Any], list[str], list[str], list[Optional[str]]]]] = {}
    resolved_lines: list[str] = []
    resolved_frames: list[dict[str, Any]] = []
    any_resolved = False

    for raw_line in stack_trace.splitlines():
        match = _FRAME_RE.match(raw_line)
        if not match:
            resolved_lines.append(raw_line)
            continue

        file_path = match.group("file")
        line_num = int(match.group("line"))
        col_num = int(match.group("col"))
        fn_name = match.group("fn") or match.group("ff_fn") or ""

        if file_path not in cache:
            map_data = _load_map_for_file(app_id, release, file_path, sourcemaps_root)
            if map_data and isinstance(map_data.get("mappings"), str):
                decoded = _decode_mappings(map_data["mappings"])
                sources = list(map_data.get("sources") or [])
                names = list(map_data.get("names") or [])
                sources_content = list(map_data.get("sourcesContent") or [])
                cache[file_path] = (decoded, sources, names, sources_content)
            else:
                cache[file_path] = None

        cached = cache[file_path]
        if not cached:
            resolved_lines.append(raw_line)
            continue

        pos = _lookup_position(cached[0], line_num, col_num, cached[1], cached[2], cached[3])
        if not pos:
            resolved_lines.append(raw_line)
            continue

        any_resolved = True
        display_fn = pos["name"] or fn_name or "<anonymous>"
        resolved_loc = f"{pos['original_file']}:{pos['original_line']}:{pos['original_column']}"
        resolved_lines.append(f"    at {display_fn} ({resolved_loc})")
        if pos["source_snippet"]:
            resolved_lines.append(f"      > {pos['source_snippet']}")

        resolved_frames.append({
            "generated": f"{os.path.basename(file_path)}:{line_num}:{col_num}",
            "original_file": pos["original_file"],
            "original_line": pos["original_line"],
            "original_column": pos["original_column"],
            "name": display_fn,
            "source_snippet": pos["source_snippet"],
        })

    if not any_resolved:
        return None, []
    return "\n".join(resolved_lines), resolved_frames
