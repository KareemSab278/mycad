import { ChevronRight } from 'lucide-react-native';
import { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as A from '../../api';
import * as C from '../../components';
import { useTheme } from '../../hooks/use-theme';
import type { EngineerMachineSummary } from '../../types';

const MACHINE_PAGE_SIZE = 50;

const cleanAddress = (address?: string) =>
  address?.replace(/<br\s*\/?>/gi, ', ').replace(/<[^>]*>/g, '').trim() ?? '';

type Props = {
  onOpenMachineDetails?: (machine: EngineerMachineSummary) => void;
};

export const EngineerMachines = ({ onOpenMachineDetails }: Props) => {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);
  const [visibleMachineCount, setVisibleMachineCount] = useState(MACHINE_PAGE_SIZE);
  const [machines, setMachines] = useState<EngineerMachineSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedMachineId, setExpandedMachineId] = useState<string | null>(null);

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

  const searchableMachines = useMemo(() => machines.map((machine) => ({
    machine,
    searchText: Object.values(machine)
      .filter((value) => typeof value === 'string' || typeof value === 'number')
      .join(' ')
      .toLowerCase(),
  })), [machines]);

  const matchingMachines = useMemo(() => {
    const query = deferredSearch.trim().toLowerCase();
    if (!query) return searchableMachines;
    return searchableMachines.filter(({ searchText }) => searchText.includes(query));
  }, [deferredSearch, searchableMachines]);

  const visibleMachines = useMemo(
    () => matchingMachines
      .slice(0, visibleMachineCount)
      .map(({ machine }) => machine),
    [matchingMachines, visibleMachineCount],
  );
  const searchIsActive = Boolean(deferredSearch.trim());

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <FlatList
        data={error ? [] : visibleMachines}
        keyExtractor={(machine) => String(machine.machine_id)}
        extraData={expandedMachineId}
        initialNumToRender={12}
        maxToRenderPerBatch={12}
        keyboardShouldPersistTaps="handled"
        windowSize={5}
        contentContainerStyle={[
          styles.listContent,
          { paddingTop: insets.top + 60 },
        ]}
        ListHeaderComponent={(
          <View style={styles.listHeader}>
            <C.Typography text="Machine lookup" variant="heading" />
            <C.Box
              title="Find a machine"
              description="Search by machine number, account, location, or model."
            >
              <C.SearchField
                value={search}
                onChangeText={(value) => {
                  setSearch(value);
                  setVisibleMachineCount(MACHINE_PAGE_SIZE);
                }}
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
            {!loading && !error ? (
              <C.Typography
                text={matchingMachines.length > visibleMachines.length
                  ? `Showing ${visibleMachines.length} of ${matchingMachines.length}${searchIsActive ? ' matching' : ''} machines`
                  : `${matchingMachines.length}${searchIsActive ? ' matching' : ''} machine${matchingMachines.length === 1 ? '' : 's'}`}
                variant="caption"
              />
            ) : null}
          </View>
        )}
        ListEmptyComponent={!loading && !error ? (
          <C.Box title="No machines found">
            <C.Typography
              text={searchIsActive ? 'Try a different search.' : 'No machines are available.'}
              variant="caption"
            />
          </C.Box>
        ) : undefined}
        ListFooterComponent={matchingMachines.length > visibleMachines.length ? (
          <View style={styles.showMore}>
            <C.Buttons.Secondary
              label={`Show ${Math.min(MACHINE_PAGE_SIZE, matchingMachines.length - visibleMachines.length)} more machines`}
              onPress={() => setVisibleMachineCount((count) => count + MACHINE_PAGE_SIZE)}
            />
          </View>
        ) : undefined}
        renderItem={({ item: machine }) => {
          const machineKey = String(machine.machine_id);
          const isExpanded = expandedMachineId === machineKey;
          const model = machine.model_name || machine.root_model || 'Model information unavailable';
          const location = machine.location || 'Location unavailable';

          return (
            <View
              style={[
                styles.machineRow,
                { backgroundColor: theme.backgroundElement, borderColor: theme.border },
              ]}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${isExpanded ? 'Hide' : 'Show'} details for machine ${machine.machine_id}`}
                accessibilityState={{ expanded: isExpanded }}
                onPress={() => setExpandedMachineId(isExpanded ? null : machineKey)}
                style={styles.machineSummary}
              >
                <C.Typography text={`Machine ${machine.machine_id}`} variant="body" />
                <C.Typography
                  text={`${model} | ${location}`}
                  variant="caption"
                  style={styles.machineDescription}
                />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`View machine ${machine.machine_id}`}
                onPress={() => onOpenMachineDetails?.(machine)}
                style={styles.viewMachineButton}
              >
                <ChevronRight size={22} color={theme.textSecondary} />
              </Pressable>
              {isExpanded ? (
                <View style={[styles.machineDetails, { borderTopColor: theme.border }]}>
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
              ) : null}
            </View>
          );
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  listContent: {
    alignSelf: 'center',
    flexGrow: 1,
    gap: 8,
    maxWidth: 760,
    paddingBottom: 80,
    paddingHorizontal: 5,
    width: '100%',
  },
  listHeader: {
    gap: 16,
  },
  showMore: {
    paddingTop: 8,
  },
  machineRow: {
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingLeft: 12,
    paddingRight: 4,
  },
  machineSummary: {
    flex: 1,
    gap: 2,
    minWidth: 0,
    paddingVertical: 10,
  },
  machineDescription: {
    flexShrink: 1,
  },
  viewMachineButton: {
    alignItems: 'center',
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  machineDetails: {
    borderTopWidth: StyleSheet.hairlineWidth,
    flexBasis: '100%',
    gap: 4,
    paddingBottom: 10,
    paddingTop: 8,
  },
});
