"use client";

import { useState, useCallback } from "react";
import type { Job } from "@/lib/scrapers/types";
import { ScoreBadge } from "./score-badge";
import { JobDetail } from "./job-detail";

interface JobTableProps {
  jobs: Job[];
  onStatusChange: (jobId: string, status: string) => void;
}

type SortField = "score" | "title" | "organization" | "first_seen";
type SortDir = "asc" | "desc";

export function JobTable({ jobs, onStatusChange }: JobTableProps) {
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [sortField, setSortField] = useState<SortField>("score");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  const handleSort = useCallback(
    (field: SortField) => {
      if (sortField === field) {
        setSortDir((d) => (d === "asc" ? "desc" : "asc"));
      } else {
        setSortField(field);
        setSortDir("desc");
      }
    },
    [sortField]
  );

  const sorted = [...jobs].sort((a, b) => {
    const dir = sortDir === "asc" ? 1 : -1;
    switch (sortField) {
      case "score":
        return ((a.score ?? -1) - (b.score ?? -1)) * dir;
      case "title":
        return a.title.localeCompare(b.title) * dir;
      case "organization":
        return (a.organization ?? "").localeCompare(b.organization ?? "") * dir;
      case "first_seen":
        return (
          (new Date(a.first_seen).getTime() -
            new Date(b.first_seen).getTime()) *
          dir
        );
      default:
        return 0;
    }
  });

  const sortIcon = (field: SortField) => {
    if (sortField !== field) return "\u2195";
    return sortDir === "asc" ? "\u2191" : "\u2193";
  };

  function formatDate(dateStr: string): string {
    const d = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);

    if (diffHours < 1) return "Just now";
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  }

  function statusDot(status: string) {
    const colors: Record<string, string> = {
      new: "bg-[var(--accent-blue)]",
      scored: "bg-[var(--accent-purple)]",
      applied: "bg-[var(--accent-green)]",
      dismissed: "bg-gray-500",
    };
    return (
      <span
        className={`inline-block w-2 h-2 rounded-full ${colors[status] ?? "bg-gray-500"}`}
        title={status}
      />
    );
  }

  if (jobs.length === 0) {
    return (
      <div className="text-center py-16 text-[var(--text-secondary)]">
        <p className="text-lg">No jobs found matching your filters.</p>
        <p className="text-sm mt-2">
          Try adjusting filters or trigger a manual scrape.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="overflow-x-auto rounded-xl border border-[var(--border)]">
        <table className="w-full">
          <thead>
            <tr className="bg-[var(--bg-secondary)] border-b border-[var(--border)]">
              <th className="text-left px-4 py-3 text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider w-8">
                &nbsp;
              </th>
              <th
                className="text-left px-4 py-3 text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider cursor-pointer hover:text-[var(--text-primary)]"
                onClick={() => handleSort("score")}
              >
                Score {sortIcon("score")}
              </th>
              <th
                className="text-left px-4 py-3 text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider cursor-pointer hover:text-[var(--text-primary)]"
                onClick={() => handleSort("title")}
              >
                Title {sortIcon("title")}
              </th>
              <th
                className="text-left px-4 py-3 text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider cursor-pointer hover:text-[var(--text-primary)]"
                onClick={() => handleSort("organization")}
              >
                Organization {sortIcon("organization")}
              </th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider">
                Location
              </th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider">
                Source
              </th>
              <th
                className="text-left px-4 py-3 text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider cursor-pointer hover:text-[var(--text-primary)]"
                onClick={() => handleSort("first_seen")}
              >
                Found {sortIcon("first_seen")}
              </th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((job) => (
              <tr
                key={job.id}
                onClick={() => setSelectedJob(job)}
                className="border-b border-[var(--border)] hover:bg-[var(--bg-card)] cursor-pointer transition-colors"
              >
                <td className="px-4 py-3">{statusDot(job.status)}</td>
                <td className="px-4 py-3">
                  <ScoreBadge score={job.score} />
                </td>
                <td className="px-4 py-3 font-medium text-[var(--text-primary)] max-w-xs truncate">
                  {job.title}
                </td>
                <td className="px-4 py-3 text-[var(--accent-blue)] text-sm">
                  {job.organization ?? "—"}
                </td>
                <td className="px-4 py-3 text-[var(--text-secondary)] text-sm">
                  {job.location ?? "—"}
                </td>
                <td className="px-4 py-3">
                  <span className="text-xs px-2 py-0.5 rounded bg-[var(--bg-secondary)] text-[var(--text-secondary)] border border-[var(--border)]">
                    {job.source}
                  </span>
                </td>
                <td className="px-4 py-3 text-[var(--text-secondary)] text-sm">
                  {formatDate(job.first_seen)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selectedJob && (
        <JobDetail
          job={selectedJob}
          onClose={() => setSelectedJob(null)}
          onStatusChange={(jobId, status) => {
            onStatusChange(jobId, status);
            setSelectedJob(null);
          }}
        />
      )}
    </>
  );
}
