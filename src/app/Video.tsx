import { useLocalSearchParams } from 'expo-router';
import { Video } from '../screens/Video';

export default function VideoRoute() {
  const { url } = useLocalSearchParams<{ url?: string | string[] }>();
  const source = Array.isArray(url) ? url[0] : url;

  return <Video source={source ?? ''} />;
}
