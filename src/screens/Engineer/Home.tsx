import { ClipboardList, Map, Search, Wrench } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as C from '../../components';
import { useUserProfile } from '../../hooks/user-profile-context';
import type { EngineerDestination } from './types';

type Props = {
  onNavigate?: (destination: EngineerDestination) => void;
};

export const EngineerHome = ({ onNavigate }: Props) => {
  const insets = useSafeAreaInsets();
  const { profile } = useUserProfile();

  return (
    <View style={styles.screen}>
      <C.Container
        contentContainerStyle={{
          gap: 16,
          paddingBottom: 80,
          paddingTop: insets.top + 16,
        }}
      >
        <C.Typography text="Engineer dashboard" variant="heading" />
        <C.Typography
          text={profile?.firstname ? `Welcome, ${profile.firstname}` : 'Field service tools'}
          variant="body"
        />
        <C.Box
          title="Service call overview"
          description="Live queue counts will appear when the engineer API is connected."
        >
          <C.Typography
            text="No service-call data is available yet."
            variant="caption"
          />
          <C.Buttons.Secondary
            label="Open service calls"
            onPress={() => onNavigate?.('calls')}
          />
        </C.Box>
        <C.Box
          title="Engineer tools"
          description="Look up machines, review calls, and see work on the map."
        >
          <View style={styles.actions}>
            <C.Buttons.Secondary
              icon={<ClipboardList size={20} />}
              label="Service calls"
              onPress={() => onNavigate?.('calls')}
            />
            <C.Buttons.Secondary
              icon={<Search size={20} />}
              label="Machine lookup"
              onPress={() => onNavigate?.('machines')}
            />
            <C.Buttons.Secondary
              icon={<Map size={20} />}
              label="Calls map"
              onPress={() => onNavigate?.('maps')}
            />
            <C.Buttons.Secondary
              icon={<Wrench size={20} />}
              label="Filter due map"
              onPress={() => onNavigate?.('filterDueMap')}
            />
          </View>
        </C.Box>
      </C.Container>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  actions: {
    gap: 10,
  },
});
