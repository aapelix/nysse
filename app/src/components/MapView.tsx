import { MutableRef, useEffect, useRef } from "preact/hooks";
import maplibre from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useStore } from "../store/store";

const MAPTILER_KEY = import.meta.env.VITE_MAPTILER_KEY;
const WS_VIEWPORT_UPDATE_INTERVAL = 200;

export function MapView() {
  const mapContainer: MutableRef<HTMLDivElement | null> = useRef(null);
  const mapInstance: MutableRef<maplibre.Map | null> = useRef(null);
  const ws = useStore((state) => state.ws);

  const buses = useStore((state) => state.buses);
  const stops = useStore((state) => state.stops);

  const busMarkers = useRef<maplibre.Marker[]>([]);
  const stopMarkers = useRef<maplibre.Marker[]>([]);

  const zoom = useRef(10);

  // buses
  useEffect(() => {
    if (zoom.current < 12) {
      busMarkers.current.forEach((marker) => marker.remove());
      busMarkers.current = [];
      return;
    }

    const map = mapInstance.current;
    if (!map) return;

    buses.forEach((bus) => {
      let marker = busMarkers.current.find(
        (m) => m.getElement().dataset.id === bus.id,
      );

      if (!marker) {
        marker = new maplibre.Marker({ color: "red" })
          .setLngLat([bus.longitude, bus.latitude])
          .addTo(map);
        marker.getElement().dataset.id = bus.id;
        busMarkers.current.push(marker);
      } else {
        const start = marker.getLngLat();
        const end = { lng: bus.longitude, lat: bus.latitude };

        // Distance-based duration (optional)
        const distance = Math.sqrt(
          Math.pow(end.lng - start.lng, 2) + Math.pow(end.lat - start.lat, 2),
        );
        const duration = Math.max(500, distance * 5000); // min 0.5s, scales with distance

        const startTime = Date.now();

        const easeInOutCubic = (t: number) =>
          t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

        const animate = () => {
          const elapsed = Date.now() - startTime;
          const t = Math.min(elapsed / duration, 1);
          const easedT = easeInOutCubic(t);

          const lng = start.lng + (end.lng - start.lng) * easedT;
          const lat = start.lat + (end.lat - start.lat) * easedT;
          marker?.setLngLat([lng, lat]);

          if (t < 1) requestAnimationFrame(animate);
        };

        requestAnimationFrame(animate);
      }
    });
  }, [buses]);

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
      const marker = new maplibre.Marker({ color: "blue" })
        .setLngLat([stop.longitude, stop.latitude])
        .addTo(map);
      stopMarkers.current.push(marker);
    });
  }, [stops]);

  useEffect(() => {
    console.log("map effect, ws:", ws);
    if (!mapInstance.current && mapContainer.current && ws) {
      console.log("initializing map");
      const map = new maplibre.Map({
        container: mapContainer.current,
        style: `https://api.maptiler.com/maps/019cb40a-cad3-7ee9-ab86-d82951fc19e0/style.json?key=${MAPTILER_KEY}`,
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

  return <div ref={mapContainer} style={{ width: "100%", height: "400px" }} />;
}
