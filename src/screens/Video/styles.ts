import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  page: {
    flex: 1,
  },
  viewer: {
    flex: 1,
  },
  player: {
    flex: 1,
  },
  video: {
    flex: 1,
    width: '100%',
  },
  loading: {
    left: 0,
    position: 'absolute',
    right: 0,
    top: '50%',
  },
  controls: {
    padding: 10,
  },
  message: {
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    bottom: 0,
    justifyContent: 'center',
    left: 0,
    padding: 24,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  errorText: {
    color: '#FFFFFF',
    textAlign: 'center',
  },
});
