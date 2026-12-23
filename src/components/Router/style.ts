import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
  },
  navigation: {
    borderTopWidth: 1,
    flexDirection: 'row',
    flexWrap: 'nowrap',
    gap: 4,
    paddingHorizontal: 8,
    paddingTop: 8,
    marginBottom: -10,
  },
  navigationHeader: {
    alignItems: 'flex-start',
    paddingHorizontal: 12,
    paddingTop: 8,
  },
  navigationMenuButton: {
    flexGrow: 0,
    flexShrink: 0,
    minWidth: 60,
    width: 60,
  },
  navigationButton: {
    flexBasis: 0,
    flexGrow: 1,
    flexShrink: 1,
    maxHeight: 56,
    minWidth: 0,
    paddingHorizontal: 4,
  },
  content: {
    alignItems: 'stretch',
    flex: 1,
    justifyContent: 'center',
    minWidth: 0,
    paddingHorizontal: 5,
    paddingVertical: 0,
    width: '100%',
  },
  userButton: {
    bottom: 16,
    position: 'absolute',
    right: 16,
    zIndex: 1,
  },
});