import { serve, type ServerWebSocket } from "bun";
import { fetchBuses, fetchStops, type Data } from "./data";

let data: Data = {
  stops: [],
  buses: [],
};

interface Viewport {
  latMin: number;
  latMax: number;
  lonMin: number;
  lonMax: number;
}

const clients = new Set<{
  ws: ServerWebSocket;
  viewport: Viewport | null;
}>();

function dataForClient(data: Data, viewport: Viewport) {
  const { latMin, latMax, lonMin, lonMax } = viewport;

  return {
    stops: data.stops.filter(
      (stop) =>
        stop.latitude >= latMin &&
        stop.latitude <= latMax &&
        stop.longitude >= lonMin &&
        stop.longitude <= lonMax,
    ),
    buses: data.buses.filter(
      (bus) =>
        bus.latitude >= latMin &&
        bus.latitude <= latMax &&
        bus.longitude >= lonMin &&
        bus.longitude <= lonMax,
    ),
  };
}

data.stops = await fetchStops();
data.buses = await fetchBuses();
// stops every hour
setInterval(
  async () => {
    data.stops = await fetchStops();
  },
  60 * 60 * 1000,
);
// bus updates every 5 seconds
setInterval(async () => {
  if (clients.size === 0) {
    return;
  }

  data.buses = await fetchBuses();

  for (const client of clients) {
    if (client.ws.readyState === WebSocket.OPEN && client.viewport) {
      const filtered = dataForClient(data, client.viewport);
      client.ws.send(JSON.stringify({ type: "update", data: filtered }));
    }
  }
}, 5000);

serve({
  port: 3000,
  websocket: {
    open(ws) {
      clients.add({ ws, viewport: null });
    },
    message(ws, msg) {
      try {
        const parsed = JSON.parse(msg.toString());
        if (parsed.type === "viewport") {
          const client = Array.from(clients).find((c) => c.ws === ws);
          if (client) {
            client.viewport = parsed.viewport;

            if (client.ws.readyState === WebSocket.OPEN && client.viewport) {
              const filtered = dataForClient(data, client.viewport);
              ws.send(JSON.stringify({ type: "update", data: filtered }));
            }
          }
        }
      } catch (err) {
        console.error("error handling message:", err);
      }
    },
    close(ws) {
      for (const client of clients) {
        if (client.ws === ws) {
          clients.delete(client);
          break;
        }
      }
    },
  },
  fetch(req, server) {
    const url = new URL(req.url);
    if (url.pathname === "/ws") {
      const upgraded = server.upgrade(req);
      if (!upgraded) {
        return new Response("upgrade failed", { status: 400 });
      }
    } else if (url.pathname === "/types") {
      return new Response(JSON.stringify({ trams: ["1", "3"] }), {
        headers: {
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, OPTIONS",
        },
      });
    }
    return new Response("use ws at /ws", { status: 400 });
  },
});

console.log("server running on :3000");
