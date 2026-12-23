export type MapCoordinate = {
  latitude: number;
  longitude: number;
};

export type MapRegion = MapCoordinate & {
  latitudeDelta: number;
  longitudeDelta: number;
};

export type MapMarker = {
  id: string;
  coordinate: MapCoordinate;
  title: string;
  description?: string;
};

export type GoogleMapCanvasProps = {
  region: MapRegion;
  userLocation: MapCoordinate | null;
  markers: MapMarker[];
  onMarkerPress: (id: string) => void;
  onRegionChangeComplete: (region: MapRegion) => void;
  apiKey?: string;
};
