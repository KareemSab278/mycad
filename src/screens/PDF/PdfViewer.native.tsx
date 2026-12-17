import Pdf from 'react-native-pdf';
import { ActivityIndicator } from 'react-native';
import { styles } from './styles';

type PdfViewerProps = {
  uri: string;
  indicatorColor: string;
  onError: (error: Error) => void;
};

const PdfViewer = ({ uri, indicatorColor, onError }: PdfViewerProps) => (
  <Pdf
    source={{ uri, cache: true }}
    style={styles.pdf}
    trustAllCerts={false}
    renderActivityIndicator={() => (
      <ActivityIndicator size="large" color={indicatorColor} />
    )}
    onError={onError}
  />
);

export default PdfViewer;
