import { View } from 'react-native';
import * as C from '../../../components';
import { styles } from '../styles';

const HelpCard = ({ onAskForHelp }: { onAskForHelp: () => void }) => (
  <C.Card>
    <View style={styles.cardContent}>
      <C.Typography text="Need help?" variant="title" />
      <C.Typography text="Let us know, and we'll assist you promptly." variant="body" />
      <C.Buttons.Danger label="Ask for help" onPress={onAskForHelp} />
    </View>
  </C.Card>
);

export { HelpCard };
