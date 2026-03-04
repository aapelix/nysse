import { useEffect } from "preact/hooks";
import { MapView } from "./components/MapView";
import { useStore } from "./store/store";
import "./App.css";

const WS_URL = import.meta.env.VITE_WS_URL || "ws://localhost:3000/ws";

function App() {
  const ws = useStore((state) => state.ws);
  const setWs = useStore((state) => state.setWs);
  const setBuses = useStore((state) => state.setBuses);
  const setStops = useStore((state) => state.setStops);

  useEffect(() => {
    if (!ws) {
      const newWs = new WebSocket(WS_URL);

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

  return (
    <main class="container">
      <h1>Welcome to Tauri + Preact</h1>
      <MapView />
    </main>
  );
}

export default App;
