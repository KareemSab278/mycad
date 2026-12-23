import { useRouter } from 'expo-router';
import { EngineerMachineDetails } from '../screens/Engineer/MachineDetails';
import { useEngineerNavigation } from '../hooks/engineer-navigation-context';

const EngineerMachineDetailsRoute = () => {
  const router = useRouter();
  const { selectedMachine, requestMachineCall } = useEngineerNavigation();

  return (
    <EngineerMachineDetails
      machine={selectedMachine}
      onCreateCall={(machineId) => {
        requestMachineCall(machineId);
        router.back();
      }}
    />
  );
};

export default EngineerMachineDetailsRoute;
