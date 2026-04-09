"use client";

import { useState, useEffect, useCallback } from "react";
import type { Job } from "@/lib/scrapers/types";
import { JobTable } from "@/components/job-table";
import { JobFilters } from "@/components/job-filters";

interface DashboardStats {
  totalActive: number;
  avgScore: number;
  highScoreCount: number;
  lastScrape: string | null;
}

export default function Dashboard() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [triggering, setTriggering] = useState(false);

  const [source, setSource] = useState("");
  const [minScore, setMinScore] = useState("");
  const [status, setStatus] = useState("");

  const fetchJobs = useCallback(async () => {
    const params = new URLSearchParams();
    if (source) params.set("source", source);
    if (minScore) params.set("minScore", minScore);
    if (status) params.set("status", status);

    const res = await fetch(`/api/jobs?${params}`);
    const data = await res.json();
    setJobs(data.jobs ?? []);
    setStats(data.stats ?? null);
    setLoading(false);
  }, [source, minScore, status]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  async function handleTriggerScrape() {
    setTriggering(true);
    await fetch("/api/jobs/trigger", { method: "POST" });
    setTriggering(false);

    setTimeout(fetchJobs, 5000);
  }

  async function handleStatusChange(jobId: string, newStatus: string) {
    await fetch("/api/jobs", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobId, status: newStatus }),
    });
    fetchJobs();
  }

  function formatLastScrape(dateStr: string | null): string {
    if (!dateStr) return "Never";
    const d = new Date(dateStr);
    const now = new Date();
    const diffMin = Math.floor(
      (now.getTime() - d.getTime()) / (1000 * 60)
    );

    if (diffMin < 1) return "Just now";
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHours = Math.floor(diffMin / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <header className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-[var(--text-primary)]">
            <span className="text-[var(--accent-blue)]">{"\u25C6"}</span>{" "}
            Diamond Scout
          </h1>
          <p className="text-[var(--text-secondary)] text-sm mt-1">
            MLB Front Office Job Intelligence
          </p>
        </div>
        <button
          onClick={handleTriggerScrape}
          disabled={triggering}
          className="px-4 py-2 bg-[var(--accent-blue)] text-white rounded-lg text-sm font-medium hover:bg-[var(--accent-blue)]/80 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {triggering ? "Scraping..." : "Scan Now"}
        </button>
      </header>

      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <StatCard
            label="Active Jobs"
            value={String(stats.totalActive)}
            color="var(--accent-blue)"
          />
          <StatCard
            label="High Match (70+)"
            value={String(stats.highScoreCount)}
            color="var(--accent-green)"
          />
          <StatCard
            label="Avg Score"
            value={stats.avgScore > 0 ? String(stats.avgScore) : "—"}
            color="var(--accent-purple)"
          />
          <StatCard
            label="Last Scan"
            value={formatLastScrape(stats.lastScrape)}
            color="var(--accent-yellow)"
          />
        </div>
      )}

      <div className="mb-6">
        <JobFilters
          source={source}
          minScore={minScore}
          status={status}
          onSourceChange={setSource}
          onMinScoreChange={setMinScore}
          onStatusChange={setStatus}
        />
      </div>

      {loading ? (
        <div className="text-center py-16 text-[var(--text-secondary)]">
          <div className="inline-block w-8 h-8 border-2 border-[var(--accent-blue)] border-t-transparent rounded-full animate-spin mb-4" />
          <p>Loading jobs...</p>
        </div>
      ) : (
        <JobTable jobs={jobs} onStatusChange={handleStatusChange} />
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  color,
}: {
  label: string;
  value: string;
  color: string;
}) {
  return (
    <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-xl p-4">
      <p className="text-xs text-[var(--text-secondary)] uppercase tracking-wider mb-1">
        {label}
      </p>
      <p className="text-2xl font-bold" style={{ color }}>
        {value}
      </p>
    </div>
  );
}
