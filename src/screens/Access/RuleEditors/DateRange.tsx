import { Pressable, View } from 'react-native';
import * as C from '../../../components';
import { useTheme } from '../../../hooks/use-theme';
import type { DateRangeProps } from '../../../types';
import { Helper as H } from '../helpers';
import { styles } from './styles';

export const DateRange = ({
  fromDate, untilDate, untilFurtherNotice, onDatePicker, onUntilFurtherNoticeChange, wide,
}: DateRangeProps) => {
  const theme = useTheme();
  const dateField = (label: string, value: Date, picker: 'from' | 'until') => (
    <View style={styles.field}>
      <C.Typography text={label} variant="caption" />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${H.formatDate(value)}`}
        onPress={() => onDatePicker(picker)}
        style={[styles.dateButton, { borderColor: theme.border, backgroundColor: theme.backgroundElement }]}
      >
        <C.Typography text={H.formatDate(value)} style={styles.description} />
      </Pressable>
    </View>
  );

  return (
    <>
      <View style={[styles.fieldRow, wide && styles.fieldRowWide]}>
        {dateField('On/From Date', fromDate, 'from')}
        {!untilFurtherNotice && dateField('Until', untilDate, 'until')}
      </View>
      <C.CheckBox label="Until further notice" checked={untilFurtherNotice} onValueChange={onUntilFurtherNoticeChange} />
    </>
  );
};
