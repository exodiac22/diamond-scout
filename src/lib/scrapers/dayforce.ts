import axios from "axios";
import type { RawJob, ScrapeResult } from "./types";

interface DayforceNamespace {
  clientNamespace: string;
  jobBoardCode: string;
  teamName: string;
}

const DAYFORCE_TEAMS: DayforceNamespace[] = [
  {
    clientNamespace: "dbacks",
    jobBoardCode: "CANDIDATEPORTAL",
    teamName: "Arizona Diamondbacks",
  },
];

const BASE_URL = "https://jobs.dayforcehcm.com";
const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36";

interface DayforceJob {
  jobPostingId: number;
  jobTitle: string;
  jobDescription?: string;
  postingLocations?: Array<{
    formattedAddress?: string;
    cityName?: string;
    stateCode?: string;
    isoCountryCode?: string;
  }>;
  datePosted?: string;
}

interface DayforceSearchResponse {
  jobPostings?: DayforceJob[];
  totalCount?: number;
}

async function getCsrfToken(
  namespace: string,
  boardCode: string
): Promise<{ csrfToken: string; cookies: string }> {
  const portalUrl = `${BASE_URL}/en-US/${namespace}/${boardCode}`;

  const response = await axios.get(portalUrl, {
    headers: { "User-Agent": USER_AGENT },
    timeout: 15000,
    maxRedirects: 5,
  });

  const setCookies: string[] = response.headers["set-cookie"] ?? [];
  const cookieString = setCookies.map((c) => c.split(";")[0]).join("; ");

  let csrfToken = "";
  for (const cookie of setCookies) {
    const csrfMatch = cookie.match(
      /__Host-next-auth\.csrf-token=([^;]+)/
    );
    if (csrfMatch) {
      csrfToken = decodeURIComponent(csrfMatch[1]).split("|")[0];
      break;
    }
  }

  if (!csrfToken) {
    const htmlMatch =
      typeof response.data === "string"
        ? response.data.match(/csrf[_-]?token['":\s]+['"]([^'"]+)['"]/)
        : null;
    if (htmlMatch) {
      csrfToken = htmlMatch[1];
    }
  }

  return { csrfToken, cookies: cookieString };
}

async function searchJobs(
  namespace: DayforceNamespace,
  csrfToken: string,
  cookies: string
): Promise<DayforceJob[]> {
  const allJobs: DayforceJob[] = [];
  let paginationStart = 0;
  const pageSize = 25;

  while (true) {
    const payload = {
      clientNamespace: namespace.clientNamespace,
      jobBoardCode: namespace.jobBoardCode,
      cultureCode: "en-US",
      distanceUnit: 0,
      paginationStart,
    };

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      "User-Agent": USER_AGENT,
      Cookie: cookies,
    };

    if (csrfToken) {
      headers["x-csrf-token"] = csrfToken;
    }

    try {
      const { data } = await axios.post<DayforceSearchResponse>(
        `${BASE_URL}/api/geo/${namespace.clientNamespace}/jobposting/search`,
        payload,
        { headers, timeout: 15000 }
      );

      const jobs = data.jobPostings ?? [];
      if (jobs.length === 0) break;

      allJobs.push(...jobs);
      paginationStart += pageSize;

      if (allJobs.length >= (data.totalCount ?? 0)) break;
      if (paginationStart > 500) break;
    } catch {
      break;
    }
  }

  return allJobs;
}

function formatLocation(
  locations?: DayforceJob["postingLocations"]
): string | null {
  if (!locations || locations.length === 0) return null;
  const loc = locations[0];
  if (loc.formattedAddress) {
    return loc.formattedAddress.replace(/, USA$/, "");
  }
  const parts = [loc.cityName, loc.stateCode].filter(Boolean);
  return parts.length > 0 ? parts.join(", ") : null;
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

async function scrapeNamespace(
  namespace: DayforceNamespace
): Promise<RawJob[]> {
  const { csrfToken, cookies } = await getCsrfToken(
    namespace.clientNamespace,
    namespace.jobBoardCode
  );

  const dayforceJobs = await searchJobs(namespace, csrfToken, cookies);

  return dayforceJobs.map((dj) => ({
    externalId: String(dj.jobPostingId),
    source: "dayforce" as const,
    title: dj.jobTitle,
    organization: namespace.teamName,
    location: formatLocation(dj.postingLocations),
    careerLevel: null,
    description: dj.jobDescription ? stripHtml(dj.jobDescription) : null,
    url: `${BASE_URL}/en-US/${namespace.clientNamespace}/${namespace.jobBoardCode}/jobs/${dj.jobPostingId}`,
  }));
}

export async function scrapeDayforce(): Promise<ScrapeResult> {
  const start = Date.now();
  const allJobs: RawJob[] = [];

  try {
    for (const namespace of DAYFORCE_TEAMS) {
      const jobs = await scrapeNamespace(namespace);
      allJobs.push(...jobs);
    }

    return {
      source: "dayforce",
      jobs: allJobs,
      error: null,
      durationMs: Date.now() - start,
    };
  } catch (err) {
    return {
      source: "dayforce",
      jobs: allJobs,
      error: err instanceof Error ? err.message : String(err),
      durationMs: Date.now() - start,
    };
  }
}

export { DAYFORCE_TEAMS };
