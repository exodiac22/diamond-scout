import axios from "axios";
import * as cheerio from "cheerio";
import type { RawJob, ScrapeResult } from "./types";

const BASE_URL = "https://www.teamworkonline.com";
const MLB_PATH = "/baseball-jobs/baseballjobs/major-league-baseball";
const MILB_PATH = "/baseball-jobs/minorleaguebaseballjobs/minor-league-baseball";

const CAREER_LEVEL_PARAMS = [
  "career_level=Manager",
  "career_level=Director",
  "career_level=Senior",
  "career_level=VP%2FSenior+Management",
  "career_level=Executive",
].join("&");

const USER_AGENT =
  "DiamondScout/1.0 (MLB job monitor; personal research tool)";

const DELAY_MS = 3000;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function scrapePage(url: string): Promise<RawJob[]> {
  const { data: html } = await axios.get<string>(url, {
    headers: { "User-Agent": USER_AGENT },
    timeout: 15000,
  });

  const $ = cheerio.load(html);
  const jobs: RawJob[] = [];

  $(".organization-portal__job-title, .browse-jobs-card, [class*='job-card'], a[href*='/baseball-jobs/']").each(
    (_i, el) => {
      const $el = $(el);

      const $link =
        $el.is("a") ? $el : $el.find("a[href*='/baseball-jobs/']").first();
      const href = $link.attr("href");
      if (!href || !href.includes("/baseball-jobs/")) return;

      const title = $link.text().trim();
      if (!title) return;

      const idMatch = href.match(/-(\d+)$/);
      const externalId = idMatch ? idMatch[1] : href;

      const $parent = $el.closest(".browse-jobs-card, [class*='job-card'], .organization-portal__job-details, li, tr");
      const orgText = $parent.find("[class*='company'], [class*='organization'], [class*='team']").text().trim();
      const locText = $parent.find("[class*='location'], [class*='city']").text().trim();
      const levelText = $parent.find("[class*='level'], [class*='career']").text().trim();

      jobs.push({
        externalId,
        source: "teamworkonline",
        title,
        organization: orgText || null,
        location: locText || null,
        careerLevel: levelText || null,
        description: null,
        url: href.startsWith("http") ? href : `${BASE_URL}${href}`,
      });
    }
  );

  return jobs;
}

async function scrapeJobDetail(job: RawJob): Promise<RawJob> {
  try {
    const { data: html } = await axios.get<string>(job.url, {
      headers: { "User-Agent": USER_AGENT },
      timeout: 15000,
    });

    const $ = cheerio.load(html);

    const description =
      $(".opportunity-preview__body, .job-description, [class*='description']")
        .first()
        .text()
        .trim() || null;

    const org =
      job.organization ||
      $(".opportunity-preview__employer, [class*='employer'], [class*='organization']")
        .first()
        .text()
        .trim() ||
      null;

    const location =
      job.location ||
      $(".opportunity-preview__location, [class*='location']")
        .first()
        .text()
        .trim() ||
      null;

    return { ...job, description, organization: org, location };
  } catch {
    return job;
  }
}

export async function scrapeTeamWorkOnline(): Promise<ScrapeResult> {
  const start = Date.now();
  const allJobs: RawJob[] = [];

  try {
    const paths = [MLB_PATH, MILB_PATH];

    for (const basePath of paths) {
      let page = 1;
      let hasMore = true;

      while (hasMore) {
        const url = `${BASE_URL}${basePath}?${CAREER_LEVEL_PARAMS}&page=${page}`;
        const pageJobs = await scrapePage(url);

        if (pageJobs.length === 0) {
          hasMore = false;
        } else {
          allJobs.push(...pageJobs);
          page++;
          await sleep(DELAY_MS);
        }

        if (page > 20) break;
      }
    }

    const seen = new Set<string>();
    const dedupedJobs = allJobs.filter((job) => {
      if (seen.has(job.externalId)) return false;
      seen.add(job.externalId);
      return true;
    });

    const detailedJobs: RawJob[] = [];
    for (const job of dedupedJobs) {
      const detailed = await scrapeJobDetail(job);
      detailedJobs.push(detailed);
      await sleep(DELAY_MS);
    }

    return {
      source: "teamworkonline",
      jobs: detailedJobs,
      error: null,
      durationMs: Date.now() - start,
    };
  } catch (err) {
    return {
      source: "teamworkonline",
      jobs: allJobs,
      error: err instanceof Error ? err.message : String(err),
      durationMs: Date.now() - start,
    };
  }
}
