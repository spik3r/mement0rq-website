import { parseCollectorHits } from "./collector-hits.ts";

export class FeedError extends Error {
  readonly status: number;

  constructor(status: number) {
    super(`Collector returned ${status}`);
    this.status = status;
  }
}

type ReadFeed = (url: string, token: string | undefined, maxBytes?: number) => Promise<string>;

function collectorUrl(path: string, token: string): string {
  const endpoint = new URL(path, "https://hooks.mement0rq.com");
  endpoint.searchParams.set("token", token);
  endpoint.searchParams.set("event_type", "callback_hit");
  return endpoint.href;
}

export async function lookupCollectorHits(token: string, adminToken: string | undefined, readFeed: ReadFeed) {
  if (adminToken) {
    try {
      const body = await readFeed(collectorUrl("/oob/admin/hits", token), adminToken, 512 * 1024);
      return { source: "Collector", hits: parseCollectorHits(JSON.parse(body)).filter((hit) => hit.eventType === "callback_hit") };
    } catch (error) {
      if (error instanceof FeedError && error.status === 400) throw error;
      // Public records remain useful if the admin token is stale or the private route is unavailable.
    }
  }
  const body = await readFeed(collectorUrl("/oob/hits", token), undefined);
  return {
    source: adminToken ? "Collector (public metadata; full details unavailable)" : "Collector (public metadata)",
    hits: parseCollectorHits(JSON.parse(body)).filter((hit) => hit.eventType === "callback_hit"),
  };
}
