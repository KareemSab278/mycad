import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as A from '../../api';
import { getEngineerRequestIdentity } from '../../api/engineer';
import * as C from '../../components';
import { useUserProfile } from '../../hooks/user-profile-context';
import type {
  EngineerApiRecord,
  EngineerCallHistoryResponse,
  EngineerCallSummary,
  EngineerFault,
  EngineerMachineDetailsResponse,
  EngineerVisit,
  EngineerVisitListResponse,
} from '../../types';

const detailTabs = [
  { label: 'Call', value: 'call' },
  { label: 'Machine', value: 'machine' },
  { label: 'Visits', value: 'visits' },
  { label: 'History', value: 'history' },
  { label: 'Stock', value: 'stock' },
] as const;

const displayValue = (value: unknown) =>
  typeof value === 'string' || typeof value === 'number' ? String(value).trim() : '';

const cleanLabel = (label?: string) =>
  label?.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]*>/g, '').trim() ?? '';

const displayRow = (label: string, value: unknown) => {
  const text = displayValue(value);
  return text ? <C.Typography key={label} text={`${label}: ${text}`} variant="caption" /> : null;
};

const dataRows = (record: EngineerApiRecord, fields: [string, string][]) =>
  fields.map(([key, label]) => displayRow(label, record[key]));

const visitRows = (visit: EngineerVisit, index: number) => (
  <C.Box key={`${String(visit.sbatno ?? index)}-${index}`} title={`Visit ${String(visit.sbatno ?? '')}`}>
    <View style={styles.data}>
      {displayRow('Engineer', visit.enname)}
      {displayRow('Time', visit.visit_times)}
      {displayRow('Arrived', visit.sbardt)}
      {displayRow('Notes', visit.sbnarr)}
    </View>
  </C.Box>
);

type Props = {
  call?: EngineerCallSummary | null;
  onBack: () => void;
};

