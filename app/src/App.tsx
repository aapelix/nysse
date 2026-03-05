import { useEffect } from "preact/hooks";
import { MapView } from "./components/MapView";
import { useStore } from "./store/store";
import "./App.css";
import Info from "./components/Info";

const API_URL = import.meta.env.VITE_API_URL;

function App() {
  const ws = useStore((state) => state.ws);
  const setWs = useStore((state) => state.setWs);
  const setBuses = useStore((state) => state.setBuses);
  const setStops = useStore((state) => state.setStops);
  const tramLines = useStore((state) => state.tramLines);
  const setTramLines = useStore((state) => state.setTramLines);

  useEffect(() => {
    if (!ws) {
      const newWs = new WebSocket(`ws://${API_URL}/ws`);

      newWs.onopen = () => console.log("ws opened");

      newWs.onerror = (err) => console.error("ws error:", err);
      newWs.onclose = () => console.log("ws closed");

      newWs.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          console.log("ws message received:", data);
          if (data.type === "update") {
            setBuses(data.data.buses);
            setStops(data.data.stops);
          }
        } catch (err) {
          console.error("error handling ws message:", err);
        }
      };

      setWs(newWs);
      console.log("ws created");
    }
  }, [ws]);

  async function fetchTramLines() {
    try {
      const res = await fetch(`http://${API_URL}/types`);
      const data = await res.json();
      setTramLines(data.trams);
    } catch (err) {
      console.error("error fetching tram lines:", err);
    }
  }

  useEffect(() => {
    if (tramLines.length === 0) {
      fetchTramLines();
    }
  }, [setTramLines, tramLines]);

  return (
    <main class="container text-[#0f0f0f] dark:text-[#f0f0f0]">
      <MapView />
      <Info />
    </main>
  );
}

export default App;
