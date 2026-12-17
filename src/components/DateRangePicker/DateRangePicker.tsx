import { CalendarDays } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import type { DateRange } from '../../types';
import { useTheme } from '../../hooks/use-theme';
import { Calendar } from '../Calendar/Calendar';
import { Modal } from '../Modal/Modal';
import { Typography } from '../Typography/Typography';

type DateRangeButtonProps = {
  onPress: () => void;
};

export const DateRangeButton = ({ onPress }: DateRangeButtonProps) => {
  const theme = useTheme();

  return (
    <Pressable
      accessibilityLabel="Choose date range"
      accessibilityRole="button"
      onPress={onPress}
      style={{ alignItems: 'center', height: 40, justifyContent: 'center', width: 40 }}
    >
      <CalendarDays color={theme.button} size={21} />
    </Pressable>
  );
};

type DateRangeModalProps = {
  visible: boolean;
  onClose: () => void;
  range: DateRange | null;
  onApply: (range: DateRange | null) => void;
};

const dateToIso = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const parseIsoDate = (date: string) => {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(year, month - 1, day);
};

const formatDate = (date: Date) =>
  date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

export const DateRangeModal = ({
  visible,
  onClose,
  range,
  onApply,
}: DateRangeModalProps) => {
  return (
    <Modal visible={visible} onClose={onClose}>
      {visible ? (
        <DateRangeModalContent
          onApply={onApply}
          onClose={onClose}
          range={range}
        />
      ) : null}
    </Modal>
  );
};

const DateRangeModalContent = ({
  range,
  onApply,
  onClose,
}: Omit<DateRangeModalProps, 'visible'>) => {
  const theme = useTheme();
  const [fromDate, setFromDate] = useState<Date | null>(
    () => range ? parseIsoDate(range.from) : null,
  );
  const [toDate, setToDate] = useState<Date | null>(
    () => range ? parseIsoDate(range.to) : null,
  );
  const [step, setStep] = useState<'from' | 'to'>(() => range ? 'to' : 'from');

  const applyRange = () => {
    if (!fromDate || !toDate || fromDate > toDate) return;
    onApply({ from: dateToIso(fromDate), to: dateToIso(toDate) });
    onClose();
  };

  const clearRange = () => {
    onApply(null);
    onClose();
  };

  const selectedDate = step === 'from' ? fromDate : toDate;
  const canApply = Boolean(fromDate && toDate && fromDate <= toDate);

  return (
    <ScrollView
      contentContainerStyle={{ gap: 12, paddingBottom: 8 }}
      showsVerticalScrollIndicator
      style={{ flexShrink: 1 }}
    >
      <Typography text="Select date range" variant="title" />
      <Typography text="Choose inclusive start and end dates." variant="caption" />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {(['from', 'to'] as const).map((dateStep) => {
          const isActive = step === dateStep;
          const label = dateStep === 'from' ? 'Start' : 'End';
          const date = dateStep === 'from' ? fromDate : toDate;
          const isDisabled = dateStep === 'to' && !fromDate;
          return (
            <Pressable
              key={dateStep}
              accessibilityRole="button"
              accessibilityState={{ disabled: isDisabled, selected: isActive }}
              disabled={isDisabled}
              onPress={() => setStep(dateStep)}
              style={{
                backgroundColor: isActive ? theme.backgroundSelected : 'transparent',
                borderColor: theme.border,
                borderRadius: 8,
                borderWidth: 1,
                flex: 1,
                padding: 8,
              }}
            >
              <Typography
                text={`${label}: ${date ? formatDate(date) : 'Select date'}`}
                variant="caption"
              />
            </Pressable>
          );
        })}
      </View>
      <Calendar
        key={step}
        label={step === 'from' ? 'Select start date' : 'Select end date'}
        value={selectedDate ?? undefined}
        minDate={step === 'to' ? fromDate ?? undefined : undefined}
        onChange={(date) => {
          if (step === 'from') {
            setFromDate(date);
            if (toDate && date > toDate) setToDate(null);
            setStep('to');
          } else {
            setToDate(date);
          }
        }}
      />
      <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'space-between' }}>
        <Pressable
          accessibilityRole="button"
          onPress={clearRange}
          style={{ justifyContent: 'center', paddingHorizontal: 8 }}
        >
          <Typography text="Use default" variant="caption" />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: !canApply }}
          disabled={!canApply}
          onPress={applyRange}
          style={{
            alignItems: 'center',
            backgroundColor: canApply ? theme.button : theme.textSecondary,
            borderRadius: 8,
            justifyContent: 'center',
            minHeight: 44,
            paddingHorizontal: 16,
          }}
        >
          <Typography text="Apply" style={{ color: theme.buttonText, fontWeight: '600' }} />
        </Pressable>
      </View>
    </ScrollView>
  );
};
