import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as C from '../../components';
import type { EngineerCallListType } from '../../types';

const callQueues: { label: string; value: EngineerCallListType }[] = [
  { label: 'My calls', value: 1 },
  { label: 'Awaiting parts', value: 2 },
  { label: 'All my calls', value: 3 },
  { label: 'QR inbox', value: 4 },
];

type Props = {
  onOpenCallDetails?: () => void;
};

export const EngineerCalls = ({ onOpenCallDetails }: Props) => {
  const insets = useSafeAreaInsets();
  const [selectedQueue, setSelectedQueue] = useState('1');
  const [createCallVisible, setCreateCallVisible] = useState(false);
  const [callType, setCallType] = useState('P');
  const [machineNumber, setMachineNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [filterCode, setFilterCode] = useState('');
  const [placedBy, setPlacedBy] = useState('S');
  const [priority, setPriority] = useState('2');
  const [reportedBy, setReportedBy] = useState('');
  const [shortIssue, setShortIssue] = useState('');

  return (
    <View style={styles.screen}>
      <C.Container
        contentContainerStyle={{
          gap: 16,
          paddingBottom: 80,
          paddingTop: insets.top + 16,
        }}
      >
        <C.Typography text="Service calls" variant="heading" />
        <C.Tabs
          items={callQueues.map(({ label, value }) => ({
            label,
            value: String(value),
          }))}
          value={selectedQueue}
          onValueChange={setSelectedQueue}
        />
        <C.Box
          title={callQueues.find(({ value }) => String(value) === selectedQueue)?.label}
          description="Call results will load here when the engineer API is available."
        >
          <C.Typography
            text="No calls are available yet."
            variant="caption"
          />
          <C.Buttons.Secondary
            label="Preview call details"
            onPress={onOpenCallDetails}
          />
        </C.Box>
        <C.Buttons.Primary
          label="Create service call"
          onPress={() => setCreateCallVisible(true)}
        />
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
          <C.Typography
            text="The form is ready for the service/createCall API. Submitting is disabled until that endpoint is implemented."
            variant="caption"
          />
          <C.TextField
            label="Machine number"
            value={machineNumber}
            onChangeText={setMachineNumber}
            placeholder="Search or enter a machine number"
          />
          <C.Selector
            label="Call type"
            value={callType}
            onValueChange={setCallType}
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
          <C.TextField
            label="Filter code"
            value={filterCode}
            onChangeText={setFilterCode}
            placeholder="Enter filter code"
          />
          {callType === 'R' ? (
            <>
              <C.Selector
                label="Placed by"
                value={placedBy}
                onValueChange={setPlacedBy}
                options={[
                  { label: 'Staff', value: 'S' },
                  { label: 'Customer', value: 'C' },
                ]}
              />
              <C.Selector
                label="Priority"
                value={priority}
                onValueChange={setPriority}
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
          <C.Buttons.Primary label="Create service call" isDisabled />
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
    flex: 1,
  },
  modal: {
    maxHeight: '90%',
  },
  modalContent: {
    gap: 14,
    paddingBottom: 4,
  },
});
