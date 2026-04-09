import Anthropic from "@anthropic-ai/sdk";
import type { Job, ScoreResult } from "@/lib/scrapers/types";
import { SCORE_SYSTEM_PROMPT } from "./profile";

const BATCH_SIZE = 8;

function getClient(): Anthropic {
  return new Anthropic();
}

function formatJobForScoring(job: Job, index: number): string {
  const parts = [
    `[Job ${index + 1}]`,
    `Title: ${job.title}`,
    job.organization ? `Organization: ${job.organization}` : null,
    job.location ? `Location: ${job.location}` : null,
    job.career_level ? `Level: ${job.career_level}` : null,
    job.description
      ? `Description: ${job.description.slice(0, 2000)}`
      : null,
  ];
  return parts.filter(Boolean).join("\n");
}

async function scoreBatch(jobs: Job[]): Promise<ScoreResult[]> {
  const client = getClient();

  const jobTexts = jobs.map((j, i) => formatJobForScoring(j, i)).join("\n\n---\n\n");

  const prompt =
    jobs.length === 1
      ? `Score this job posting:\n\n${jobTexts}\n\nReturn a single JSON object.`
      : `Score these ${jobs.length} job postings:\n\n${jobTexts}\n\nReturn a JSON array of ${jobs.length} objects, one per job, in order.`;

  const message = await client.messages.create({
    model: "claude-haiku-4-5-20251001",
    max_tokens: 1024,
    system: SCORE_SYSTEM_PROMPT,
    messages: [{ role: "user", content: prompt }],
  });

  const text =
    message.content[0].type === "text" ? message.content[0].text : "";

  const jsonMatch = text.match(/\[[\s\S]*\]/) ?? text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error(`Failed to parse scoring response: ${text.slice(0, 200)}`);
  }

  const parsed = JSON.parse(jsonMatch[0]);
  const results: ScoreResult[] = Array.isArray(parsed) ? parsed : [parsed];

  return results.map((r) => ({
    score: Math.max(0, Math.min(100, Math.round(r.score ?? 0))),
    rationale: r.rationale ?? "No rationale provided",
    tags: Array.isArray(r.tags) ? r.tags : [],
  }));
}

export async function scoreJobs(
  jobs: Job[]
): Promise<Map<string, ScoreResult>> {
  const results = new Map<string, ScoreResult>();

  for (let i = 0; i < jobs.length; i += BATCH_SIZE) {
    const batch = jobs.slice(i, i + BATCH_SIZE);
    const scores = await scoreBatch(batch);

    batch.forEach((job, idx) => {
      if (scores[idx]) {
        results.set(job.id, scores[idx]);
      }
    });
  }

  return results;
}
