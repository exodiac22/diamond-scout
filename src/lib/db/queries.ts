import { createServerClient } from "@/lib/supabase";
import type { RawJob, Job, JobSource } from "@/lib/scrapers/types";

export async function upsertJobs(rawJobs: RawJob[]): Promise<{
  total: number;
  newCount: number;
}> {
  const supabase = createServerClient();
  let newCount = 0;

  for (const raw of rawJobs) {
    const compositeId = `${raw.source}:${raw.externalId}`;

    const { data: existing } = await supabase
      .from("jobs")
      .select("id")
      .eq("id", compositeId)
      .single();

    if (existing) {
      await supabase
        .from("jobs")
        .update({ last_seen: new Date().toISOString(), is_active: true })
        .eq("id", compositeId);
    } else {
      await supabase.from("jobs").insert({
        id: compositeId,
        source: raw.source,
        external_id: raw.externalId,
        title: raw.title,
        organization: raw.organization,
        location: raw.location,
        career_level: raw.careerLevel,
        description: raw.description,
        url: raw.url,
        status: "new",
        is_active: true,
      });
      newCount++;
    }
  }

  return { total: rawJobs.length, newCount };
}

export async function getUnscoredJobs(): Promise<Job[]> {
  const supabase = createServerClient();

  const { data, error } = await supabase
    .from("jobs")
    .select("*")
    .is("score", null)
    .eq("is_active", true)
    .order("created_at", { ascending: true });

  if (error) throw new Error(`Failed to fetch unscored jobs: ${error.message}`);
  return (data ?? []) as Job[];
}

export async function updateJobScore(
  jobId: string,
  score: number,
  rationale: string,
  tags: string[]
): Promise<void> {
  const supabase = createServerClient();

  const { error } = await supabase
    .from("jobs")
    .update({
      score,
      score_rationale: rationale,
      score_tags: tags,
      status: "scored",
    })
    .eq("id", jobId);

  if (error) throw new Error(`Failed to update score for ${jobId}: ${error.message}`);
}

export async function getUnnotifiedHighScoreJobs(
  threshold: number
): Promise<Job[]> {
  const supabase = createServerClient();

  const { data, error } = await supabase
    .from("jobs")
    .select("*")
    .gte("score", threshold)
    .is("notified_at", null)
    .eq("is_active", true)
    .order("score", { ascending: false });

  if (error) throw new Error(`Failed to fetch unnotified jobs: ${error.message}`);
  return (data ?? []) as Job[];
}

export async function markJobNotified(jobId: string): Promise<void> {
  const supabase = createServerClient();

  const { error } = await supabase
    .from("jobs")
    .update({ notified_at: new Date().toISOString() })
    .eq("id", jobId);

  if (error) throw new Error(`Failed to mark notified: ${error.message}`);
}

export async function markStaleJobsInactive(
  source: JobSource,
  maxStaleHours: number = 48
): Promise<number> {
  const supabase = createServerClient();
  const cutoff = new Date(Date.now() - maxStaleHours * 60 * 60 * 1000).toISOString();

  const { data, error } = await supabase
    .from("jobs")
    .update({ is_active: false })
    .eq("source", source)
    .eq("is_active", true)
    .lt("last_seen", cutoff)
    .select("id");

  if (error) throw new Error(`Failed to mark stale jobs: ${error.message}`);
  return data?.length ?? 0;
}

export async function getActiveJobs(filters?: {
  source?: JobSource;
  minScore?: number;
  status?: string;
}): Promise<Job[]> {
  const supabase = createServerClient();

  let query = supabase
    .from("jobs")
    .select("*")
    .eq("is_active", true)
    .order("score", { ascending: false, nullsFirst: false });

  if (filters?.source) {
    query = query.eq("source", filters.source);
  }
  if (filters?.minScore != null) {
    query = query.gte("score", filters.minScore);
  }
  if (filters?.status) {
    query = query.eq("status", filters.status);
  }

  const { data, error } = await query;
  if (error) throw new Error(`Failed to fetch active jobs: ${error.message}`);
  return (data ?? []) as Job[];
}

export async function updateJobStatus(
  jobId: string,
  status: string
): Promise<void> {
  const supabase = createServerClient();

  const { error } = await supabase
    .from("jobs")
    .update({ status })
    .eq("id", jobId);

  if (error) throw new Error(`Failed to update status: ${error.message}`);
}

export async function logScrapeRun(run: {
  source: string;
  jobsFound: number;
  jobsNew: number;
  jobsScored: number;
  jobsNotified: number;
  error: string | null;
  durationMs: number;
}): Promise<void> {
  const supabase = createServerClient();

  const { error } = await supabase.from("scrape_runs").insert({
    source: run.source,
    completed_at: new Date().toISOString(),
    jobs_found: run.jobsFound,
    jobs_new: run.jobsNew,
    jobs_scored: run.jobsScored,
    jobs_notified: run.jobsNotified,
    error: run.error,
    duration_ms: run.durationMs,
  });

  if (error) throw new Error(`Failed to log scrape run: ${error.message}`);
}

export async function getDashboardStats(): Promise<{
  totalActive: number;
  avgScore: number;
  highScoreCount: number;
  lastScrape: string | null;
}> {
  const supabase = createServerClient();

  const { data: jobs } = await supabase
    .from("jobs")
    .select("score")
    .eq("is_active", true);

  const { data: lastRun } = await supabase
    .from("scrape_runs")
    .select("completed_at")
    .order("completed_at", { ascending: false })
    .limit(1)
    .single();

  const activeJobs = jobs ?? [];
  const scored = activeJobs.filter((j) => j.score != null);
  const avgScore =
    scored.length > 0
      ? Math.round(scored.reduce((sum, j) => sum + (j.score ?? 0), 0) / scored.length)
      : 0;

  return {
    totalActive: activeJobs.length,
    avgScore,
    highScoreCount: scored.filter((j) => (j.score ?? 0) >= 70).length,
    lastScrape: lastRun?.completed_at ?? null,
  };
}
