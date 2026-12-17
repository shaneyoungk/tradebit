import { getStreamStatus, onMarketUpdate, subscribeToMarket } from "../../../../lib/alpaca-stream";
import { parseCatalogSymbols } from "../../../../lib/market-catalog";
import { jsonError } from "../../../../lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const symbols = parseCatalogSymbols(new URL(request.url).searchParams.get("symbols"));
  if (!symbols.length) return jsonError("Provide at least one supported symbol", 400, "INVALID_SYMBOLS");
  const encoder = new TextEncoder();
  let heartbeat: ReturnType<typeof setInterval> | undefined;
  let unsubscribeListener = () => {};
  let unsubscribeSymbols = () => {};
  let closed = false;
  const stream = new ReadableStream({
    start(controller) {
      unsubscribeSymbols = subscribeToMarket(symbols);
      const send = (event: string, payload: unknown) => {
        if (closed) return;
        try { controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`)); }
        catch { closed = true; }
      };
      send("status", { ...getStreamStatus(), source: "alpaca" });
      unsubscribeListener = onMarketUpdate(update => {
        if (symbols.includes(update.symbol)) send("market", update);
      });
      heartbeat = setInterval(() => send("status", { ...getStreamStatus(), source: "alpaca" }), 10000);
    },
    cancel() {
      closed = true;
      unsubscribeListener();
      unsubscribeSymbols();
      if (heartbeat) clearInterval(heartbeat);
    },
  });
  return new Response(stream, { headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform", Connection: "keep-alive" } });
}
