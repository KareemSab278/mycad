import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as C from '../../components';

const detailTabs = [
  { label: 'Call', value: 'call' },
  { label: 'Machine', value: 'machine' },
  { label: 'Visits', value: 'visits' },
  { label: 'History', value: 'history' },
  { label: 'Stock', value: 'stock' },
] as const;

type Props = {
  onBack: () => void;
};

export const EngineerCallDetails = ({ onBack }: Props) => {
  const insets = useSafeAreaInsets();
  const [selectedTab, setSelectedTab] = useState<(typeof detailTabs)[number]['value']>('call');
  const [partsRequired, setPartsRequired] = useState(false);
  const [partsFitted, setPartsFitted] = useState(false);
  const [filterFitted, setFilterFitted] = useState(false);
  const [technicalMonitoring, setTechnicalMonitoring] = useState(false);
  const [closeCall, setCloseCall] = useState(false);
  const [engineerNotes, setEngineerNotes] = useState('');
  const tabLabel = detailTabs.find(({ value }) => value === selectedTab)?.label ?? 'Call';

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
        <C.Typography text="Call details" variant="heading" />
        <C.Tabs
          items={detailTabs}
          value={selectedTab}
          onValueChange={setSelectedTab}
        />
        {selectedTab === 'call' ? (
          <>
            <C.Box
              title="Call summary"
              description="Call, site, priority, engineer, and fault details."
            >
              <C.Typography
                text="Select a service call to load its information."
                variant="caption"
              />
            </C.Box>
            <C.Box
              title="Visit update"
              description="Record work completed during this visit."
            >
              <C.Toggler
                label="Parts required"
                value={partsRequired}
                onValueChange={setPartsRequired}
              />
              <C.Toggler
                label="Parts fitted"
                value={partsFitted}
                onValueChange={setPartsFitted}
              />
              <C.Toggler
                label="Filter fitted"
                value={filterFitted}
                onValueChange={setFilterFitted}
              />
              <C.Toggler
                label="Technical monitoring"
                value={technicalMonitoring}
                onValueChange={setTechnicalMonitoring}
              />
              <C.Toggler
                label="Close call"
                value={closeCall}
                onValueChange={setCloseCall}
              />
              <C.TextArea
                label="Engineer notes"
                value={engineerNotes}
                onChangeText={setEngineerNotes}
                placeholder="Add notes for this visit"
              />
              <C.Buttons.Secondary label="Save visit update" isDisabled />
              <C.Buttons.Primary label="Continue to fault selection" isDisabled />
            </C.Box>
          </>
        ) : (
          <C.Box title={tabLabel}>
            <C.Typography
              text={`${tabLabel} data will appear after a service call is selected and the engineer API is connected.`}
              variant="caption"
            />
          </C.Box>
        )}
        <C.Box title="Call actions">
          <C.Buttons.Primary label="Take call" isDisabled />
          <C.Buttons.Secondary label="Close / update visit" isDisabled />
          <C.Buttons.Secondary label="Reassign engineer" isDisabled />
          <C.Buttons.Secondary label="Edit coin unit ID" isDisabled />
        </C.Box>
      </C.Container>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
});
