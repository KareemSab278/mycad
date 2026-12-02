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
  productSourceButtons: {
    gap: 8,
  },
  productChoiceRow: {
    alignItems: 'center',
    borderTopWidth: 1,
    flexDirection: 'row',
    gap: 8,
    paddingTop: 8,
  },
  productPickerModal: {
    maxHeight: '95%',
    minHeight: 0,
  },
  productPickerContent: {
    flexShrink: 1,
    gap: 12,
    minHeight: 0,
    maxHeight: '100%',
  },
  productPickerList: {
    flexGrow: 0,
    flexShrink: 1,
    maxHeight: '65%',
    minHeight: 0,
  },
  productPickerListContent: {
    gap: 8,
    paddingBottom: 8,
  },
  addProductButton: {
    alignItems: 'center',
    alignSelf: 'center',
    flexGrow: 0,
    flexShrink: 0,
    height: 44,
    justifyContent: 'center',
    maxWidth: 44,
    minWidth: 44,
    paddingHorizontal: 0,
    width: 44,
  },
  deleteProductButton: {
    alignItems: 'center',
    alignSelf: 'center',
    flexGrow: 0,
    flexShrink: 0,
    height: 44,
    justifyContent: 'center',
    maxWidth: 44,
    minWidth: 44,
    paddingHorizontal: 0,
    width: 44,
  },
  deliveryPage: {
    flex: 1,
  },
  deliveryPageKeyboard: {
    flex: 1,
  },
  deliveryPageContent: {
    flex: 1,
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  deliveryPageHeading: {
    gap: 10,
  },
  deliveryPageOrderInfo: {
    gap: 4,
  },
  deliveryPageMessage: {
    gap: 12,
  },
  deliveryPageEditorScroll: {
    flex: 1,
    minHeight: 0,
  },
  deliveryPageEditorContent: {
    gap: 8,
    paddingBottom: 24,
  },
  deliveryPageSelectedProduct: {
    borderTopWidth: 1,
    gap: 8,
    paddingTop: 10,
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
    flexDirection: 'row',
    gap: 12,
  },
  deliveryProductItem: {
    borderTopWidth: 1,
    gap: 8,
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
