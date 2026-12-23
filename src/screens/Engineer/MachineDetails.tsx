import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as C from '../../components';

const detailTabs = [
  { label: 'Machine', value: 'machine' },
  { label: 'Meters', value: 'meters' },
  { label: 'Stock', value: 'stock' },
  { label: 'Calls', value: 'calls' },
] as const;

type Props = {
  onBack: () => void;
};

export const EngineerMachineDetails = ({ onBack }: Props) => {
  const insets = useSafeAreaInsets();
  const [selectedTab, setSelectedTab] = useState<(typeof detailTabs)[number]['value']>('machine');
  const tabLabel = detailTabs.find(({ value }) => value === selectedTab)?.label ?? 'Machine';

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
        <C.Typography text="Machine details" variant="heading" />
        <C.Tabs
          items={detailTabs}
          value={selectedTab}
          onValueChange={setSelectedTab}
        />
        {selectedTab === 'machine' ? (
          <>
            <C.Box title="Machine">
              <C.Typography
                text="Machine identity, address, model, and operator details will appear here."
                variant="caption"
              />
            </C.Box>
            <C.Box title="Filter and coin unit">
              <C.Typography
                text="Filter status, bypass, type, coin unit, and card-reader details will appear here."
                variant="caption"
              />
            </C.Box>
          </>
        ) : (
          <C.Box title={tabLabel}>
            <C.Typography
              text={`${tabLabel} data will appear after a machine is selected and the engineer API is connected.`}
              variant="caption"
            />
          </C.Box>
        )}
        <C.Buttons.Secondary label="Create service call for this machine" isDisabled />
      </C.Container>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
});
