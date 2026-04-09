import { NextRequest, NextResponse } from "next/server";
import { getActiveJobs, getDashboardStats, updateJobStatus } from "@/lib/db/queries";
import type { JobSource } from "@/lib/scrapers/types";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const source = searchParams.get("source") as JobSource | null;
  const minScore = searchParams.get("minScore");
  const status = searchParams.get("status");

  const [jobs, stats] = await Promise.all([
    getActiveJobs({
      source: source ?? undefined,
      minScore: minScore ? Number(minScore) : undefined,
      status: status ?? undefined,
    }),
    getDashboardStats(),
  ]);

  return NextResponse.json({ jobs, stats });
}

export async function PATCH(request: NextRequest) {
  const body = await request.json();
  const { jobId, status } = body;

  if (!jobId || !status) {
    return NextResponse.json(
      { error: "jobId and status are required" },
      { status: 400 }
    );
  }

  await updateJobStatus(jobId, status);
  return NextResponse.json({ ok: true });
}
