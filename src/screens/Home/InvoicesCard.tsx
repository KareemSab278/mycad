import { View } from 'react-native';
import * as C from '../../components';

type Props = {
  onShowInvoices: () => void;
};

export const InvoicesCard = ({ onShowInvoices }: Props) => (
  <C.Card>
    <View style={{ gap: 12 }}>
      <C.Buttons.Primary label="Show invoices" onPress={onShowInvoices} />
    </View>
  </C.Card>
);
