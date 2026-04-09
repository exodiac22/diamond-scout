export interface RawJob {
  externalId: string;
  source: JobSource;
  title: string;
  organization: string | null;
  location: string | null;
  careerLevel: string | null;
  description: string | null;
  url: string;
}

export type JobSource = "teamworkonline" | "dayforce" | "mlb" | "fangraphs";

export interface Job {
  id: string;
  source: JobSource;
  external_id: string;
  title: string;
  organization: string | null;
  location: string | null;
  career_level: string | null;
  description: string | null;
  url: string;
  score: number | null;
  score_rationale: string | null;
  score_tags: string[] | null;
  status: JobStatus;
  first_seen: string;
  last_seen: string;
  is_active: boolean;
  notified_at: string | null;
  created_at: string;
}

export type JobStatus = "new" | "scored" | "applied" | "dismissed";

export interface ScrapeRun {
  id: number;
  source: string;
  started_at: string;
  completed_at: string | null;
  jobs_found: number;
  jobs_new: number;
  jobs_scored: number;
  jobs_notified: number;
  error: string | null;
  duration_ms: number | null;
}

export interface ScoreResult {
  score: number;
  rationale: string;
  tags: string[];
}

export interface ScrapeResult {
  source: JobSource;
  jobs: RawJob[];
  error: string | null;
  durationMs: number;
}
