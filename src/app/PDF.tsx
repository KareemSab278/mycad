import { useLocalSearchParams } from 'expo-router';
import { PDF } from '../screens/PDF';

export default function PdfRoute() {
  const { url } = useLocalSearchParams<{ url?: string | string[] }>();
  const file = Array.isArray(url) ? url[0] : url;

  if (!file) return <PDF file="" />;
  return <PDF file={file} />;
}
