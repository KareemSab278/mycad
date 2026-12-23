import MapView, {
  Marker,
  PROVIDER_GOOGLE,
  type Region,
} from 'react-native-maps';
import { StyleSheet } from 'react-native';
import type { GoogleMapCanvasProps } from './GoogleMapCanvas.types';

export const GoogleMapCanvas = ({
  region,
  userLocation,
  markers,
  onMarkerPress,
  onRegionChangeComplete,
}: GoogleMapCanvasProps) => (
  <MapView
    provider={PROVIDER_GOOGLE}
    mapType="standard"
    region={region}
    onRegionChangeComplete={(nextRegion: Region) =>
      onRegionChangeComplete(nextRegion)
    }
    showsCompass
    toolbarEnabled
    zoomControlEnabled
    style={styles.map}
  >
    {userLocation ? (
      <Marker
        coordinate={userLocation}
        title="Your location"
        description="Current device location"
      />
    ) : null}
    {markers.map((marker) => (
      <Marker
        key={marker.id}
        coordinate={marker.coordinate}
        title={marker.title}
        description={marker.description}
        onPress={() => onMarkerPress(marker.id)}
      />
    ))}
  </MapView>
);

const styles = StyleSheet.create({
  map: {
    flex: 1,
  },
});
