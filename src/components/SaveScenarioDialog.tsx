"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, Copy, ExternalLink, Loader2, Save, X } from "lucide-react";
import type { WorkloadInput } from "@/lib/types";

interface SaveScenarioDialogProps {
  open: boolean;
  onClose: () => void;
  workload: WorkloadInput;
  defaultName?: string;
}

export function SaveScenarioDialog({
  open,
  onClose,
  workload,
  defaultName = "",
}: SaveScenarioDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState(defaultName);
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedUrl, setSavedUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      setError(null);
      setSavedUrl(null);
      setCopied(false);
      if (defaultName && !name) setName(defaultName);
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Progressive enhancement fallback for click-outside dismiss where closedby is unsupported.
  const handleBackdropPointerDown = (
    e: React.PointerEvent<HTMLDialogElement>
  ) => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const rect = dialog.getBoundingClientRect();
    const isOutside =
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom;
    if (isOutside) {
      dialog.close();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (name.trim().length < 2) {
      setError("Please enter a scenario name (at least 2 characters).");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/scenarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim(),
          workload,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        details?: Record<string, string>;
        id?: string;
        url?: string;
      };

      if (!res.ok) {
        const firstDetail = data.details
          ? Object.values(data.details)[0]
          : undefined;
        setError(firstDetail || data.error || "Could not save scenario.");
        return;
      }

      if (data.url) {
        setSavedUrl(data.url);
      }
    } catch {
      setError("Network error while saving scenario. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const copyShareLink = async () => {
    if (!savedUrl) return;
    const fullUrl = `${window.location.origin}${savedUrl}`;
    await navigator.clipboard.writeText(fullUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="save-scenario-title"
      onClose={() => onClose()}
      onPointerDown={handleBackdropPointerDown}
      className="m-auto w-[min(92vw,30rem)] rounded-2xl border border-slate-200 bg-white p-0 shadow-2xl text-slate-900"
    >
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
        <h1 id="save-scenario-title" className="text-base font-semibold text-slate-900">
          Save & Share Scenario
        </h1>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close modal"
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="p-5">
        {savedUrl ? (
          <div className="space-y-4">
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4">
              <p className="text-sm font-semibold text-emerald-900">
                Scenario saved to cloud database!
              </p>
              <p className="text-xs text-emerald-700 mt-1">
                Anyone with this link can view the full report and live cost breakdown.
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
              <code className="text-xs font-mono text-slate-800 truncate flex-1">
                {savedUrl}
              </code>
              <button
                type="button"
                onClick={copyShareLink}
                className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 shrink-0"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    Copy
                  </>
                )}
              </button>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => dialogRef.current?.close()}
                className="px-3.5 py-2 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                Done
              </button>
              <Link
                href={savedUrl}
                onClick={() => dialogRef.current?.close()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700"
              >
                Open Shareable Page
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block">
              <span className="text-xs font-semibold text-slate-700">
                Scenario Name <span className="text-red-500">*</span>
              </span>
              <input
                type="text"
                required
                autoFocus
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Campus ERP - Exam Week"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-slate-700">
                Notes (optional)
              </span>
              <textarea
                rows={3}
                maxLength={240}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Add context for your team or viva evaluator..."
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm resize-none focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </label>

            {error && (
              <p
                role="alert"
                className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700 font-medium"
              >
                {error}
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => dialogRef.current?.close()}
                className="px-3.5 py-2 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" aria-hidden="true" />
                    Save Scenario
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </dialog>
  );
}
