import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Machine } from '../../../api';
import * as C from '../../../components';
import { useTheme } from '../../../hooks/use-theme';
import type { MachinePeakHour, MachinePeakHourApiRow } from '../../../types';

const days: MachinePeakHour['day_name'][] = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

type Result = {
  key: string;
  peakHours: MachinePeakHour[];
  error?: string;
};

const normalizePeakHour = (row: MachinePeakHourApiRow): MachinePeakHour => {
  const dayName = row.day_name ?? row.DAY_NAME;
  const day = days.find((candidate) => candidate === dayName);
  const hour = Number(row.hour_no ?? row.HOUR_NO);
  const totalUnits = Number(row.total_units ?? row.TOTAL_UNITS);
  const totalRevenue = Number(row.total_revenue ?? row.TOTAL_REVENUE);
  const averageUnits = Number(row.avg_units ?? row.AVG_UNITS);
  const averageRevenue = Number(row.avg_revenue ?? row.AVG_REVENUE);

  if (
    !day ||
    !Number.isInteger(hour) ||
    hour < 0 ||
    hour > 23 ||
    ![totalUnits, totalRevenue, averageUnits, averageRevenue].every(Number.isFinite)
  ) {
    throw new Error('The API returned invalid machine peak-hour data.');
  }

  return {
    day_name: day,
    hour_no: hour,
    total_units: totalUnits,
    total_revenue: totalRevenue,
    avg_units: averageUnits,
    avg_revenue: averageRevenue,
  };
};

const getIntensityColor = (value: number, maximum: number, zeroColor: string) => {
  if (value <= 0 || maximum <= 0) return zeroColor;
  const intensity = value / maximum;
  if (intensity < 0.25) return '#DBEAFE';
  if (intensity < 0.5) return '#93C5FD';
  if (intensity < 0.75) return '#3B82F6';
  return '#1D4ED8';
};

export const PeakHoursChart = ({ machineId }: { machineId: string }) => {
  const theme = useTheme();
  const [result, setResult] = useState<Result | null>(null);
  const [reloadCount, setReloadCount] = useState(0);
  const [selectedKey, setSelectedKey] = useState('');
  const requestKey = `${machineId}:${reloadCount}`;
  const currentResult = result?.key === requestKey ? result : null;

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    void Machine.GetPeakHours(machineId, controller.signal)
      .then(({ peak_hours }) => {
        const normalizedPeakHours = peak_hours.map(normalizePeakHour);
        if (active) setResult({ key: requestKey, peakHours: normalizedPeakHours });
      })
      .catch((error: unknown) => {
        if (active) {
          console.error('Unable to load machine peak-hour data:', error);
          setResult({
            key: requestKey,
            peakHours: [],
            error: 'Unable to load peak-hour data. Please try again later.',
          });
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [machineId, requestKey]);

  if (!currentResult) {
    return (
      <C.Box title="Machine peak hours" description="Average units sold by weekday and hour, last month">
        <C.Loader />
      </C.Box>
    );
  }

  if (currentResult.error) {
    return (
      <C.Box title="Machine peak hours" description="Average units sold by weekday and hour, last month">
        <C.Alert tone="error" title="Peak hours unavailable" message={currentResult.error} />
        <C.Buttons.Secondary
          label="Retry"
          onPress={() => setReloadCount((count) => count + 1)}
        />
      </C.Box>
    );
  }

  if (currentResult.peakHours.length === 0) {
    return (
      <C.Box title="Machine peak hours" description="Average units sold by weekday and hour, last month">
        <C.Typography text="No peak-hour data is available for the last month." variant="caption" />
      </C.Box>
    );
  }

  const maxAverage = Math.max(...currentResult.peakHours.map(({ avg_units }) => avg_units));
  const peakHours = new Map(
    currentResult.peakHours.map((peakHour) => [
      `${peakHour.day_name}:${peakHour.hour_no}`,
      peakHour,
    ]),
  );
  const hours = Array.from({ length: 24 }, (_, hour) => hour);
  const weekdayData = days.map((day) => ({
    label: day,
    axisLabel: day.slice(0, 3),
    units: currentResult.peakHours
      .filter((peakHour) => peakHour.day_name === day)
      .reduce((total, peakHour) => total + peakHour.avg_units, 0),
  }));
  const peakHour = currentResult.peakHours.reduce((peak, current) =>
    current.avg_units > peak.avg_units ? current : peak,
  );
  const selectedPeakHour = peakHours.get(selectedKey) ?? peakHour;
  const selectedHourKey = `${selectedPeakHour.day_name}:${selectedPeakHour.hour_no}`;

  return (
    <>
      <C.Charts.Bar
        data={weekdayData}
        description="Average units sold per weekday, last month"
        height={220}
        series={[{ key: 'units', name: 'Average units', color: '#2563EB' }]}
        title="Sales by weekday"
      />
      <C.Box
        title="Machine peak hours"
        description="Average units sold by weekday and hour, last month"
      >
      <View>
        <View style={{ flexDirection: 'row', marginBottom: 6 }}>
          <View style={{ width: 42 }} />
          {days.map((day) => (
            <View key={day} style={{ alignItems: 'center', flex: 1 }}>
              <C.Typography text={day.slice(0, 3)} variant="caption" />
            </View>
          ))}
        </View>
        {hours.map((hour) => (
          <View
            key={hour}
            style={{ alignItems: 'center', flexDirection: 'row', marginBottom: 3 }}
          >
            <View style={{ width: 42 }}>
              <C.Typography
                text={`${String(hour).padStart(2, '0')}:00`}
                variant="caption"
              />
            </View>
            {days.map((day) => {
              const peakHour = peakHours.get(`${day}:${hour}`);
              const average = peakHour?.avg_units ?? 0;
              const cellKey = `${day}:${hour}`;

              return (
                <Pressable
                  key={day}
                  accessibilityRole="button"
                  accessibilityLabel={
                    peakHour
                      ? `${day} at ${String(hour).padStart(2, '0')}:00: ${peakHour.total_units} total units, ${average} average units, ${peakHour.total_revenue} total revenue, ${peakHour.avg_revenue} average revenue`
                      : `${day} at ${String(hour).padStart(2, '0')}:00: no data`
                  }
                  onPress={() => setSelectedKey(cellKey)}
                  style={{
                    backgroundColor: getIntensityColor(average, maxAverage, theme.backgroundSelected),
                    borderColor: selectedHourKey === cellKey ? theme.button : 'transparent',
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
        <C.Typography
          text={`${selectedPeakHour.day_name}, ${String(selectedPeakHour.hour_no).padStart(2, '0')}:00 · ${selectedPeakHour.total_units} total units (${selectedPeakHour.avg_units.toFixed(1)} avg) · ${Number(selectedPeakHour.total_revenue).toFixed(2)} total revenue (${Number(selectedPeakHour.avg_revenue).toFixed(3)} avg)`}
          variant="caption"
        />
        <View style={{ alignItems: 'center', flexDirection: 'row', gap: 6, justifyContent: 'flex-end', marginTop: 8 }}>
          <C.Typography text="Fewer units" variant="caption" />
          {[0.1, 0.3, 0.6, 1].map((intensity) => (
            <View
              key={intensity}
              style={{
                backgroundColor: getIntensityColor(intensity, 1, theme.backgroundSelected),
                borderRadius: 3,
                height: 12,
                width: 16,
              }}
            />
          ))}
          <C.Typography text="More" variant="caption" />
        </View>
      </View>
      </C.Box>
    </>
  );
};
