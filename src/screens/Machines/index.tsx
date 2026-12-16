import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Machine } from '../../api';
import * as C from '../../components';
import { useAccountSelection } from '../../hooks/account-selection-context';
import { useUserProfile } from '../../hooks/user-profile-context';
import type { LinkedMachine } from '../../types';
import { MachineGrid } from './Components';
import { styles } from './styles';

export const Machines = () => {
  const router = useRouter();
  const { intent: routeIntent } = useLocalSearchParams<{ intent?: string | string[] }>();
  const intent = Array.isArray(routeIntent) ? routeIntent[0] : routeIntent;
  const insets = useSafeAreaInsets();
  const isReportFaultFlow = intent === 'report_fault';
  const { profile, loading: loadingProfile } = useUserProfile();
  const canViewMachines = profile?.can_view_machines === true;
  const {
    selectedAccount,
    loadingAccounts,
    accountError,
  } = useAccountSelection();
  const [result, setResult] = useState<{
    accountId: string;
    machines: LinkedMachine[];
    error: string;
  } | null>(null);
  const accountId = selectedAccount?.account_id ?? '';
  const currentResult = result?.accountId === accountId ? result : null;
  const machines = currentResult?.machines ?? [];
  const machineError = currentResult?.error ?? '';

  useEffect(() => {
    if (!canViewMachines || loadingAccounts || accountError || !selectedAccount) return;

    const controller = new AbortController();
    let active = true;

    const loadMachines = async () => {
      try {
        const accountMachines = await Machine.GetAllForAccounts(
          [selectedAccount],
          controller.signal,
        );
        if (active) {
          setResult({
            accountId: selectedAccount.account_id,
            machines: accountMachines,
            error: '',
          });
        }
      } catch (error) {
        if (active) {
          console.error('Unable to load installed machine data:', error);
          setResult({
            accountId: selectedAccount.account_id,
            machines: [],
            error: 'Unable to load your machines. Please try again later.',
          });
        }
      }
    };

    void loadMachines();

    return () => {
      active = false;
      controller.abort();
    };
  }, [accountError, canViewMachines, loadingAccounts, selectedAccount]);

  if (loadingProfile) return <C.Loader />;
  if (!canViewMachines) {
    return (
      <C.Container contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}>
        <C.Alert
          tone="error"
          title="Machines unavailable"
          message="Your account does not have permission to view machines."
        />
      </C.Container>
    );
  }
  if (loadingAccounts || (selectedAccount && !accountError && !currentResult)) {
    return <C.Loader />;
  }

  return (
    <C.Container
      contentContainerStyle={{
      flexGrow: 1,
      justifyContent: 'flex-start',
      paddingBottom: isReportFaultFlow ? 30 : 24,
      paddingTop: insets.top + (isReportFaultFlow && Platform.OS !== 'android' ? 60 : 12),
      }}
    >
      <View style={styles.page}>
        <View style={styles.header}>
          <C.Typography
          text={isReportFaultFlow ? 'Choose a machine to report a fault' : 'Choose a machine'}
            variant="heading"
          />
        </View>
        {accountError ? (
          <C.Alert tone="error" title="Machines unavailable" message={accountError} />
        ) : machineError ? (
          <C.Alert tone="error" title="Machines unavailable" message={machineError} />
        ) : !selectedAccount ? (
          <C.Typography text="Select a linked account to view its machines." variant="caption" />
        ) : machines.length === 0 ? (
          <C.Typography text="No installed machines are available for this account." variant="caption" />
        ) : (
          <MachineGrid
            machines={machines}
            onMachinePress={(entry) => router.push({
              pathname: '/MachineDetails',
              params: {
                account_id: entry.account.account_id,
                machine_id: entry.machine.machine_id,
                ...(isReportFaultFlow ? { intent } : {}),
              },
            })}
          />
        )}
      </View>
    </C.Container>
  );
};
