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
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36";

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

  $(".organization-portal__job").each((_i, el) => {
    const $job = $(el);
    const $details = $job.find(".organization-portal__job-details");

    const $titleLink = $details.find(".organization-portal__job-title a").first();
    const href = $titleLink.attr("href");
    if (!href) return;

    const title = $titleLink.text().trim();
    if (!title) return;

    const idMatch = href.match(/-(\d+)$/);
    const externalId = idMatch ? idMatch[1] : href;

    const organization = $details.find(".organization-portal__job-category").text().trim() || null;
    const location = $details.find(".organization-portal__job-location").text().trim() || null;
    const careerLevel = $details.find(".organization-portal__job__career-level").text().trim() || null;

    jobs.push({
      externalId,
      source: "teamworkonline",
      title,
      organization,
      location,
      careerLevel,
      description: null,
      url: href.startsWith("http") ? href : `${BASE_URL}${href}`,
    });
  });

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

    return {
      source: "teamworkonline",
      jobs: dedupedJobs,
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
