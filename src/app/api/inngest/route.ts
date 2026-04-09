import { serve } from "inngest/next";
import { inngest } from "@/inngest/client";
import { scrapeJobsCron, manualScrape } from "@/inngest/functions/scrape-jobs";

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [scrapeJobsCron, manualScrape],
});
