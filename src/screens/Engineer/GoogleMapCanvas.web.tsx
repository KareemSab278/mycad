import { APIProvider, Map, Marker } from '@vis.gl/react-google-maps';
import { StyleSheet, View } from 'react-native';
import type { GoogleMapCanvasProps } from './GoogleMapCanvas.types';

export const GoogleMapCanvas = ({
  region,
  userLocation,
  apiKey,
}: GoogleMapCanvasProps) => {
  if (!apiKey) return null;

  return (
    <View style={styles.container}>
      <APIProvider apiKey={apiKey}>
        <Map
          center={{ lat: region.latitude, lng: region.longitude }}
          zoom={7}
          mapTypeId="roadmap"
          style={styles.map}
          fullscreenControl
          zoomControl
        >
          {userLocation ? (
            <Marker
              position={{
                lat: userLocation.latitude,
                lng: userLocation.longitude,
              }}
              title="Your location"
            />
          ) : null}
        </Map>
      </APIProvider>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    height: 360,
    width: '100%',
  },
  map: {
    height: '100%',
    width: '100%',
  },
});
