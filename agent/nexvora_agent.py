#!/usr/bin/env python3
"""
Nexvora / BREXAL Server & Dev Agent
Monitors CPU, RAM, Disk, optional local dev port, process liveness, and log file error tailing.
"""

import os
import socket
import sys
import time
import argparse
import requests

try:
    import psutil
except ImportError:
    print("Error: psutil is not installed.")
    print("Please install it by running: pip install psutil")
    sys.exit(1)


def _check_port(port: int, host: str = "127.0.0.1") -> bool:
    try:
        with socket.create_connection((host, port), timeout=2):
            return True
    except OSError:
        return False


def _is_process_running(name: str) -> bool:
    target = name.lower()
    for proc in psutil.process_iter(["name", "cmdline"]):
        try:
            pname = (proc.info.get("name") or "").lower()
            cmdline = " ".join(proc.info.get("cmdline") or []).lower()
            if target in pname or target in cmdline:
                return True
        except (psutil.NoSuchProcess, psutil.AccessDenied):
            continue
    return False


def _send_error(base_url: str, headers: dict, env: str | None, message: str, url: str = "/agent", level: str = "error") -> None:
    payload = {
        "message": message,
        "url": url,
        "level": level,
        "severity": "high" if level == "error" else "medium",
    }
    if env:
        payload["environment"] = env
    try:
        requests.post(f"{base_url}/api/ingest/error", json=payload, headers=headers, timeout=5)
    except requests.RequestException:
        pass


def main():
    parser = argparse.ArgumentParser(description="BREXAL Server & Dev Agent")
    parser.add_argument('--key', required=True, help='Your BREXAL Client Key')
    parser.add_argument('--endpoint', default='http://127.0.0.1:5000/api/ingest/metrics', help='BREXAL Metrics API Endpoint')
    parser.add_argument('--interval', type=int, default=60, help='Interval in seconds between metrics')
    parser.add_argument('--env', choices=['development', 'production'], default=None, help='Target environment (development or production)')
    parser.add_argument('--watch-port', type=int, default=None, help='Local port to monitor for downtime (e.g. 3000 or 8000)')
    parser.add_argument('--watch-process', default=None, help='Process name/substring to monitor for crashes (e.g. uvicorn or node)')
    parser.add_argument('--log-file', default=None, help='Log file path to tail for ERROR/Exception/Traceback lines')
    args = parser.parse_args()

    base_url = args.endpoint.split("/api/")[0].rstrip("/")
    headers = {
        'Content-Type': 'application/json',
        'X-Nexvora-Key': args.key
    }

    log_offset = 0
    if args.log_file and os.path.isfile(args.log_file):
        log_offset = os.path.getsize(args.log_file)

    print("Starting BREXAL Server & Dev Agent...")
    print(f"Endpoint: {args.endpoint}")
    print(f"Interval: {args.interval} seconds")
    if args.watch_port:
        print(f"Watching port: {args.watch_port}")
    if args.watch_process:
        print(f"Watching process: {args.watch_process}")
    if args.log_file:
        print(f"Tailing log file: {args.log_file}")
    print("Press Ctrl+C to stop.\n")

    try:
        while True:
            cpu_percent = psutil.cpu_percent(interval=1)
            ram_percent = psutil.virtual_memory().percent
            disk_percent = psutil.disk_usage('/').percent

            payload = {
                'cpu_percent': cpu_percent,
                'ram_percent': ram_percent,
                'disk_percent': disk_percent
            }
            if args.env:
                payload['environment'] = args.env

            try:
                response = requests.post(args.endpoint, json=payload, headers=headers, timeout=5)
                if response.status_code == 201:
                    print(f"[{time.strftime('%Y-%m-%d %H:%M:%S')}] Metrics sent! CPU: {cpu_percent}%, RAM: {ram_percent}%, Disk: {disk_percent}%")
                else:
                    print(f"[{time.strftime('%Y-%m-%d %H:%M:%S')}] Failed to send metrics: {response.status_code} - {response.text}")
            except requests.exceptions.RequestException as e:
                print(f"[{time.strftime('%Y-%m-%d %H:%M:%S')}] Error connecting to BREXAL server: {e}")

            if args.watch_port and not _check_port(args.watch_port):
                msg = f"Dev port {args.watch_port} is unreachable (server may have crashed or stopped)"
                print(f"[{time.strftime('%Y-%m-%d %H:%M:%S')}] ALERT: {msg}")
                _send_error(base_url, headers, args.env, msg, url=f"port://{args.watch_port}", level="error")

            if args.watch_process and not _is_process_running(args.watch_process):
                msg = f"Watched process '{args.watch_process}' is not running"
                print(f"[{time.strftime('%Y-%m-%d %H:%M:%S')}] ALERT: {msg}")
                _send_error(base_url, headers, args.env, msg, url=f"process://{args.watch_process}", level="error")

            if args.log_file and os.path.isfile(args.log_file):
                try:
                    size = os.path.getsize(args.log_file)
                    if size < log_offset:
                        log_offset = 0
                    if size > log_offset:
                        with open(args.log_file, "r", encoding="utf-8", errors="replace") as lf:
                            lf.seek(log_offset)
                            new_lines = lf.readlines()
                            log_offset = lf.tell()
                        err_lines = [
                            ln.strip() for ln in new_lines
                            if any(tok in ln for tok in ("ERROR", "CRITICAL", "Exception", "Traceback"))
                        ]
                        if err_lines:
                            batch = [
                                {
                                    "message": ln[:500],
                                    "url": args.log_file,
                                    "level": "error",
                                    "severity": "high",
                                    "environment": args.env or "development",
                                }
                                for ln in err_lines[:50]
                            ]
                            requests.post(
                                f"{base_url}/api/ingest/errors/batch",
                                json={"errors": batch},
                                headers=headers,
                                timeout=5,
                            )
                            print(f"[{time.strftime('%Y-%m-%d %H:%M:%S')}] Shipped {len(batch)} error log line(s) from {args.log_file}")
                except OSError:
                    pass

            time.sleep(max(0, args.interval - 1))

    except KeyboardInterrupt:
        print("\nStopping BREXAL Server & Dev Agent.")


if __name__ == "__main__":
    main()
