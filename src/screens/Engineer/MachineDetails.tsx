import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as A from '../../api';
import * as C from '../../components';
import type {
  EngineerApiRecord,
  EngineerCallHistoryResponse,
  EngineerMachineDetailsResponse,
  EngineerMachineFilterInfo,
  EngineerMachineSummary,
  EngineerMachineVisitInfo,
} from '../../types';

const detailTabs = [
  { label: 'Machine', value: 'machine' },
  { label: 'Filter', value: 'filter' },
  { label: 'Meters', value: 'meters' },
  { label: 'Stock', value: 'stock' },
  { label: 'Calls', value: 'calls' },
] as const;

const displayValue = (value: unknown) =>
  typeof value === 'string' || typeof value === 'number' ? String(value).trim() : '';

const cleanAddress = (address?: string) =>
  address?.replace(/<br\s*\/?>/gi, ', ').replace(/<[^>]*>/g, '').trim() ?? '';

const displayRow = (label: string, value: unknown) => {
  const text = displayValue(value);
  return text ? <C.Typography key={label} text={`${label}: ${text}`} variant="caption" /> : null;
};

const detailsForRow = (row: EngineerApiRecord, fields: [string, string][]) =>
  fields.map(([key, label]) => displayRow(label, row[key]));

type Props = {
  machine?: EngineerMachineSummary | null;
  onBack: () => void;
  onCreateCall?: (machineId: string) => void;
};

