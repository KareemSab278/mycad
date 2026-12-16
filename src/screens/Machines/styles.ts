import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  page: {
    gap: 16,
    paddingBottom: 24,
  },
  header: {
    gap: 8,
  },
  machineGridContainer: {
    gap: 12,
  },
  machineSearchRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  machineSearchField: {
    flex: 1,
  },
  machineScanButton: {
    alignItems: 'center',
    borderRadius: 8,
    height: 44,
    justifyContent: 'center',
    width: 44,
    marginRight: 8,
  },
  machineScannerPreview: {
    height: 320,
    width: '100%',
  },
  machineScannerPermission: {
    alignItems: 'center',
    gap: 12,
    justifyContent: 'center',
    minHeight: 180,
  },
  machineGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  machineTile: {
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
    width: '31%',
  },
  machineImage: {
    height: 100,
    width: '100%',
  },
  machineImageContainer: {
    height: 100,
    position: 'relative',
    width: '100%',
  },
  deliveryIndicator: {
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1,
    padding: 5,
    position: 'absolute',
    right: 6,
    top: 6,
  },
  machineDetailsImage: {
    height: 100,
    width: 'auto',
  },
  machineDetailsImageCard: {
    height: 160,
    width: 160,
  },
  machineTileContent: {
    gap: 4,
    padding: 8,
  },
  cardContent: {
    gap: 12,
  },
  machineDetailsCardContent: {
    gap: 8,
  },
  machineHeading: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  serviceStatusBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#FDE7B2',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  machineActions: {
    flexDirection: 'row',
    gap: 8,
  },
  machineAction: {
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    flexBasis: 0,
    flexGrow: 1,
    gap: 6,
    justifyContent: 'center',
    minHeight: 88,
    minWidth: 0,
    paddingHorizontal: 4,
    paddingVertical: 8,
  },
  machineActionIcon: {
    alignItems: 'center',
    borderRadius: 10,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  deliverySchedule: {
    gap: 8,
  },
  deliveryScheduleItem: {
    borderTopWidth: 1,
    gap: 4,
    paddingTop: 8,
  },
  headingText: {
    flex: 1,
    gap: 4,
    paddingHorizontal: 20,
  },
  details: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  detail: {
    flexGrow: 1,
    minWidth: '40%',
  },
  actionStack: {
    gap: 8,
  },
  sectionHeading: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  requestRow: {
    borderTopWidth: 1,
    gap: 8,
    paddingTop: 12,
  },
  serviceHistoryScroll: {
    flexGrow: 0,
    maxHeight: '95%',
  },
  maintenanceHistoryScroll: {
    flexGrow: 0,
    maxHeight: 280,
  },
  serviceHistoryContent: {
    gap: 8,
  },
  modalContent: {
    gap: 12,
  },
  dateField: {
    gap: 6,
  },
  datePickerButton: {
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 48,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  summaryInput: {
    minHeight: 100,
  },
});
