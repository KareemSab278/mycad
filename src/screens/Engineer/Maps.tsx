import Constants from 'expo-constants';
import * as Location from 'expo-location';
import { useCallback, useEffect, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as A from '../../api';
import { getEngineerRequestIdentity } from '../../api/engineer';
import * as C from '../../components';
import { useTheme } from '../../hooks/use-theme';
import { useUserProfile } from '../../hooks/user-profile-context';
import type {
  EngineerCallSummary,
  EngineerFilterDueMachine,
  EngineerMachineSummary,
} from '../../types';
import { GoogleMapCanvas } from './GoogleMapCanvas';
import type { MapCoordinate, MapMarker, MapRegion } from './GoogleMapCanvas.types';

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
const CALL_MARKER_LIMIT = 40;
const FILTER_MARKER_LIMIT = 250;

const parseCoordinate = (value: number | string | undefined) => {
  if (value === undefined || value === '') return null;
  const coordinate = Number(value);
  return Number.isFinite(coordinate) && coordinate !== 0 ? coordinate : null;
};

type Props = {
  initialMapView?: (typeof mapViews)[number]['value'];
  onMapViewChange?: (view: (typeof mapViews)[number]['value']) => void;
  onOpenCallDetails?: (call: EngineerCallSummary) => void;
  onOpenMachineDetails?: (machine: EngineerMachineSummary) => void;
};

export const EngineerMaps = ({
  initialMapView = 'calls',
  onMapViewChange,
  onOpenCallDetails,
  onOpenMachineDetails,
}: Props) => {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const { profile } = useUserProfile();
  const webApiKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_JS_API_KEY;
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
  const [markers, setMarkers] = useState<MapMarker[]>([]);
  const [calls, setCalls] = useState<EngineerCallSummary[]>([]);
  const [filterMachines, setFilterMachines] = useState<EngineerFilterDueMachine[]>([]);
  const [selectedCall, setSelectedCall] = useState<EngineerCallSummary | null>(null);
  const [selectedFilterMachine, setSelectedFilterMachine] = useState<EngineerFilterDueMachine | null>(null);
  const [mapError, setMapError] = useState('');
  const [errorMapView, setErrorMapView] = useState<(typeof mapViews)[number]['value'] | null>(null);
  const [loadedMapView, setLoadedMapView] = useState<(typeof mapViews)[number]['value'] | null>(null);
  const dataLoading = Boolean(profile) && loadedMapView !== mapView;
  const dataError = !profile
    ? 'The signed-in profile is unavailable.'
    : errorMapView === mapView
      ? mapError
      : '';
  const visibleMarkers = loadedMapView === mapView ? markers : [];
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
      setRegion((currentRegion) => ({
        latitude: coordinate.latitude,
        longitude: coordinate.longitude,
        latitudeDelta: currentRegion.latitudeDelta,
        longitudeDelta: currentRegion.longitudeDelta,
      }));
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

  useEffect(() => {
    if (!profile) return;

    let active = true;

    const loadMarkers = async () => {
      try {
        let nextMarkers: MapMarker[];
        if (mapView === 'calls') {
          const identity = getEngineerRequestIdentity(profile);
          const response = await A.Engineer.ListAboutCalls({
            listType: 3,
            engineerId: identity.id,
          });
          if (!active) return;
          const callRows = response.calls.slice(0, CALL_MARKER_LIMIT);
          setCalls(callRows);
          nextMarkers = callRows.flatMap((call) => {
            const latitude = parseCoordinate(call.lat);
            const longitude = parseCoordinate(call.lon);
            if (latitude === null || longitude === null) return [];
            return [{
              id: `call:${call.call_id}`,
              coordinate: { latitude, longitude },
              title: `Call ${call.call_id}`,
              description: call.site_name || call.fault_desc || '',
            }];
          });
        } else {
          const response = await A.Engineer.GetFilterDue();
          if (!active) return;
          const machineRows = response.filter.slice(0, FILTER_MARKER_LIMIT);
          setFilterMachines(machineRows);
          nextMarkers = machineRows.flatMap((machine) => {
            const latitude = parseCoordinate(machine.mhlati);
            const longitude = parseCoordinate(machine.mhlong);
            if (latitude === null || longitude === null) return [];
            return [{
              id: `filter:${machine.machine_id}`,
              coordinate: { latitude, longitude },
              title: `Machine ${machine.machine_id}`,
              description: `${machine.maculo || ''} ${machine.fidesc || ''}`.trim(),
            }];
          });
        }
        if (active) {
          setMarkers(nextMarkers);
          setMapError('');
          setErrorMapView(null);
        }
      } catch (cause: unknown) {
        console.error('Unable to load engineer map markers:', cause);
        if (active) {
          setMarkers([]);
          setMapError(cause instanceof Error ? cause.message : 'Unable to load map data.');
          setErrorMapView(mapView);
        }
      } finally {
        if (active) setLoadedMapView(mapView);
      }
    };

    void loadMarkers();
    return () => {
      active = false;
    };
  }, [mapView, profile]);

  const onMarkerPress = (id: string) => {
    const [markerType, markerId] = id.split(':');
    if (markerType === 'call') {
      setSelectedCall(calls.find((call) => String(call.call_id) === markerId) ?? null);
      setSelectedFilterMachine(null);
    } else {
      setSelectedFilterMachine(
        filterMachines.find((machine) => String(machine.machine_id) === markerId) ?? null,
      );
      setSelectedCall(null);
    }
  };

  const openSelectedMachine = () => {
    if (!selectedFilterMachine) return;
    onOpenMachineDetails?.({
      machine_id: selectedFilterMachine.machine_id,
      location: selectedFilterMachine.maculo,
      postcode: selectedFilterMachine.mapost,
      model_name: selectedFilterMachine.svdesc,
      latitude: selectedFilterMachine.mhlati,
      longitude: selectedFilterMachine.mhlong,
    });
  };

  return (
    <View style={styles.screen}>
      <C.Container
        contentContainerStyle={{
          gap: 16,
          paddingBottom: 80,
          paddingTop: insets.top + 70
        }}
      >
        <C.Typography text="Maps" variant="heading" />
        <C.Tabs
          items={mapViews}
          value={mapView}
          onValueChange={(view) => {
            setMapView(view);
            setSelectedCall(null);
            setSelectedFilterMachine(null);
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
                markers={visibleMarkers}
                onMarkerPress={onMarkerPress}
                onRegionChangeComplete={setRegion}
                apiKey={webApiKey}
              />
            ) : (
              <C.Typography
                text="Google Maps is not configured. Set the platform API key in your local environment and rebuild the native app."
                variant="caption"
              />
            )}
          </View>
          {dataLoading ? <C.Loader /> : null}
          {dataError ? (
            <C.Box title="Map data unavailable">
              <C.Typography text={dataError} variant="caption" />
            </C.Box>
          ) : null}
          {!dataLoading && !dataError ? (
            <C.Typography
              text={`${visibleMarkers.length} ${mapView === 'calls' ? 'service call' : 'filter-due machine'} locations`}
              variant="caption"
            />
          ) : null}
          {selectedCall ? (
            <C.Box
              title={`Call ${selectedCall.call_id}`}
              description={selectedCall.site_name || 'Site information unavailable'}
            >
              <C.Typography
                text={`Machine ${selectedCall.machine_id}${selectedCall.fault_desc ? ` · ${selectedCall.fault_desc}` : ''}`}
                variant="caption"
              />
              <C.Buttons.Secondary
                label="Open call"
                onPress={() => onOpenCallDetails?.(selectedCall)}
              />
            </C.Box>
          ) : null}
          {selectedFilterMachine ? (
            <C.Box
              title={`Machine ${selectedFilterMachine.machine_id}`}
              description={selectedFilterMachine.maculo || 'Location unavailable'}
            >
              <C.Typography
                text={selectedFilterMachine.fidesc || selectedFilterMachine.svdesc || 'Filter due'}
                variant="caption"
              />
              <C.Buttons.Secondary label="View machine" onPress={openSelectedMachine} />
            </C.Box>
          ) : null}
          <C.Buttons.Secondary
            label={locationStatus === 'requesting' ? 'Getting location...' : 'Use my current location'}
            onPress={requestLocation}
            isDisabled={!mapsConfigured || locationStatus === 'requesting'}
          />
          {locationStatus === 'denied' ? (
            <C.Typography
              text="Location permission needed: allow access to use your current position on the map."
              variant="caption"
            />
          ) : null}
          {locationStatus === 'error' ? (
            <C.Typography
              text="Location unavailable. Check location services and try again."
              variant="caption"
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
