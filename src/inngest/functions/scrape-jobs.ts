import { inngest } from "@/inngest/client";
import { scrapeTeamWorkOnline } from "@/lib/scrapers/teamwork-online";
import { scrapeDayforce } from "@/lib/scrapers/dayforce";
import { upsertJobs, getUnscoredJobs, updateJobScore, getUnnotifiedHighScoreJobs, markJobNotified, markStaleJobsInactive, logScrapeRun } from "@/lib/db/queries";
import { scoreJobs } from "@/lib/scoring/score-jobs";
import { notifyNewJobs } from "@/lib/notifications/telegram";

const NOTIFY_THRESHOLD = Number(process.env.SCORE_NOTIFY_THRESHOLD ?? "70");

export const scrapeJobsCron = inngest.createFunction(
  {
    id: "scrape-mlb-jobs",
    name: "Scrape MLB Jobs",
    retries: 2,
  },
  { cron: "0 */6 * * *" },
  async ({ step }) => {
    const pipelineStart = Date.now();
    let totalFound = 0;
    let totalNew = 0;
    let totalScored = 0;
    let totalNotified = 0;

    const twoResult = await step.run("scrape-teamwork-online", async () => {
      return scrapeTeamWorkOnline();
    });

    const dayforceResult = await step.run("scrape-dayforce", async () => {
      return scrapeDayforce();
    });

    const upsertResult = await step.run("upsert-jobs", async () => {
      const allJobs = [...twoResult.jobs, ...dayforceResult.jobs];
      totalFound = allJobs.length;

      if (allJobs.length === 0) {
        return { total: 0, newCount: 0 };
      }

      return upsertJobs(allJobs);
    });

    totalNew = upsertResult.newCount;

    const scoreResult = await step.run("score-new-jobs", async () => {
      const unscored = await getUnscoredJobs();
      if (unscored.length === 0) return { scored: 0 };

      const scores = await scoreJobs(unscored);

      for (const [jobId, result] of scores) {
        await updateJobScore(jobId, result.score, result.rationale, result.tags);
      }

      return { scored: scores.size };
    });

    totalScored = scoreResult.scored;

    const notifyResult = await step.run("notify-high-scores", async () => {
      const highScoreJobs = await getUnnotifiedHighScoreJobs(NOTIFY_THRESHOLD);
      if (highScoreJobs.length === 0) return { notified: 0 };

      const sent = await notifyNewJobs(highScoreJobs);

      for (const job of highScoreJobs) {
        await markJobNotified(job.id);
      }

      return { notified: sent };
    });

    totalNotified = notifyResult.notified;

    await step.run("cleanup-stale", async () => {
      const twoStale = await markStaleJobsInactive("teamworkonline", 48);
      const dfStale = await markStaleJobsInactive("dayforce", 48);
      return { staleRemoved: twoStale + dfStale };
    });

    await step.run("log-run", async () => {
      await logScrapeRun({
        source: "pipeline",
        jobsFound: totalFound,
        jobsNew: totalNew,
        jobsScored: totalScored,
        jobsNotified: totalNotified,
        error: [twoResult.error, dayforceResult.error]
          .filter(Boolean)
          .join("; ") || null,
        durationMs: Date.now() - pipelineStart,
      });
    });

    return {
      found: totalFound,
      new: totalNew,
      scored: totalScored,
      notified: totalNotified,
      errors: [twoResult.error, dayforceResult.error].filter(Boolean),
      durationMs: Date.now() - pipelineStart,
    };
  }
);

export const manualScrape = inngest.createFunction(
  {
    id: "manual-scrape-mlb-jobs",
    name: "Manual Scrape MLB Jobs",
    retries: 1,
  },
  { event: "jobs/scrape.requested" },
  async ({ step }) => {
    const pipelineStart = Date.now();

    const twoResult = await step.run("scrape-teamwork-online", async () => {
      return scrapeTeamWorkOnline();
    });

    const dayforceResult = await step.run("scrape-dayforce", async () => {
      return scrapeDayforce();
    });

    const allJobs = [...twoResult.jobs, ...dayforceResult.jobs];
    if (allJobs.length === 0) {
      return { found: 0, new: 0, scored: 0, notified: 0 };
    }

    const upsertResult = await step.run("upsert-jobs", async () => {
      return upsertJobs(allJobs);
    });

    const scoreResult = await step.run("score-new-jobs", async () => {
      const unscored = await getUnscoredJobs();
      if (unscored.length === 0) return { scored: 0 };

      const scores = await scoreJobs(unscored);
      for (const [jobId, result] of scores) {
        await updateJobScore(jobId, result.score, result.rationale, result.tags);
      }
      return { scored: scores.size };
    });

    const notifyResult = await step.run("notify-high-scores", async () => {
      const highScoreJobs = await getUnnotifiedHighScoreJobs(
        Number(process.env.SCORE_NOTIFY_THRESHOLD ?? "70")
      );
      if (highScoreJobs.length === 0) return { notified: 0 };

      const sent = await notifyNewJobs(highScoreJobs);
      for (const job of highScoreJobs) {
        await markJobNotified(job.id);
      }
      return { notified: sent };
    });

    return {
      found: allJobs.length,
      new: upsertResult.newCount,
      scored: scoreResult.scored,
      notified: notifyResult.notified,
      durationMs: Date.now() - pipelineStart,
    };
  }
);
