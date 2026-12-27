"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { CheckCircle2, Circle, X } from "lucide-react";

interface SetupChecklistBannerProps {
  appId?: string;
  hasGithubRepo: boolean;
  hasDevErrors: boolean;
  hasProdUrl: boolean;
  onOpenConnect: () => void;
}

export default function SetupChecklistBanner({
  appId = "default",
  hasGithubRepo,
  hasDevErrors,
  hasProdUrl,
  onOpenConnect,
}: SetupChecklistBannerProps) {
  const storageKey = `brexal_checklist_dismissed_${appId}`;
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setDismissed(localStorage.getItem(storageKey) === "1");
    }
  }, [storageKey]);

  const items = [
    { label: "Workspace & App created", done: true, actionText: "" },
    { label: "Connect GitHub Repo", done: hasGithubRepo, href: "/settings", actionText: "Connect" },
    { label: "Install Dev SDK & send event", done: hasDevErrors, onClick: onOpenConnect, actionText: "Setup" },
    { label: "Add Production URL", done: hasProdUrl, href: "/settings", actionText: "Add URL" },
  ];

  const completed = items.filter((i) => i.done).length;
  if (dismissed || completed === items.length) return null;

  const pct = Math.round((completed / items.length) * 100);

  return (
    <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-[0_1px_3px_rgba(17,18,20,0.03)] flex flex-col justify-between h-full">
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[15px] font-bold text-[#111214]">Setup Checklist</h3>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-bold text-slate-600">
              {completed}/{items.length}
            </span>
            <button
              type="button"
              onClick={() => {
                setDismissed(true);
                if (typeof window !== "undefined") localStorage.setItem(storageKey, "1");
              }}
              className="p-1 rounded-lg text-slate-400 hover:text-[#111214] hover:bg-slate-100 cursor-pointer"
              aria-label="Dismiss checklist"
            >
              <X size={13} />
            </button>
          </div>
        </div>

        <div className="w-full h-2 bg-violet-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-violet-600 rounded-full transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>

        <ul className="space-y-2.5 pt-1">
          {items.map((item) => (
            <li key={item.label} className="flex items-center justify-between gap-2 text-[13px]">
              <span className="flex items-center gap-2.5 min-w-0">
                {item.done ? (
                  <CheckCircle2 size={17} className="text-emerald-500 fill-emerald-500 text-white shrink-0" />
                ) : (
                  <Circle size={17} className="text-slate-300 shrink-0" />
                )}
                <span className={`truncate ${item.done ? "text-slate-700 font-medium" : "text-[#111214] font-semibold"}`}>
                  {item.label}
                </span>
              </span>
              {!item.done && item.href && (
                <Link
                  href={item.href}
                  className="text-xs font-bold text-violet-600 hover:text-violet-700 hover:underline shrink-0"
                >
                  {item.actionText}
                </Link>
              )}
              {!item.done && item.onClick && (
                <button
                  type="button"
                  onClick={item.onClick}
                  className="text-xs font-bold text-violet-600 hover:text-violet-700 hover:underline shrink-0 cursor-pointer"
                >
                  {item.actionText}
                </button>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
