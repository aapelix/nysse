import { MutableRef, useEffect, useRef } from "preact/hooks";
import maplibre from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useStore } from "../store/store";
import { useColorScheme } from "./color";
import Marker from "./Marker";
import { render } from "preact";

const MAPTILER_KEY = import.meta.env.VITE_MAPTILER_KEY;
const WS_VIEWPORT_UPDATE_INTERVAL = 200;

function mapUrl(scheme: "dark" | "light") {
  return `https://api.maptiler.com/maps/base-v4${(scheme == "dark" && "-dark") || ""}/style.json?key=${MAPTILER_KEY}`;
}

function renderMarker(el: HTMLElement, props: Parameters<typeof Marker>[0]) {
  render(<Marker {...props} />, el);
}

export function MapView() {
  const tramLines = useStore((state) => state.tramLines);
  const scheme = useColorScheme();

  const mapContainer: MutableRef<HTMLDivElement | null> = useRef(null);
  const mapInstance: MutableRef<maplibre.Map | null> = useRef(null);
  const ws = useStore((state) => state.ws);

  const buses = useStore((state) => state.buses);
  const stops = useStore((state) => state.stops);

  const busMarkers = useRef<maplibre.Marker[]>([]);
  const stopMarkers = useRef<maplibre.Marker[]>([]);

  const zoom = useRef(10);

  // stops
  useEffect(() => {
    if (zoom.current < 14) {
      stopMarkers.current.forEach((marker) => marker.remove());
      stopMarkers.current = [];
      return;
    }

    const map = mapInstance.current;
    if (!map) return;

    stopMarkers.current.forEach((marker) => marker.remove());
    stopMarkers.current = [];

    stops.forEach((stop) => {
      const el = document.createElement("div");
      render(<Marker type="stop" />, el);

      const marker = new maplibre.Marker({ element: el })
        .setLngLat([stop.longitude, stop.latitude])
        .addTo(map);
      stopMarkers.current.push(marker);
    });
  }, [stops]);

  // buses
  useEffect(() => {
    if (!mapInstance.current) return;
    if (zoom.current < 12) {
      busMarkers.current.forEach((m) => m.remove());
      busMarkers.current = [];
      return;
    }

    buses.forEach((bus) => {
      const existing = busMarkers.current.find(
        (m) => m.getElement().dataset.id === bus.id,
      );

      if (!existing) {
        // Create new marker
        const el = document.createElement("div");
        renderMarker(el, {
          type: tramLines.includes(bus.route) ? "tram" : "bus",
          line: bus.route,
          angle: bus.angle,
        });

        const marker = new maplibre.Marker({ element: el })
          .setLngLat([bus.longitude, bus.latitude])
          .addTo(mapInstance.current!);

        marker.getElement().dataset.id = bus.id;
        busMarkers.current.push(marker);
      } else {
        const start = existing.getLngLat();
        const end = { lng: bus.longitude, lat: bus.latitude };

        const startAngle = parseFloat(
          existing.getElement().dataset.angle ?? "0",
        );
        let endAngle = bus.angle;

        let delta = ((endAngle - startAngle + 540) % 360) - 180;
        endAngle = startAngle + delta;

        const distance = Math.sqrt(
          Math.pow(end.lng - start.lng, 2) + Math.pow(end.lat - start.lat, 2),
        );
        const duration = Math.max(500, distance * 5000);
        const startTime = Date.now();
        const easeInOutCubic = (t: number) =>
          t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

        const animate = () => {
          const elapsed = Date.now() - startTime;
          const t = Math.min(elapsed / duration, 1);
          const easedT = easeInOutCubic(t);

          const lng = start.lng + (end.lng - start.lng) * easedT;
          const lat = start.lat + (end.lat - start.lat) * easedT;
          existing.setLngLat([lng, lat]);

          const angle = startAngle + delta * easedT;
          existing.getElement().dataset.angle = angle.toString();
          renderMarker(existing.getElement(), {
            type: tramLines.includes(bus.route) ? "tram" : "bus",
            line: bus.route,
            angle,
          });

          if (t < 1) requestAnimationFrame(animate);
        };
        requestAnimationFrame(animate);
      }
    });
  }, [buses, tramLines]);

  useEffect(() => {
    if (!mapInstance.current && mapContainer.current && ws) {
      console.log("initializing map");
      const map = new maplibre.Map({
        container: mapContainer.current,
        style: mapUrl(scheme),
        center: [23.761, 61.497],
        maxPitch: 0,
        zoom: 10,
      });

      let lastSend = Date.now();
      map.on("move", () => {
        if (Date.now() - lastSend < WS_VIEWPORT_UPDATE_INTERVAL) return;
        lastSend = Date.now();

        const viewport = {
          latMin: map.getBounds().getSouth(),
          latMax: map.getBounds().getNorth(),
          lonMin: map.getBounds().getWest(),
          lonMax: map.getBounds().getEast(),
        };

        if (ws?.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: "viewport", viewport }));
        }

        zoom.current = map.getZoom();
      });

      mapInstance.current = map;
    }
  }, [ws]);

  useEffect(() => {
    if (mapInstance.current && mapInstance.current.getStyle()) {
      const currentSprite = mapInstance.current.getStyle().sprite;
      if (
        currentSprite &&
        typeof currentSprite === "string" &&
        currentSprite.includes(scheme)
      ) {
        return;
      }
      mapInstance.current.setStyle(mapUrl(scheme));
    }
  }, [scheme]);

  return <div ref={mapContainer} class="w-screen h-screen" />;
}
