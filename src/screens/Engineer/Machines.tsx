import { useCallback, useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as A from '../../api';
import * as C from '../../components';
import type { EngineerMachineSummary } from '../../types';

const RESULT_LIMIT = 30;

const cleanAddress = (address?: string) =>
  address?.replace(/<br\s*\/?>/gi, ', ').replace(/<[^>]*>/g, '').trim() ?? '';

type Props = {
  onOpenMachineDetails?: (machine: EngineerMachineSummary) => void;
};

export const EngineerMachines = ({ onOpenMachineDetails }: Props) => {
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState('');
  const [machines, setMachines] = useState<EngineerMachineSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadMachines = useCallback(async () => {
    try {
      const response = await A.Engineer.ListMachines();
      setMachines(response.machines);
      setError('');
    } catch (cause: unknown) {
      console.error('Unable to load engineer machine directory:', cause);
      setError(cause instanceof Error ? cause.message : 'Unable to load machines.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      void loadMachines();
    });
    return () => cancelAnimationFrame(frame);
  }, [loadMachines]);

  const matchingMachines = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return machines;
    return machines.filter((machine) => Object.values(machine).some((value) =>
      (typeof value === 'string' || typeof value === 'number') &&
      String(value).toLowerCase().includes(query),
    ));
  }, [machines, search]);

  const visibleMachines = matchingMachines.slice(0, RESULT_LIMIT);

  return (
    <View style={styles.screen}>
      <C.Container
        contentContainerStyle={{
          gap: 16,
          paddingBottom: 80,
          paddingTop: insets.top + 16,
        }}
      >
        <C.Typography text="Machine lookup" variant="heading" />
        <C.Box
          title="Find a machine"
          description="Search by machine number, account, location, or model."
        >
          <C.SearchField
            value={search}
            onChangeText={setSearch}
            placeholder="Search machines"
          />
        </C.Box>
        {error ? (
          <C.Box title="Machines unavailable">
            <C.Typography text={error} variant="caption" />
            <C.Buttons.Secondary
              label="Retry"
              onPress={() => {
                setLoading(true);
                void loadMachines();
              }}
            />
          </C.Box>
        ) : null}
        {loading ? <C.Loader /> : null}
        {!loading && !error && visibleMachines.length === 0 ? (
          <C.Box title="No machines found">
            <C.Typography
              text={search.trim() ? 'Try a different search.' : 'No machines are available.'}
              variant="caption"
            />
          </C.Box>
        ) : null}
        {!loading && !error ? visibleMachines.map((machine) => (
          <C.Box
            key={String(machine.machine_id)}
            title={`Machine ${machine.machine_id}`}
            description={machine.model_name || machine.root_model || 'Model information unavailable'}
          >
            <View style={styles.machineInfo}>
              {machine.location ? (
                <C.Typography text={`Location: ${machine.location}`} variant="caption" />
              ) : null}
              {machine.postcode ? (
                <C.Typography text={`Postcode: ${machine.postcode}`} variant="caption" />
              ) : null}
              {machine.account_id !== undefined ? (
                <C.Typography text={`Account: ${machine.account_id}`} variant="caption" />
              ) : null}
              {machine.serial_no ? (
                <C.Typography text={`Serial: ${machine.serial_no}`} variant="caption" />
              ) : null}
              {machine.located ? (
                <C.Typography text={cleanAddress(machine.located)} variant="caption" />
              ) : null}
            </View>
            <C.Buttons.Secondary
              label="View machine"
              onPress={() => onOpenMachineDetails?.(machine)}
            />
          </C.Box>
        )) : null}
        {!loading && !error && matchingMachines.length > RESULT_LIMIT ? (
          <C.Typography
            text={`Showing ${RESULT_LIMIT} of ${matchingMachines.length} matching machines.`}
            variant="caption"
          />
        ) : null}
      </C.Container>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  machineInfo: {
    gap: 4,
  },
});
