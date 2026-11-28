import openNextWorker from "./.open-next/worker.js";

export { DOQueueHandler, DOShardedTagCache, BucketCachePurge } from "./.open-next/worker.js";

const worker = {
  async fetch(request, env, ctx) {
    // Strip internal cron header from untrusted external HTTP requests
    if (request.headers.has("x-internal-cron-token")) {
      const sanitizedHeaders = new Headers(request.headers);
      sanitizedHeaders.delete("x-internal-cron-token");
      request = new Request(request, { headers: sanitizedHeaders });
    }
    return openNextWorker.fetch(request, env, ctx);
  },

  async scheduled(controller, env, ctx) {
    // Generate random token inside handler (Cloudflare disallows RNG in global scope)
    const cronToken = crypto.randomUUID();
    globalThis.__TESCA_INTERNAL_CRON_TOKEN = cronToken;

    const cronRequest = new Request("https://tesca.co/api/blogs/auto-publish", {
      method: "GET",
      headers: {
        "x-internal-cron-token": cronToken,
        "x-cron-schedule": controller?.cron || "30 18 * * *",
      },
    });

    ctx.waitUntil(
      openNextWorker.fetch(cronRequest, env, ctx).then(async (res) => {
        if (!res.ok) {
          const text = await res.text().catch(() => "");
          console.error("[Scheduled Auto-Blog] Failed:", res.status, text);
        } else {
          console.log("[Scheduled Auto-Blog] Completed:", res.status);
        }
      })
    );
  },
};

export default worker;
