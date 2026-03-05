import { fetch } from "bun";

export interface Data {
  stops: Stop[];
  buses: Bus[];
}

export interface Stop {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
}

export interface Bus {
  id: string;
  route: string;
  latitude: number;
  longitude: number;
  angle: number;
}
// API responses
//
// Buses
interface BusActivity {
  monitoredVehicleJourney: {
    vehicleRef: string;
    lineRef: string;
    vehicleLocation: {
      latitude: number;
      longitude: number;
    };
    bearing: number;
  };
}

export async function fetchBuses(): Promise<Bus[]> {
  console.log("fetching buses", new Date().toISOString());
  try {
    const res = await fetch(
      "https://data.itsfactory.fi/journeys/api/1/vehicle-activity",
    );
    const data = (await res.json()) as { status: string; body: BusActivity[] };
    if (data.status !== "success") {
      return [];
    }

    return data.body.map((activity: any) => {
      const { monitoredVehicleJourney } = activity;
      return {
        id: monitoredVehicleJourney.vehicleRef,
        route: monitoredVehicleJourney.lineRef,
        latitude: monitoredVehicleJourney.vehicleLocation.latitude,
        longitude: monitoredVehicleJourney.vehicleLocation.longitude,
        angle: monitoredVehicleJourney.bearing,
      };
    });
  } catch (err) {
    console.error("error fetching buses:", err);
    return [];
  }
}

// Stops
interface StopData {
  location: string; // "lat.lat,lon.lon"
  name: string;
  shortName: string; // "0001" etc
}

export async function fetchStops(): Promise<Stop[]> {
  console.log("fetching stops", new Date().toISOString());
  try {
    const res = await fetch(
      "https://data.itsfactory.fi/journeys/api/1/stop-points",
    );
    const data = (await res.json()) as { status: string; body: StopData[] };
    if (data.status !== "success") {
      return [];
    }

    return data.body
      .map((stop) => {
        const [latStr, lonStr] = stop.location.split(",");

        if (!latStr || !lonStr) {
          console.warn(
            `invalid location for stop ${stop.shortName}: ${stop.location}; skipping`,
          );
          return null;
        }

        return {
          id: stop.shortName,
          name: stop.name,
          latitude: parseFloat(latStr),
          longitude: parseFloat(lonStr),
        } as Stop;
      })
      .filter((stop): stop is Stop => stop !== null);
  } catch (err) {
    console.error("error fetching stops:", err);
    return [];
  }
}
