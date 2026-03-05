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
