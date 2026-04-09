"use client";

interface ScoreBadgeProps {
  score: number | null;
}

export function ScoreBadge({ score }: ScoreBadgeProps) {
  if (score == null) {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-800 text-gray-400">
        Pending
      </span>
    );
  }

  const color =
    score >= 90
      ? "bg-green-500/20 text-green-400 border-green-500/30"
      : score >= 80
        ? "bg-blue-500/20 text-blue-400 border-blue-500/30"
        : score >= 70
          ? "bg-yellow-500/20 text-yellow-400 border-yellow-500/30"
          : score >= 50
            ? "bg-gray-500/20 text-gray-400 border-gray-500/30"
            : "bg-red-500/20 text-red-400 border-red-500/30";

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${color}`}
    >
      {score}
    </span>
  );
}
