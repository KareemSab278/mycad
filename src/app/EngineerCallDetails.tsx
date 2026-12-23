import { EngineerCallDetails } from '../screens/Engineer/CallDetails';
import { useEngineerNavigation } from '../hooks/engineer-navigation-context';

const EngineerCallDetailsRoute = () => {
  const { selectedCall } = useEngineerNavigation();
  return <EngineerCallDetails call={selectedCall} />;
};

export default EngineerCallDetailsRoute;
