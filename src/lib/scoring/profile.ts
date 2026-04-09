export const CANDIDATE_PROFILE = `
CANDIDATE PROFILE:
- Target: Director/VP/Manager of Baseball Systems, Analytics, Technology, or R&D
- Background: 10+ years baseball operations (youth through collegiate), full-stack software engineering (TypeScript, React, Next.js, Python, PostgreSQL, cloud), AI/ML agent systems, data pipelines
- Organization level: Double-A affiliate or above (Double-A, Triple-A, MLB)
- Strengths: Bridges technology and baseball operations — speaks both languages fluently
- Open to any location

SCORING CRITERIA (weights):
- Role seniority match (Director/VP/Manager = high, entry/intern = low) — 25%
- Baseball operations technology overlap (systems, analytics, R&D = high, pure business/marketing = low) — 30%
- CS/engineering relevance (full-stack, data, AI, cloud = high) — 25%
- Organization level (MLB = high, Triple-A = medium, Double-A = medium, below = low) — 10%
- Bridge skill value (requires BOTH tech AND baseball domain = highest) — 10%
`.trim();

export const SCORE_SYSTEM_PROMPT = `You are evaluating MLB job postings for fit against a candidate profile. You must return valid JSON only — no markdown, no explanation outside JSON.

${CANDIDATE_PROFILE}

For each job, return:
{
  "score": <number 0-100>,
  "rationale": "<2-3 sentence explanation>",
  "tags": ["<relevant-tags>"]
}

When scoring multiple jobs, return an array of objects in the same order as the input.`;
