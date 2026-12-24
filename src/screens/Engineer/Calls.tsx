import { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as A from '../../api';
import { getEngineerRequestIdentity } from '../../api/engineer';
import * as C from '../../components';
import { useUserProfile } from '../../hooks/user-profile-context';
import type { EngineerCallListType, EngineerCallSummary } from '../../types';

const callQueues: { label: string; value: EngineerCallListType }[] = [
  { label: 'My calls', value: 1 },
  { label: 'Awaiting parts', value: 2 },
  { label: 'All my calls', value: 3 },
  { label: 'QR inbox', value: 4 },
  { label: 'Call inbox', value: 5 },
  { label: 'All outstanding', value: 99 },
];

type Props = {
  onOpenCallDetails?: (call: EngineerCallSummary) => void;
  initialMachineNumber?: string | null;
  initialQueue?: EngineerCallListType;
};

export const EngineerCalls = ({
  onOpenCallDetails,
  initialMachineNumber,
  initialQueue = 1,
}: Props) => {
  const insets = useSafeAreaInsets();
  const { profile } = useUserProfile();
  const [selectedQueue, setSelectedQueue] = useState(String(initialQueue));
  const [calls, setCalls] = useState<EngineerCallSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [createCallVisible, setCreateCallVisible] = useState(Boolean(initialMachineNumber));
  const [savingCall, setSavingCall] = useState(false);
  const [callType, setCallType] = useState<'P' | 'R'>('P');
  const [machineNumber, setMachineNumber] = useState(initialMachineNumber ?? '');
  const [notes, setNotes] = useState('');
  const [placedBy, setPlacedBy] = useState<'S' | 'C'>('S');
  const [priority, setPriority] = useState<'1' | '2'>('2');
  const [reportedBy, setReportedBy] = useState('');
  const [shortIssue, setShortIssue] = useState('');

  const selectedQueueValue = callQueues.find(
    ({ value }) => String(value) === selectedQueue,
  )?.value ?? 1;

  const loadCalls = useCallback(async () => {
    if (!profile) return;

    try {
      const identity = getEngineerRequestIdentity(profile);
      const response = await A.Engineer.ListAboutCalls({
        listType: selectedQueueValue,
        engineerId: identity.id,
      });
      setCalls(response.calls);
      setError('');
    } catch (cause: unknown) {
      console.error('Unable to load engineer service calls:', cause);
      setError(cause instanceof Error ? cause.message : 'Unable to load service calls.');
    } finally {
      setLoading(false);
    }
  }, [profile, selectedQueueValue]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      void loadCalls();
    });
    return () => cancelAnimationFrame(frame);
  }, [loadCalls]);

  const createCall = async () => {
    if (!profile) {
      setError('The signed-in profile is unavailable.');
      return;
    }
    if (!/^[1-9][0-9]{0,8}$/.test(machineNumber.trim())) {
      setError('Enter a valid machine number.');
      return;
    }
    if (callType === 'R' && (!reportedBy.trim() || !shortIssue.trim())) {
      setError('Enter who reported the fault and a short fault description.');
      return;
    }

    setSavingCall(true);
    setError('');
    try {
      const identity = getEngineerRequestIdentity(profile);
      const response = await A.Engineer.CreateCall({
        machine: machineNumber.trim(),
        eng_no: identity.id,
        notes: notes.trim(),
        saprev: callType,
      });

      if (response.status !== 1 || response.error_message || !response.new_call_id) {
        throw new Error(
          response.error_message ||
          response.system_message ||
          'The service did not confirm that the call was created.',
        );
      }

      setCreateCallVisible(false);
      await loadCalls();

      if (callType === 'R') {
        const metadata = await A.Engineer.UpdateCallMetadata(response.new_call_id, {
          placed_type: placedBy,
          priority,
          placed_name: reportedBy.trim(),
          short_issue: shortIssue.trim(),
        });
        if (metadata.status !== 4 || metadata.error_message) {
          throw new Error(
            `Call ${response.new_call_id} was created, but its fault details were not saved: ${metadata.error_message}`,
          );
        }
      }

      setMachineNumber('');
      setNotes('');
      setReportedBy('');
      setShortIssue('');
    } catch (cause: unknown) {
      console.error('Unable to create engineer service call:', cause);
      setError(cause instanceof Error ? cause.message : 'Unable to create the service call.');
    } finally {
      setSavingCall(false);
    }
  };

  return (
    <View style={styles.screen}>
      <C.Container
        contentContainerStyle={{
          gap: 16,
          paddingBottom: 80,
          paddingTop: insets.top + 70
        }}
      >
        <C.Typography text="Service calls" variant="heading" />
        <C.Tabs
          items={callQueues.map(({ label, value }) => ({
            label,
            value: String(value),
          }))}
          value={selectedQueue}
          onValueChange={(value) => {
            setLoading(true);
            setSelectedQueue(value);
          }}
        />
        {!profile || error ? (
          <C.Box title="Service calls unavailable">
            <C.Typography
              text={profile ? error : 'The signed-in profile is unavailable.'}
              variant="caption"
            />
            {profile ? (
              <C.Buttons.Secondary
                label="Retry"
                onPress={() => {
                  setLoading(true);
                  void loadCalls();
                }}
              />
            ) : null}
          </C.Box>
        ) : null}
        {profile && loading ? <C.Loader /> : null}
        <C.Buttons.Primary
          label="Create service call"
          onPress={() => setCreateCallVisible(true)}
        />
        {profile && !loading && !error && calls.length === 0 ? (
          <C.Box title="No calls" description="There are no calls in this queue.">
            <C.Typography text="Try another service-call queue." variant="caption" />
          </C.Box>
        ) : null}
        {profile && !loading && !error ? calls.map((call) => (
          <C.Box
            key={String(call.call_id)}
            title={`Call ${call.call_id}`}
            description={call.site_name || 'Site information unavailable'}
          >
            <View style={styles.callDetails}>
              <C.Typography text={`Machine: ${call.machine_id}`} variant="caption" />
              {call.fault_desc ? (
                <C.Typography text={`Fault: ${call.fault_desc}`} variant="caption" />
              ) : null}
              {call.engineer ? (
                <C.Typography text={`Engineer: ${call.engineer}`} variant="caption" />
              ) : null}
            </View>
            <C.Buttons.Secondary
              label="Open call"
              onPress={() => onOpenCallDetails?.(call)}
            />
          </C.Box>
        )) : null}

      </C.Container>

      <C.Modal
        visible={createCallVisible}
        onClose={() => setCreateCallVisible(false)}
        contentStyle={styles.modal}
      >
        <ScrollView
          contentContainerStyle={styles.modalContent}
          keyboardShouldPersistTaps="handled"
        >
          <C.Typography text="Create service call" variant="title" />
          <C.TextField
            label="Machine number"
            value={machineNumber}
            onChangeText={setMachineNumber}
            placeholder="Enter a machine number"
            keyboardType="number-pad"
          />
          <C.Selector
            label="Call type"
            value={callType}
            onValueChange={(value) => {
              if (value === 'P' || value === 'R') setCallType(value);
            }}
            options={[
              { label: 'Filter change', value: 'P' },
              { label: 'Repair call', value: 'R' },
            ]}
          />
          <C.TextArea
            label="Call notes"
            value={notes}
            onChangeText={setNotes}
            maxLength={250}
            placeholder="Add notes for the engineer"
          />
          {callType === 'R' ? (
            <>
              <C.Selector
                label="Placed by"
                value={placedBy}
                onValueChange={(value) => {
                  if (value === 'S' || value === 'C') setPlacedBy(value);
                }}
                options={[
                  { label: 'Staff', value: 'S' },
                  { label: 'Customer', value: 'C' },
                ]}
              />
              <C.Selector
                label="Priority"
                value={priority}
                onValueChange={(value) => {
                  if (value === '1' || value === '2') setPriority(value);
                }}
                options={[
                  { label: 'High', value: '1' },
                  { label: 'Normal', value: '2' },
                ]}
              />
              <C.TextField
                label="Reported by"
                value={reportedBy}
                onChangeText={setReportedBy}
                maxLength={20}
                placeholder="Name"
              />
              <C.TextField
                label="Short description of fault"
                value={shortIssue}
                onChangeText={setShortIssue}
                maxLength={30}
                placeholder="Describe the fault"
              />
            </>
          ) : null}
          <C.Buttons.Primary
            label={savingCall ? 'Creating...' : 'Create service call'}
            onPress={createCall}
            isDisabled={savingCall || machineNumber.trim().length === 0}
          />
          <C.Buttons.Secondary
            label="Cancel"
            onPress={() => setCreateCallVisible(false)}
          />
        </ScrollView>
      </C.Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1
  },
  callDetails: {
    gap: 4,
  },
  modal: {
    maxHeight: '90%',
  },
  modalContent: {
    gap: 14,
    paddingBottom: 4,
  },
});
