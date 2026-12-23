import {
  ChevronRight,
  ClipboardList,
  Layers,
  Map,
  PhoneCall,
  QrCode,
  Search,
  Wrench,
} from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as A from '../../api';
import * as C from '../../components';
import { useUserProfile } from '../../hooks/user-profile-context';
import { useTheme } from '../../hooks/use-theme';
import { getEngineerRequestIdentity } from '../../api/engineer';
import type { EngineerCallCounts, EngineerCallListType } from '../../types';
import type { EngineerDestination } from './types';

type Props = {
  onNavigate?: (destination: EngineerDestination, callQueue?: EngineerCallListType) => void;
};

export const EngineerHome = ({ onNavigate }: Props) => {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const { profile } = useUserProfile();
  const [counts, setCounts] = useState<EngineerCallCounts | null>(null);
  const [countsLoading, setCountsLoading] = useState(true);
  const [countsError, setCountsError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (!profile) return;

    let active = true;

    const loadCounts = async () => {
      setCountsLoading(true);
      setCountsError('');
      try {
        const identity = getEngineerRequestIdentity(profile);
        const response = await A.Engineer.GetCallCounts(identity.id);
        if (active) setCounts(response);
      } catch (error: unknown) {
        if (active) {
          console.error('Unable to load engineer call counts:', error);
          setCountsError(error instanceof Error ? error.message : 'Unable to load service-call counts.');
        }
      } finally {
        if (active) setCountsLoading(false);
      }
    };

    void loadCounts();

    return () => {
      active = false;
    };
  }, [profile, refreshKey]);

  const callMenu = [
    { label: 'My Service Calls', countKey: 'calls_nonpart', queue: 1, Icon: Layers, color: '#2638FF' },
    { label: 'My Awaiting Part Calls', countKey: 'calls_parts', queue: 2, Icon: Wrench, color: '#FF2D2D' },
    { label: 'All My Calls (inc Prev)', countKey: 'all_calls', queue: 3, Icon: Layers, color: theme.text },
    { label: 'All Calls (Outstanding)', countKey: 'outstanding_calls', queue: 99, Icon: Layers, color: '#FF8500' },
    { label: 'QRCODE Inbox', countKey: 'qrcode_calls', queue: 4, Icon: QrCode, color: '#9700A8' },
    { label: 'CALL Inbox', countKey: 'inbox_calls', queue: 5, Icon: PhoneCall, color: '#9700A8' },
  ] as const;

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
        <C.Box title="Calls Menu">
          {profile && countsLoading ? <C.Loader /> : null}
          {!profile ? (
            <C.Typography text="Counts unavailable: the signed-in profile is unavailable." variant="caption" />
          ) : null}
          {!countsLoading && countsError ? (
            <C.Typography text={`Counts unavailable: ${countsError}`} variant="caption" />
          ) : null}
          {counts && !countsError ? (
            <View style={[styles.menu, { borderTopColor: theme.border }]}>
              {callMenu.map(({ label, countKey, queue, Icon, color }) => (
                <Pressable
                  key={label}
                  accessibilityRole="button"
                  accessibilityLabel={`${label}, ${counts[countKey]} calls`}
                  style={[styles.menuRow, { borderBottomColor: theme.border }]}
                  onPress={() => onNavigate?.('calls', queue)}
                >
                  <Icon size={22} color={color} />
                  <C.Typography text={label} variant="body" style={{ flex: 1 }} />
                  <C.Typography
                    text={String(counts[countKey])}
                    variant="body"
                    style={{
                      minWidth: 32,
                      overflow: 'hidden',
                      borderRadius: 18,
                      paddingLeft: 8,
                      paddingRight: 8,
                      paddingTop: 2,
                      paddingBottom: 2,
                      backgroundColor: theme.button,
                      color: theme.buttonText,
                      textAlign: 'center',
                      fontWeight: '700',
                    }}
                  />
                  <ChevronRight size={22} color={theme.textSecondary} />
                </Pressable>
              ))}
            </View>
          ) : null}
          <C.Buttons.Primary
            label={profile && countsLoading ? 'Refreshing...' : 'Refresh'}
            onPress={() => setRefreshKey((key) => key + 1)}
            isDisabled={countsLoading || !profile}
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
  menu: {
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  menuRow: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
