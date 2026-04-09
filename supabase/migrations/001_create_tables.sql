-- Diamond Scout: MLB Job Intelligence Platform
-- Migration 001: Create core tables

CREATE TABLE IF NOT EXISTS jobs (
  id TEXT PRIMARY KEY,
  source TEXT NOT NULL,
  external_id TEXT NOT NULL,
  title TEXT NOT NULL,
  organization TEXT,
  location TEXT,
  career_level TEXT,
  description TEXT,
  url TEXT NOT NULL,
  score INTEGER,
  score_rationale TEXT,
  score_tags TEXT[],
  status TEXT DEFAULT 'new',
  first_seen TIMESTAMPTZ DEFAULT NOW(),
  last_seen TIMESTAMPTZ DEFAULT NOW(),
  is_active BOOLEAN DEFAULT TRUE,
  notified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_jobs_score ON jobs(score DESC) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs(status) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_jobs_source ON jobs(source);
CREATE UNIQUE INDEX IF NOT EXISTS idx_jobs_dedup ON jobs(source, external_id);

CREATE TABLE IF NOT EXISTS scrape_runs (
  id SERIAL PRIMARY KEY,
  source TEXT NOT NULL,
  started_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  jobs_found INTEGER DEFAULT 0,
  jobs_new INTEGER DEFAULT 0,
  jobs_scored INTEGER DEFAULT 0,
  jobs_notified INTEGER DEFAULT 0,
  error TEXT,
  duration_ms INTEGER
);

CREATE INDEX IF NOT EXISTS idx_scrape_runs_source ON scrape_runs(source, started_at DESC);

-- Row-level security (allow service role full access)
ALTER TABLE jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE scrape_runs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow service role full access on jobs"
  ON jobs FOR ALL
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow service role full access on scrape_runs"
  ON scrape_runs FOR ALL
  USING (true)
  WITH CHECK (true);

-- Allow anon read for dashboard
CREATE POLICY "Allow anon read on jobs"
  ON jobs FOR SELECT
  USING (true);

CREATE POLICY "Allow anon read on scrape_runs"
  ON scrape_runs FOR SELECT
  USING (true);
