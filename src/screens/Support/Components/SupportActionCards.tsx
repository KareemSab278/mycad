import { View } from 'react-native';
import * as C from '../../../components';
import { styles } from '../styles';

type Props = {
  onShowInvoices: () => void;
  onAskForHelp: () => void;
};


const HelpCard = ({ onAskForHelp }: { onAskForHelp: () => void }) => (
  <C.Card>
    <View style={styles.cardContent}>
      <C.Typography text="Need help?" variant="title" />
      <C.Typography text="Let us know, and we'll assist you promptly." variant="body" />
      <C.Buttons.Danger label="Ask for help" onPress={onAskForHelp} />
    </View>
  </C.Card>
);

const InvoicesCard = ({ onShowInvoices }: { onShowInvoices: () => void }) => (
  <C.Card>
    <View style={styles.cardContent}>
      <C.Typography text="Invoices" variant="title" />
      <C.Typography text="Review your recent invoice history and open an invoice." variant="body" />
      <C.Buttons.Primary label="Show invoices" onPress={onShowInvoices} />
    </View>
  </C.Card>
); 

export { HelpCard, InvoicesCard };
