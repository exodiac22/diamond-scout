import { NextResponse } from "next/server";
import { inngest } from "@/inngest/client";

export async function POST() {
  await inngest.send({ name: "jobs/scrape.requested", data: {} });
  return NextResponse.json({ ok: true, message: "Scrape triggered" });
}