export const EngineerCallDetails = ({ call, onBack }: Props) => {
  const insets = useSafeAreaInsets();
  const { profile } = useUserProfile();
  const [selectedTab, setSelectedTab] = useState<(typeof detailTabs)[number]['value']>('call');
  const [machine, setMachine] = useState<EngineerMachineDetailsResponse | null>(null);
  const [visits, setVisits] = useState<EngineerVisitListResponse | null>(null);
  const [history, setHistory] = useState<EngineerCallHistoryResponse | null>(null);
  const [faults, setFaults] = useState<EngineerFault[]>([]);
  const [visitId, setVisitId] = useState<string | null>(null);
  const [blockedByOtherCall, setBlockedByOtherCall] = useState(false);
  const [statusCheckFailed, setStatusCheckFailed] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [actionMessage, setActionMessage] = useState('');
  const [loadedCallId, setLoadedCallId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [partsRequired, setPartsRequired] = useState(false);
  const [partsFitted, setPartsFitted] = useState(false);
  const [filterFitted, setFilterFitted] = useState(false);
  const [technicalMonitoring, setTechnicalMonitoring] = useState(false);
  const [closeCall, setCloseCall] = useState(false);
  const [engineerNotes, setEngineerNotes] = useState('');
  const [filterCode, setFilterCode] = useState('');
  const [selectedFaultCode, setSelectedFaultCode] = useState('');
  const loading = Boolean(call && profile) && loadedCallId !== String(call?.call_id);

  useEffect(() => {
    if (!call || !profile) return;

    let active = true;

    const loadDetails = async () => {
      try {
        const identity = getEngineerRequestIdentity(profile);
        const results = await Promise.allSettled([
          A.Engineer.GetMachine(call.machine_id),
          A.Engineer.GetVisits(call.call_id),
          A.Engineer.GetCallHistory(call.machine_id),
          A.Engineer.GetFaults(),
          A.Engineer.ProcessCall({
            sub_action: 'check_status',
            call_id: call.call_id,
            eng_id: identity.id,
          }),
        ]);
        if (!active) return;
        setActionError('');

        const [machineResult, visitsResult, historyResult, faultsResult, statusResult] = results;
        const loadErrors: string[] = [];
        if (machineResult.status === 'fulfilled') setMachine(machineResult.value);
        else {
          console.error('Unable to load call machine details:', machineResult.reason);
          loadErrors.push('Machine details are unavailable.');
        }
        if (visitsResult.status === 'fulfilled') setVisits(visitsResult.value);
        else {
          console.error('Unable to load service call visits:', visitsResult.reason);
          loadErrors.push('Visit records are unavailable.');
        }
        if (historyResult.status === 'fulfilled') setHistory(historyResult.value);
        else {
          console.error('Unable to load machine call history:', historyResult.reason);
          loadErrors.push('Machine call history is unavailable.');
        }
        if (faultsResult.status === 'fulfilled') {
          setFaults(faultsResult.value.faults);
          setSelectedFaultCode((current) => current || String(faultsResult.value.faults[0]?.fccode ?? ''));
        } else {
          console.error('Unable to load service fault codes:', faultsResult.reason);
          loadErrors.push('Fault codes are unavailable.');
        }
        if (statusResult.status === 'fulfilled') {
          setStatusCheckFailed(false);
          const status = statusResult.value;
          if (status.response_code === 12 && String(status.open_call) === String(call.call_id)) {
            setVisitId(status.visit_id === undefined ? null : String(status.visit_id));
            setBlockedByOtherCall(false);
            setActionMessage('This call is currently assigned to you.');
          } else if (status.response_code === 12) {
            setVisitId(null);
            setBlockedByOtherCall(true);
            setActionMessage(`You already have call ${status.open_call} in progress.`);
          } else {
            setVisitId(null);
            setBlockedByOtherCall(false);
            setActionMessage('');
          }
        } else {
          setStatusCheckFailed(true);
          console.error('Unable to check engineer call status:', statusResult.reason);
          loadErrors.push('Your current call status could not be checked.');
        }
        setLoadError(loadErrors.join(' '));
      } catch (cause: unknown) {
        console.error('Unable to load engineer call details:', cause);
        if (active) {
          setLoadError(cause instanceof Error ? cause.message : 'Unable to load call details.');
        }
      } finally {
        if (active) setLoadedCallId(String(call.call_id));
      }
    };

    void loadDetails();
    return () => {
      active = false;
    };
  }, [call, profile]);

  const runCallAction = async () => {
    if (!call || !profile) {
      setActionError(
        !call ? 'Return to service calls and select a call.' : 'The signed-in profile is unavailable.',
      );
      return;
    }
    setSaving(true);
    setActionError('');
    setActionMessage('');
    try {
      const identity = getEngineerRequestIdentity(profile);

      if (!visitId) {
        if (statusCheckFailed) {
          throw new Error('Your current call status could not be checked. Return to the call list and try again.');
        }
        if (blockedByOtherCall) {
          throw new Error('Complete your current call before taking another call.');
        }
        const response = await A.Engineer.ProcessCall({
          sub_action: 'take_call',
          call_id: call.call_id,
          eng_id: identity.id,
        });
        if (response.response_code !== 10 || response.visit_id === undefined) {
          throw new Error(response.system_message || 'The service did not assign this call.');
        }
        setVisitId(String(response.visit_id));
        setActionMessage('Call assigned. Add your visit update below.');
        return;
      }

      if (closeCall) {
        if (!selectedFaultCode || (filterFitted && !/^[1-9][0-9]*$/.test(filterCode.trim()))) {
          throw new Error('Select a fault code and provide a filter code when a filter was fitted.');
        }
        const selectedFault = faults.find((fault) => String(fault.fccode) === selectedFaultCode);
        const response = await A.Engineer.ProcessCall({
          sub_action: 'close_call',
          call_id: call.call_id,
          eng_id: identity.id,
          visit_id: visitId,
          eng_notes: engineerNotes.trim(),
          parts_fitted: partsFitted,
          fault_code: selectedFaultCode,
          fault_desc: selectedFault?.fcdesc || selectedFault?.fddesc || '',
          filter_fitted: filterFitted,
          filter_code: filterCode.trim() || '0',
        });
        if (response.response_code !== 50) {
          throw new Error(response.system_message || 'The service did not confirm that the call was closed.');
        }
        setVisitId(null);
        setActionMessage('Call closed.');
        return;
      }

      if (filterFitted && !/^[1-9][0-9]*$/.test(filterCode.trim())) {
        throw new Error('Enter a valid filter code.');
      }
      const response = await A.Engineer.ProcessCall({
        sub_action: 'update_call',
        call_id: call.call_id,
        eng_id: identity.id,
        visit_id: visitId,
        eng_notes: engineerNotes.trim(),
        parts_req: partsRequired,
        parts_fitted: partsFitted,
        filter_fitted: filterFitted,
        tech_mon: technicalMonitoring,
        filter_code: filterCode.trim() || '0',
      });
      if (response.response_code !== 40) {
        throw new Error(response.system_message || 'The service did not save the visit update.');
      }
      setActionMessage('Visit update saved.');
    } catch (cause: unknown) {
      console.error('Unable to update engineer service call:', cause);
      setActionError(cause instanceof Error ? cause.message : 'Unable to update the service call.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.screen}>
      <C.Container
        contentContainerStyle={{
          gap: 16,
          paddingBottom: 32,
          paddingTop: insets.top + 16,
        }}
      >
        <C.Buttons.Ghost label="Back to service calls" onPress={onBack} />
        <C.Typography
          text={call ? `Call ${call.call_id}` : 'Call details'}
          variant="heading"
        />
        <C.Tabs
          items={detailTabs}
          value={selectedTab}
          onValueChange={setSelectedTab}
        />
        {loadError ? (
          <C.Box title="Some call data is unavailable">
            <C.Typography text={loadError} variant="caption" />
          </C.Box>
        ) : null}
        {actionError ? (
          <C.Box title="Call action failed">
            <C.Typography text={actionError} variant="caption" />
          </C.Box>
        ) : null}
        {actionMessage ? (
          <C.Box title="Call status">
            <C.Typography text={actionMessage} variant="caption" />
          </C.Box>
        ) : null}
        {loading ? <C.Loader /> : null}
        {!call ? (
          <C.Box title="Call not selected">
            <C.Typography text="Return to service calls and select a call." variant="caption" />
          </C.Box>
        ) : null}
        {call && !profile ? (
          <C.Box title="Profile unavailable">
            <C.Typography text="The signed-in profile is unavailable." variant="caption" />
          </C.Box>
        ) : null}
        {selectedTab === 'call' && call ? (
          <>
            <C.Box title="Call summary" description={call.site_name || 'Site information unavailable'}>
              <View style={styles.data}>
                {displayRow('Call reference', call.call_id)}
                {displayRow('Machine', call.machine_id)}
                {displayRow('Fault', call.fault_desc)}
                {displayRow('Engineer', call.engineer)}
                {displayRow('Priority', call.priority_text || call.priority)}
                {displayRow('Call details', cleanLabel(call.call_label))}
                {displayRow('Additional details', cleanLabel(call.call_label2))}
              </View>
            </C.Box>
            <C.Box title="Visit update" description="Record the work completed during this visit.">
              {!visitId ? (
                <C.Typography
                  text="Take this call to start a visit before submitting work details."
                  variant="caption"
                />
              ) : null}
              <C.Toggler label="Parts required" value={partsRequired} onValueChange={setPartsRequired} />
              <C.Toggler label="Parts fitted" value={partsFitted} onValueChange={setPartsFitted} />
              <C.Toggler label="Filter fitted" value={filterFitted} onValueChange={setFilterFitted} />
              <C.Toggler label="Technical monitoring" value={technicalMonitoring} onValueChange={setTechnicalMonitoring} />
              <C.Toggler label="Close call" value={closeCall} onValueChange={setCloseCall} />
              {filterFitted ? (
                <C.TextField
                  label="Filter fault/code"
                  value={filterCode}
                  onChangeText={setFilterCode}
                  keyboardType="number-pad"
                />
              ) : null}
              {closeCall ? (
                <>
                  <C.Selector
                    label="Fault code"
                    value={selectedFaultCode}
                    onValueChange={setSelectedFaultCode}
                    options={faults.map((fault) => ({
                      label: `${fault.fccode} - ${fault.fcdesc || fault.fddesc || 'Fault'}`,
                      value: String(fault.fccode),
                    }))}
                  />
                </>
              ) : null}
              <C.TextArea
                label="Engineer notes"
                value={engineerNotes}
                onChangeText={setEngineerNotes}
                maxLength={256}
                placeholder="Add notes for this visit"
              />
              <C.Buttons.Primary
                label={
                  saving
                    ? 'Saving...'
                    : !visitId
                      ? 'Take call'
                      : closeCall
                        ? 'Close call'
                        : 'Save visit update'
                }
                onPress={runCallAction}
                isDisabled={
                  saving ||
                  loading ||
                  blockedByOtherCall ||
                  (!visitId && statusCheckFailed) ||
                  (closeCall && faults.length === 0)
                }
              />
            </C.Box>
          </>
        ) : null}
        {selectedTab === 'machine' ? (
          <C.Box title={`Machine ${call?.machine_id ?? ''}`}>
            {machine?.info ? (
              <View style={styles.data}>
                {dataRows(machine.info, [
                  ['mamacn', 'Machine number'],
                  ['maculo', 'Location'],
                  ['mapost', 'Postcode'],
                ])}
              </View>
            ) : (
              <C.Typography text="Machine details are unavailable." variant="caption" />
            )}
          </C.Box>
        ) : null}
        {selectedTab === 'visits' ? (
          visits?.visits.length ? visits.visits.map(visitRows) : (
            <C.Box title="Visits">
              <C.Typography text="No visit records are available." variant="caption" />
            </C.Box>
          )
        ) : null}
        {selectedTab === 'history' ? (
          history?.calls.length ? history.calls.map((record, index) => (
            <C.Box key={`${String(record.sacall ?? index)}-${index}`} title={`Call ${String(record.sacall ?? '')}`}>
              <View style={styles.data}>
                {dataRows(record, [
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
        {selectedTab === 'stock' ? (
          machine?.stock.length ? machine.stock.map((record, index) => (
            <C.Box key={`${String(record.asdatef ?? index)}-${index}`} title={`Stock visit ${index + 1}`}>
              <View style={styles.data}>
                {dataRows(record, [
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
              <C.Typography text="No stock records are available." variant="caption" />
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
