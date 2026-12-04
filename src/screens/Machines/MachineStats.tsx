import { useLocalSearchParams, useRouter } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as C from '../../components';
import { PeakHoursChart } from './Components/PeakHoursChart';
import { SalesChart } from './Components/SalesChart';

export const MachineStats = () => {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { machine_id: routeMachineId } = useLocalSearchParams<{
    machine_id?: string | string[];
  }>();
  const machineId = Array.isArray(routeMachineId) ? routeMachineId[0] : routeMachineId;
  const validMachineId = machineId && /^[1-9][0-9]{0,8}$/.test(machineId);

  return (
    <C.Container contentContainerStyle={{ paddingTop: insets.top + 12 }}>
      <View style={{ gap: 16, paddingBottom: 24 }}>
        {validMachineId ? (
          <>
            <C.Typography text={`Stats for machine ID ${machineId}`} variant="heading" />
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
