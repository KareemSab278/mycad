export type MapCoordinate = {
  latitude: number;
  longitude: number;
};

export type MapRegion = MapCoordinate & {
  latitudeDelta: number;
  longitudeDelta: number;
};

export type GoogleMapCanvasProps = {
  region: MapRegion;
  userLocation: MapCoordinate | null;
  onRegionChangeComplete: (region: MapRegion) => void;
  apiKey?: string;
};
