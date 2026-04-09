import type { Job } from "@/lib/scrapers/types";

const TELEGRAM_API = "https://api.telegram.org";

function getConfig() {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!token || !chatId) {
    throw new Error(
      "Missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID environment variables"
    );
  }

  return { token, chatId };
}

function getScoreEmoji(score: number): string {
  if (score >= 90) return "\u{1F7E2}";
  if (score >= 80) return "\u{1F535}";
  if (score >= 70) return "\u{1F7E1}";
  return "\u26AA";
}

function getOrgLevelEmoji(title: string): string {
  const lower = title.toLowerCase();
  if (lower.includes("vp") || lower.includes("vice president")) return "\u{1F451}";
  if (lower.includes("director")) return "\u{1F3AF}";
  if (lower.includes("manager")) return "\u{1F4CB}";
  return "\u{1F4BC}";
}

function formatJobMessage(job: Job): string {
  const scoreEmoji = getScoreEmoji(job.score ?? 0);
  const levelEmoji = getOrgLevelEmoji(job.title);

  const lines = [
    `${scoreEmoji} *NEW MLB JOB MATCH*`,
    ``,
    `${levelEmoji} *${escapeMarkdown(job.title)}*`,
    job.organization ? `\u{1F3DF}\uFE0F ${escapeMarkdown(job.organization)}` : null,
    job.location ? `\u{1F4CD} ${escapeMarkdown(job.location)}` : null,
    `\u{1F4CA} Score: *${job.score}/100*`,
    ``,
    job.score_rationale
      ? `\u{1F4A1} ${escapeMarkdown(job.score_rationale)}`
      : null,
    ``,
    `\u{1F517} [Apply](${job.url})`,
    ``,
    job.score_tags && job.score_tags.length > 0
      ? job.score_tags.map((t) => `\\#${escapeMarkdown(t.replace(/\s+/g, "_"))}`).join(" ")
      : null,
  ];

  return lines.filter(Boolean).join("\n");
}

function escapeMarkdown(text: string): string {
  return text.replace(/([_*[\]()~`>#+\-=|{}.!])/g, "\\$1");
}

async function sendTelegramMessage(text: string): Promise<boolean> {
  const { token, chatId } = getConfig();

  const response = await fetch(`${TELEGRAM_API}/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      parse_mode: "MarkdownV2",
      disable_web_page_preview: true,
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    console.error(`Telegram send failed: ${response.status} ${body}`);

    const fallbackResponse = await fetch(
      `${TELEGRAM_API}/bot${token}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text: text.replace(/[\\*_`\[\]()~>#+\-=|{}.!]/g, ""),
          parse_mode: undefined,
        }),
      }
    );
    return fallbackResponse.ok;
  }

  return true;
}

export async function notifyNewJobs(jobs: Job[]): Promise<number> {
  let sent = 0;

  for (const job of jobs) {
    const message = formatJobMessage(job);
    const success = await sendTelegramMessage(message);
    if (success) sent++;

    if (jobs.length > 1) {
      await new Promise((r) => setTimeout(r, 1000));
    }
  }

  return sent;
}

export async function sendDigest(jobs: Job[]): Promise<boolean> {
  if (jobs.length === 0) return true;

  const lines = [
    `\u{1F4E1} *Diamond Scout Daily Digest*`,
    ``,
    `${jobs.length} active match${jobs.length === 1 ? "" : "es"}:`,
    ``,
    ...jobs.slice(0, 10).map(
      (j) =>
        `${getScoreEmoji(j.score ?? 0)} *${j.score}* \\- ${escapeMarkdown(j.title)} @ ${escapeMarkdown(j.organization ?? "Unknown")}`
    ),
    ``,
    jobs.length > 10
      ? `\\.\\.\\.and ${jobs.length - 10} more`
      : null,
  ];

  return sendTelegramMessage(lines.filter(Boolean).join("\n"));
}
