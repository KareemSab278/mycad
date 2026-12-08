import { useLocalSearchParams } from 'expo-router';
import { Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as C from '../../components';
import { useUserProfile } from '../../hooks/user-profile-context';
import { PeakHoursChart } from './Components/PeakHoursChart';
import { SalesChart } from './Components/SalesChart';

export const MachineInsights = () => {
  const insets = useSafeAreaInsets();
  const { profile, loading: loadingProfile } = useUserProfile();
  const HAS_PRIVS = profile?.can_view_machines === true;
  const { machine_id: routeMachineId } = useLocalSearchParams<{
    machine_id?: string | string[];
  }>();
  const machineId = Array.isArray(routeMachineId) ? routeMachineId[0] : routeMachineId;
  const validMachineId = machineId && /^[1-9][0-9]{0,8}$/.test(machineId);

  if (loadingProfile) return <C.Loader />;
  if (!HAS_PRIVS) {
    return (
      <C.Container contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}>
        <C.Alert
          tone="error"
          title="Machine stats unavailable"
          message="Your account does not have permission to view machine statistics."
        />
      </C.Container>
    );
  }

  return (
    <C.Container contentContainerStyle={{ paddingTop: Platform.OS === 'ios' ? 100 : insets.top + 12 }}>
      <View style={{ gap: 16, paddingBottom: 24 }}>
        {validMachineId ? (
          <>
            <C.Typography text={`Insights for machine ID ${machineId}`} variant="heading" />
            <SalesChart scope={{ type: 'machine', machineId }} />
            <PeakHoursChart machineId={machineId} />
          </>
        ) : (
          <C.Alert
            tone="error"
            title="Machine stats unavailable"
            message="A valid machine ID is required to view these charts."
          />
        )}
      </View>
    </C.Container>
  );
};