export const EngineerMachineDetails = ({ machine, onBack, onCreateCall }: Props) => {
  const insets = useSafeAreaInsets();
  const [selectedTab, setSelectedTab] = useState<(typeof detailTabs)[number]['value']>('machine');
  const [details, setDetails] = useState<EngineerMachineDetailsResponse | null>(null);
  const [history, setHistory] = useState<EngineerCallHistoryResponse | null>(null);
  const [filterInfo, setFilterInfo] = useState<EngineerMachineFilterInfo | null>(null);
  const [visitInfo, setVisitInfo] = useState<EngineerMachineVisitInfo | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [loadedMachineId, setLoadedMachineId] = useState<string | null>(null);
  const machineIsLoaded = Boolean(machine) && loadedMachineId === String(machine?.machine_id);
  const loading = Boolean(machine) && !machineIsLoaded;

  useEffect(() => {
    if (!machine) return;

    let active = true;
    const machineId = machine.machine_id;

    const loadDetails = async () => {
      const results = await Promise.allSettled([
        A.Engineer.GetMachine(machineId),
        A.Engineer.GetCallHistory(machineId),
        A.Engineer.GetMachineFilterInfo(machineId),
        A.Engineer.GetMachineVisitInfo(machineId),
      ]);

      if (!active) return;

      const messages: string[] = [];
      const [machineResult, historyResult, filterResult, visitResult] = results;
      if (machineResult.status === 'fulfilled') setDetails(machineResult.value);
      else {
        console.error('Unable to load engineer machine details:', machineResult.reason);
        messages.push('Machine details could not be loaded.');
      }
      if (historyResult.status === 'fulfilled') setHistory(historyResult.value);
      else {
        console.error('Unable to load machine call history:', historyResult.reason);
        messages.push('Call history could not be loaded.');
      }
      if (filterResult.status === 'fulfilled') setFilterInfo(filterResult.value);
      else {
        console.error('Unable to load machine filter information:', filterResult.reason);
        messages.push('Filter information could not be loaded.');
      }
      if (visitResult.status === 'fulfilled') setVisitInfo(visitResult.value);
      else {
        console.error('Unable to load machine visit information:', visitResult.reason);
        messages.push('Visit information could not be loaded.');
      }

      setErrors(messages);
      setLoadedMachineId(String(machineId));
    };

    void loadDetails();
    return () => {
      active = false;
    };
  }, [machine]);

  const currentDetails = machineIsLoaded ? details : null;
  const currentHistory = machineIsLoaded ? history : null;
  const currentFilterInfo = machineIsLoaded ? filterInfo : null;
  const currentVisitInfo = machineIsLoaded ? visitInfo : null;
  const currentErrors = machineIsLoaded ? errors : [];
  const info = currentDetails?.info;

  return (
    <View style={styles.screen}>
      <C.Container
        contentContainerStyle={{
          gap: 16,
          paddingBottom: 32,
          paddingTop: insets.top + 16,
        }}
      >
        <C.Buttons.Ghost label="Back to machine lookup" onPress={onBack} />
        <C.Typography
          text={machine ? `Machine ${machine.machine_id}` : 'Machine details'}
          variant="heading"
        />
        <C.Tabs
          items={detailTabs}
          value={selectedTab}
          onValueChange={setSelectedTab}
        />
        {currentErrors.length ? (
          <C.Box title="Some machine data is unavailable">
            <C.Typography text={currentErrors.join(' ')} variant="caption" />
          </C.Box>
        ) : null}
        {loading ? <C.Loader /> : null}
        {!machine ? (
          <C.Box title="Machine not selected">
            <C.Typography text="Return to machine lookup and select a machine." variant="caption" />
          </C.Box>
        ) : null}
        {selectedTab === 'machine' && machine ? (
          <>
            <C.Box title="Machine">
              <View style={styles.data}>
                {displayRow('Machine number', machine.machine_id)}
                {displayRow('Model', machine.model_name || machine.root_model)}
                {displayRow('Model type', machine.model_type)}
                {displayRow('Account', machine.account_id)}
                {displayRow('Location', machine.location)}
                {displayRow('Postcode', machine.postcode)}
                {displayRow('Serial number', machine.serial_no)}
                {displayRow('Operator', machine.operator)}
                {displayRow('Telephone', machine.main_tele)}
                {displayRow('Address', cleanAddress(machine.located))}
                {info ? detailsForRow(info, [
                  ['maculo', 'Machine location'],
                  ['mapost', 'Machine postcode'],
                ]) : null}
              </View>
            </C.Box>
            <C.Box title="Coin unit and card reader">
              <View style={styles.data}>
                {displayRow('Coin unit', machine.coin_unit)}
                {displayRow('Coin unit type', machine.coin_unit_desc)}
                {displayRow('Card reader ID', machine.card_reader_id)}
                {displayRow('Card reader model', machine.card_reader_model)}
              </View>
            </C.Box>
            <C.Box title="Service schedule">
              <View style={styles.data}>
                {displayRow('Due today', currentVisitInfo?.due_today === 1 ? 'Yes' : currentVisitInfo ? 'No' : '')}
                {displayRow('Next visit due', currentVisitInfo?.next_visit_due)}
                {displayRow('Last stock visit', currentVisitInfo?.last_stock_visits)}
                {displayRow('Last meter visit', currentVisitInfo?.last_meter_visits)}
              </View>
            </C.Box>
            <C.Buttons.Primary
              label="Create service call for this machine"
              onPress={() => onCreateCall?.(String(machine.machine_id))}
            />
          </>
        ) : null}
        {selectedTab === 'filter' ? (
          <C.Box title="Filter information">
            {currentFilterInfo?.filter ? (
              <View style={styles.data}>
                {detailsForRow(currentFilterInfo.filter, [
                  ['filter_status', 'Filter status'],
                  ['fidesc', 'Filter type'],
                  ['ficode', 'Filter code'],
                  ['flbypa', 'Bypass'],
                  ['prev_date', 'Previous filter change'],
                  ['volume', 'Volume'],
                ])}
              </View>
            ) : (
              <C.Typography
                text={loading ? 'Loading filter information…' : 'No filter information is available.'}
                variant="caption"
              />
            )}
          </C.Box>
        ) : null}
        {selectedTab === 'meters' ? (
          currentDetails?.meters.length ? currentDetails.meters.map((meter, index) => (
            <C.Box key={`${String(meter.mrdatef ?? index)}-${index}`} title={`Meter reading ${index + 1}`}>
              <View style={styles.data}>
                {detailsForRow(meter, [
                  ['mrdatef', 'Date'],
                  ['mrtimef', 'Time'],
                  ['mrmtr1', 'Meter 1'],
                  ['mrmtr2', 'Meter 2'],
                  ['mrmtr3', 'Meter 3'],
                  ['mrinc1', 'Increment'],
                  ['mrval1', 'Bag value'],
                ])}
              </View>
            </C.Box>
          )) : (
            <C.Box title="Meters">
              <C.Typography text="No meter readings are available." variant="caption" />
            </C.Box>
          )
        ) : null}
        {selectedTab === 'stock' ? (
          currentDetails?.stock.length ? currentDetails.stock.map((stock, index) => (
            <C.Box key={`${String(stock.asdatef ?? index)}-${index}`} title={`Stock visit ${index + 1}`}>
              <View style={styles.data}>
                {detailsForRow(stock, [
                  ['asdatef', 'Date'],
                  ['astimef', 'Time'],
                  ['emname', 'Engineer'],
                  ['prnams', 'Part'],
                  ['asqnty', 'Quantity'],
                ])}
              </View>
            </C.Box>
          )) : (
            <C.Box title="Stock">
              <C.Typography text="No stock visits are available." variant="caption" />
            </C.Box>
          )
        ) : null}
        {selectedTab === 'calls' ? (
          currentHistory?.calls.length ? currentHistory.calls.map((call, index) => (
            <C.Box key={`${String(call.sacall ?? index)}-${index}`} title={`Call ${String(call.sacall ?? '')}`}>
              <View style={styles.data}>
                {detailsForRow(call, [
                  ['sadat1', 'Date'],
                  ['satim1', 'Time'],
                  ['enname', 'Engineer'],
                  ['sanarr', 'Notes'],
                  ['sadesc', 'Fault'],
                ])}
              </View>
            </C.Box>
          )) : (
            <C.Box title="Call history">
              <C.Typography text="No call history is available." variant="caption" />
            </C.Box>
          )
        ) : null}
      </C.Container>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  data: {
    gap: 6,
  },
});
