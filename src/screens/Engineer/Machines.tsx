import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as C from '../../components';

type Props = {
  onOpenMachineDetails?: () => void;
};

export const EngineerMachines = ({ onOpenMachineDetails }: Props) => {
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState('');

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
          <C.Typography
            text="Machine results will appear when the engineer API is connected."
            variant="caption"
          />
          <C.Buttons.Secondary
            label="Preview machine details"
            onPress={onOpenMachineDetails}
          />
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
