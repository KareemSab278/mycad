import { Pressable, View } from 'react-native';
import { useTheme } from '../../hooks/use-theme';
import { Typography } from '../Typography/Typography';

const weekdays = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;
const hours = Array.from({ length: 24 }, (_, hour) => hour);

type Weekday = typeof weekdays[number];

export type WeekdayMapDatum = {
  day: Weekday;
  hour: number;
  value: number;
  accessibilityLabel: string;
};

type Props = {
  data: WeekdayMapDatum[];
  selectedKey: string;
  onSelect: (key: string) => void;
};

const getCellKey = (day: Weekday, hour: number) => `${day}:${hour}`;

const formatHour = (hour: number) => `${String(hour).padStart(2, '0')}:00`;

const getIntensityColor = (value: number, maximum: number, zeroColor: string) => {
  if (value <= 0 || maximum <= 0) return zeroColor;

  const intensity = value / maximum;
  if (intensity < 0.25) return '#DBEAFE';
  if (intensity < 0.5) return '#93C5FD';
  if (intensity < 0.75) return '#3B82F6';
  return '#1D4ED8';
};

export const WeekdayMap = ({ data, selectedKey, onSelect }: Props) => {
  const theme = useTheme();
  const dataByTime = new Map(
    data.map((datum) => [getCellKey(datum.day, datum.hour), datum]),
  );
  const maximum = Math.max(...data.map(({ value }) => value));

  return (
    <View>
      <View style={{ flexDirection: 'row', marginBottom: 6 }}>
        <View style={{ width: 42 }} />
        {weekdays.map((day) => (
          <View key={day} style={{ alignItems: 'center', flex: 1 }}>
            <Typography text={day.slice(0, 3)} variant="caption" />
          </View>
        ))}
      </View>
      {hours.map((hour) => (
        <View
          key={hour}
          style={{ alignItems: 'center', flexDirection: 'row', marginBottom: 3 }}
        >
          <View style={{ width: 42 }}>
            <Typography text={formatHour(hour)} variant="caption" />
          </View>
          {weekdays.map((day) => {
            const cellKey = getCellKey(day, hour);
            const datum = dataByTime.get(cellKey);
            const value = datum?.value ?? 0;

            return (
              <Pressable
                key={day}
                accessibilityRole="button"
                accessibilityLabel={datum?.accessibilityLabel ?? `${day} at ${formatHour(hour)}: no data`}
                onPress={() => onSelect(cellKey)}
                style={{
                  backgroundColor: getIntensityColor(
                    value,
                    maximum,
                    theme.backgroundSelected,
                  ),
                  borderColor: datum && selectedKey === cellKey
                    ? theme.button
                    : 'transparent',
                  borderRadius: 4,
                  borderWidth: 2,
                  flex: 1,
                  height: 18,
                  marginHorizontal: 2,
                }}
              />
            );
          })}
        </View>
      ))}
      <View
        style={{
          alignItems: 'center',
          flexDirection: 'row',
          gap: 6,
          justifyContent: 'flex-end',
          marginTop: 8,
        }}
      >
        <Typography text="Fewer units" variant="caption" />
        {[0.1, 0.3, 0.6, 1].map((intensity) => (
          <View
            key={intensity}
            style={{
              backgroundColor: getIntensityColor(
                intensity,
                1,
                theme.backgroundSelected,
              ),
              borderRadius: 3,
              height: 12,
              width: 16,
            }}
          />
        ))}
        <Typography text="More" variant="caption" />
      </View>
    </View>
  );
};
