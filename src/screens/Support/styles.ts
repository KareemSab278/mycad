import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  stack: {
    gap: 16,
    paddingBottom: 24,
  },
  header: {
    gap: 6,
  },
  cardContent: {
    gap: 12,
  },
  modalContent: {
    gap: 12,
    paddingBottom: 8,
  },
  deliveryEditorScroll: {
    flexShrink: 1,
    minHeight: 0,
  },
  deliveryEditorContent: {
    gap: 12,
    paddingBottom: 8,
  },
  modalScroll: {
    flexShrink: 1,
    maxHeight: '100%',
  },
  deliveryScheduleScroll: {
    flexGrow: 0,
    maxHeight: 300,
  },
  deliveryScheduleContent: {
    gap: 8,
  },
  deliveryProductRow: {
    alignItems: 'center',
    borderTopWidth: 1,
    flexDirection: 'row',
    gap: 12,
    paddingTop: 10,
  },
  deliveryProductDetails: {
    flex: 1,
    gap: 2,
  },
  deliveryQuantityInput: {
    textAlign: 'center',
    width: 76,
  },
  request: {
    borderTopWidth: 1,
    gap: 6,
    paddingTop: 12,
  },
  scheduleItem: {
    borderTopWidth: 1,
    gap: 4,
    paddingTop: 12,
  },
});
