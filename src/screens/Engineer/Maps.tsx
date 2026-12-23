import Constants from 'expo-constants';
import * as Location from 'expo-location';
import { useCallback, useEffect, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as C from '../../components';
import { useTheme } from '../../hooks/use-theme';
import { GoogleMapCanvas } from './GoogleMapCanvas';
import type { MapCoordinate, MapRegion } from './GoogleMapCanvas.types';


const mapViews = [
  { label: 'Calls map', value: 'calls' },
  { label: 'Filter due', value: 'filters' },
] as const;

const DEFAULT_REGION: MapRegion = {
  latitude: 52.69843,
  longitude: -2.138244,
  latitudeDelta: 1.8,
  longitudeDelta: 1.8,
};

type Props = {
  initialMapView?: (typeof mapViews)[number]['value'];
  onMapViewChange?: (view: (typeof mapViews)[number]['value']) => void;
};

export const EngineerMaps = ({
  initialMapView = 'calls',
  onMapViewChange,
}: Props) => {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const webApiKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_JS_API_KEY;
  const androidApiKey = process.env.EXPO_PUBLIC_ANDROID_GOOGLE_MAPS_JS_API_KEY;
  const iosApiKey = process.env.EXPO_PUBLIC_IOS_GOOGLE_MAPS_JS_API_KEY;
  const nativeKeysConfigured = Constants.expoConfig?.extra?.googleMapsKeysConfigured as
    | { ios?: boolean; android?: boolean }
    | undefined;
  const mapsConfigured = Platform.OS === 'web'
    ? Boolean(webApiKey)
    : Platform.OS === 'ios'
      ? nativeKeysConfigured?.ios === true
      : nativeKeysConfigured?.android === true;
  const [mapView, setMapView] = useState<(typeof mapViews)[number]['value']>(initialMapView);
  const [region, setRegion] = useState(DEFAULT_REGION);
  const [userLocation, setUserLocation] = useState<MapCoordinate | null>(null);
  const [locationStatus, setLocationStatus] = useState<
    'idle' | 'requesting' | 'granted' | 'denied' | 'error'
  >('idle');
  const title = mapView === 'calls' ? 'Service-call map' : 'Filter-due map';

  const requestLocation = useCallback(async () => {
    setLocationStatus('requesting');
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') {
        setUserLocation(null);
        setLocationStatus('denied');
        return;
      }

      const currentLocation = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const coordinate = {
        latitude: currentLocation.coords.latitude,
        longitude: currentLocation.coords.longitude,
      };
      setUserLocation(coordinate);
      setRegion((currentRegion) => ({ ...currentRegion, ...coordinate }));
      setLocationStatus('granted');
    } catch (error) {
      console.error('Unable to request the current location:', error);
      setUserLocation(null);
      setLocationStatus('error');
    }
  }, []);

  useEffect(() => {
    if (!mapsConfigured) return;
    const frame = requestAnimationFrame(() => {
      void requestLocation();
    });
    return () => cancelAnimationFrame(frame);
  }, [mapsConfigured, requestLocation]);

  return (
    <View style={styles.screen}>
      <C.Container
        contentContainerStyle={{
          gap: 16,
          paddingBottom: 80,
          paddingTop: insets.top + 16,
        }}
      >
        <C.Typography text="Maps" variant="heading" />
        <C.Tabs
          items={mapViews}
          value={mapView}
          onValueChange={(view) => {
            setMapView(view);
            onMapViewChange?.(view);
          }}
        />
        <C.Box
          title={title}
          description={
            mapView === 'calls'
              ? 'View outstanding service calls by location.'
              : 'Find machines that are due for a filter change.'
          }
        >
          <View style={[styles.mapFrame, { borderColor: theme.border }]}>
            {mapsConfigured ? (
              <GoogleMapCanvas
                region={region}
                userLocation={userLocation}
                onRegionChangeComplete={setRegion}
                apiKey={webApiKey}
              />
            ) : (
              <C.Alert
                tone="warning"
                title="Google Maps is not configured"
                message="Set the platform Google Maps API key in your local environment and rebuild the native app."
              />
            )}
          </View>
          <C.Typography
            text="Service-call and filter markers will appear when the engineer API is connected."
            variant="caption"
          />
          <C.Buttons.Secondary
            label={locationStatus === 'requesting' ? 'Getting location...' : 'Use my current location'}
            onPress={requestLocation}
            isDisabled={!mapsConfigured || locationStatus === 'requesting'}
          />
          {locationStatus === 'denied' ? (
            <C.Alert
              tone="warning"
              title="Location permission needed"
              message="Allow location access to use your current position on the map."
            />
          ) : null}
          {locationStatus === 'error' ? (
            <C.Alert
              tone="error"
              title="Location unavailable"
              message="Could not get your current location. Check location services and try again."
            />
          ) : null}
          {userLocation && locationStatus === 'granted' ? (
            <C.Typography
              text={`Current position ready (${userLocation.latitude.toFixed(4)}, ${userLocation.longitude.toFixed(4)})`}
              variant="caption"
            />
          ) : null}
        </C.Box>
      </C.Container>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  mapFrame: {
    borderRadius: 12,
    borderWidth: 1,
    height: 360,
    overflow: 'hidden',
  },
});
