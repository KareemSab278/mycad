import { Loader } from '@/components';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../hooks/use-theme';
import PdfViewer from './PdfViewer';
import { styles } from './styles';

type PdfLocation = { uri: string; url?: string } | { url: string; uri?: string };

export type PdfFile = string | Blob | ArrayBuffer | PdfLocation;

type PDFProps = {
  file: PdfFile;
};

const readAsDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Unable to read the PDF file.'));
    };
    reader.onerror = () => reject(reader.error ?? new Error('Unable to read the PDF file.'));
    reader.readAsDataURL(blob);
  });

const resolvePdfUri = async (file: PdfFile) => {
  if (typeof file === 'string') {
    if (file) return file;
    throw new Error('The PDF URL is empty.');
  }
  if (file instanceof Blob) return readAsDataUrl(file);
  if (file instanceof ArrayBuffer) {
    return readAsDataUrl(new Blob([file], { type: 'application/pdf' }));
  }

  const uri = file.uri ?? file.url;
  if (uri) return uri;
  throw new Error('The PDF file does not have a URL.');
};

export const PDF = ({ file }: PDFProps) => {
  const theme = useTheme();
  const [resolvedPdf, setResolvedPdf] = useState<{
    file: PdfFile;
    uri: string;
    error: string;
  } | null>(null);
  const pdf = resolvedPdf?.file === file ? resolvedPdf : null;

  useEffect(() => {
    let active = true;

    void resolvePdfUri(file)
      .then((uri) => {
        if (active) setResolvedPdf({ file, uri, error: '' });
      })
      .catch((error: unknown) => {
        console.error('Unable to prepare PDF:', error);
        if (active) {
          setResolvedPdf({
            file,
            uri: '',
            error: 'Unable to open this PDF. Please try again.',
          });
        }
      });

    return () => {
      active = false;
    };
  }, [file]);

  const onPdfError = (error: Error) => {
    console.error('Unable to display PDF:', error);
    setResolvedPdf({
      file,
      uri: '',
      error: 'Unable to display this PDF. Please try again.',
    });
  };

  return (
    <SafeAreaView style={[styles.page, { backgroundColor: theme.background }]} edges={['top', 'bottom']}>
      <View style={styles.viewer}>
        {!pdf ? (
          <Loader />
        ) : pdf.error ? (
          <View accessibilityRole="alert" style={styles.message}>
            <Text style={[styles.errorText, { color: theme.buttonDanger }]}>{pdf.error}</Text>
          </View>
        ) : (
          <PdfViewer
            uri={pdf.uri}
            indicatorColor={theme.button}
            onError={onPdfError}
          />
        )}
      </View>
    </SafeAreaView>
  );
};

export default PDF;


/*
use like: 

  <C.Buttons.Secondary
    label="Test PDF"
    onPress={() => router.push({ pathname: '/PDF', params: {
        url: 'https://google.github.io/comprehensive-rust/comprehensive-rust.pdf'
      }
    })}
  />
*/