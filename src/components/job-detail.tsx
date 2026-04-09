"use client";

import type { Job } from "@/lib/scrapers/types";
import { ScoreBadge } from "./score-badge";

interface JobDetailProps {
  job: Job;
  onClose: () => void;
  onStatusChange: (jobId: string, status: string) => void;
}

export function JobDetail({ job, onClose, onStatusChange }: JobDetailProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-xl max-w-2xl w-full mx-4 max-h-[85vh] overflow-hidden flex flex-col">
        <div className="flex items-start justify-between p-6 border-b border-[var(--border)]">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 mb-2">
              <ScoreBadge score={job.score} />
              <span className="text-xs text-[var(--text-secondary)] uppercase tracking-wider">
                {job.source}
              </span>
            </div>
            <h2 className="text-xl font-bold text-[var(--text-primary)] truncate">
              {job.title}
            </h2>
            {job.organization && (
              <p className="text-[var(--accent-blue)] mt-1">
                {job.organization}
              </p>
            )}
            {job.location && (
              <p className="text-[var(--text-secondary)] text-sm mt-1">
                {job.location}
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-2xl leading-none ml-4"
          >
            &times;
          </button>
        </div>

        {job.score_rationale && (
          <div className="px-6 py-4 bg-[var(--accent-blue)]/5 border-b border-[var(--border)]">
            <p className="text-sm text-[var(--text-secondary)]">
              <span className="font-semibold text-[var(--accent-blue)]">
                AI Analysis:
              </span>{" "}
              {job.score_rationale}
            </p>
            {job.score_tags && job.score_tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {job.score_tags.map((tag) => (
                  <span
                    key={tag}
                    className="text-xs px-2 py-0.5 rounded bg-[var(--accent-blue)]/10 text-[var(--accent-blue)] border border-[var(--accent-blue)]/20"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-6">
          {job.description ? (
            <div className="text-sm text-[var(--text-secondary)] leading-relaxed whitespace-pre-wrap">
              {job.description}
            </div>
          ) : (
            <p className="text-[var(--text-secondary)] italic">
              No description available. View the full posting for details.
            </p>
          )}
        </div>

        <div className="flex items-center justify-between p-6 border-t border-[var(--border)]">
          <div className="flex gap-2">
            <button
              onClick={() => onStatusChange(job.id, "applied")}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                job.status === "applied"
                  ? "bg-[var(--accent-green)]/20 text-[var(--accent-green)] border border-[var(--accent-green)]/30"
                  : "bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--accent-green)] border border-[var(--border)]"
              }`}
            >
              {job.status === "applied" ? "Applied" : "Mark Applied"}
            </button>
            <button
              onClick={() => onStatusChange(job.id, "dismissed")}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                job.status === "dismissed"
                  ? "bg-[var(--accent-red)]/20 text-[var(--accent-red)] border border-[var(--accent-red)]/30"
                  : "bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--accent-red)] border border-[var(--border)]"
              }`}
            >
              Dismiss
            </button>
          </div>
          <a
            href={job.url}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 bg-[var(--accent-blue)] text-white rounded-lg text-sm font-medium hover:bg-[var(--accent-blue)]/80 transition-colors"
          >
            View Posting &rarr;
          </a>
        </div>
      </div>
    </div>
  );
}
