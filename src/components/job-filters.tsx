"use client";

interface JobFiltersProps {
  source: string;
  minScore: string;
  status: string;
  onSourceChange: (value: string) => void;
  onMinScoreChange: (value: string) => void;
  onStatusChange: (value: string) => void;
}

export function JobFilters({
  source,
  minScore,
  status,
  onSourceChange,
  onMinScoreChange,
  onStatusChange,
}: JobFiltersProps) {
  const selectClasses =
    "bg-[var(--bg-card)] border border-[var(--border)] text-[var(--text-primary)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)] focus:border-transparent";

  return (
    <div className="flex flex-wrap gap-3">
      <select
        value={source}
        onChange={(e) => onSourceChange(e.target.value)}
        className={selectClasses}
      >
        <option value="">All Sources</option>
        <option value="teamworkonline">TeamWork Online</option>
        <option value="dayforce">Dayforce</option>
        <option value="mlb">MLB.com</option>
        <option value="fangraphs">FanGraphs</option>
      </select>

      <select
        value={minScore}
        onChange={(e) => onMinScoreChange(e.target.value)}
        className={selectClasses}
      >
        <option value="">All Scores</option>
        <option value="90">90+</option>
        <option value="80">80+</option>
        <option value="70">70+</option>
        <option value="50">50+</option>
      </select>

      <select
        value={status}
        onChange={(e) => onStatusChange(e.target.value)}
        className={selectClasses}
      >
        <option value="">All Statuses</option>
        <option value="new">New</option>
        <option value="scored">Scored</option>
        <option value="applied">Applied</option>
        <option value="dismissed">Dismissed</option>
      </select>
    </div>
  );
}
