import { useEffect, useState } from 'react';
import { Machine } from '../../../api';
import * as C from '../../../components';
import type { ChartDatum } from '../../../components/Charts/types';
import type { WeekdayMapDatum } from '../../../components/Charts/WeekdayMap';
import type { DateRange, MachinePeakHour, MachinePeakHourApiRow } from '../../../types';

const days: MachinePeakHour['day_name'][] = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];
type Props = {
  machineId: string;
};

type PeakHoursResult = {
  key: string;
  peakHours: MachinePeakHour[];
  error?: string;
};

const getPeakHourKey = (day: string, hour: number) => `${day}:${hour}`;

const formatHour = (hour: number) => `${String(hour).padStart(2, '0')}:00`;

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

export const PeakHoursChart = ({ machineId }: Props) => {
  const [result, setResult] = useState<PeakHoursResult | null>(null);
  const [reloadCount, setReloadCount] = useState(0);
  const [selectedKey, setSelectedKey] = useState('');
  const [range, setRange] = useState<DateRange | null>(null);
  const [dateRangeVisible, setDateRangeVisible] = useState(false);
  const requestKey = `${machineId}:${range?.from ?? ''}:${range?.to ?? ''}:${reloadCount}`;
  const currentResult = result?.key === requestKey ? result : null;

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    void Machine.GetPeakHours(machineId, range ?? undefined, controller.signal)
      .then(({ peak_hours }) => {
        const peakHours = peak_hours
          .map(normalizePeakHour)
          .filter(({ total_units }) => total_units > 0);

        if (active) setResult({ key: requestKey, peakHours });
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
  }, [machineId, range, requestKey]);
  const title = "Machine peak hours";
  const dateDescription = range ? `${range.from} to ${range.to}` : 'last month';
  const dateRangeButton = <C.DateRangeButton onPress={() => setDateRangeVisible(true)} />;
  if (!currentResult) {
    return (
      <C.Box title={title} headerAction={dateRangeButton}>
        <C.Loader />
        <C.DateRangeModal
          visible={dateRangeVisible}
          onClose={() => setDateRangeVisible(false)}
          range={range}
          onApply={setRange}
        />
      </C.Box>
    );
  }

  if (currentResult.error) {
    return (
      <C.Box title={title} headerAction={dateRangeButton}>
        <C.Alert
          tone="error"
          title="Peak hours unavailable"
          message={currentResult.error}
        />
        <C.Buttons.Secondary
          label="Retry"
          onPress={() => setReloadCount((count) => count + 1)}
        />
        <C.DateRangeModal
          visible={dateRangeVisible}
          onClose={() => setDateRangeVisible(false)}
          range={range}
          onApply={setRange}
        />
      </C.Box>
    );
  }

  if (currentResult.peakHours.length === 0) {
    return (
      <C.Box title={title} headerAction={dateRangeButton}>
        <C.Typography
          text={`No peak-hour data is available for ${dateDescription}.`}
          variant="caption"
        />
        <C.DateRangeModal
          visible={dateRangeVisible}
          onClose={() => setDateRangeVisible(false)}
          range={range}
          onApply={setRange}
        />
      </C.Box>
    );
  }

  const peakHoursByTime = new Map(
    currentResult.peakHours.map((peakHour) => [
      getPeakHourKey(peakHour.day_name, peakHour.hour_no),
      peakHour,
    ]),
  );
  const weekdayData: ChartDatum[] = days
    .map((day) => ({
      label: day,
      axisLabel: day.slice(0, 3),
      units: currentResult.peakHours
        .filter((peakHour) => peakHour.day_name === day)
        .reduce((total, peakHour) => total + peakHour.avg_units, 0),
    }))
    .filter(({ units }) => units > 0);
  const weekdayMapData: WeekdayMapDatum[] = currentResult.peakHours.map(
    (peakHour) => ({
      day: peakHour.day_name,
      hour: peakHour.hour_no,
      value: peakHour.avg_units,
      accessibilityLabel: `${peakHour.day_name} at ${formatHour(peakHour.hour_no)}: ${peakHour.total_units} total units, ${peakHour.avg_units} average units, ${peakHour.total_revenue} total revenue, ${peakHour.avg_revenue} average revenue`,
    }),
  );
  const highestPeakHour = currentResult.peakHours.reduce((highest, peakHour) =>
    peakHour.avg_units > highest.avg_units ? peakHour : highest,
  );
  const selectedPeakHour = peakHoursByTime.get(selectedKey);
  const displayedPeakHour = selectedPeakHour ?? highestPeakHour;
  const description = selectedPeakHour
    ? `Average units sold on ${selectedPeakHour.day_name} at hour ${selectedPeakHour.hour_no}: ${selectedPeakHour.avg_units}`
    : '';

  return (
    <>
      <C.Charts.Bar
        data={weekdayData}
        description={`Average units sold per weekday · ${dateDescription}`}
        headerAction={dateRangeButton}
        height={220}
        series={[{ key: 'units', name: 'Average units', color: '#2563EB' }]}
        title="Sales by weekday"
      />
      <C.Box title={title} description={description} headerAction={dateRangeButton}>
        <C.Charts.WeekdayMap
          data={weekdayMapData}
          onSelect={setSelectedKey}
          selectedKey={selectedKey}
        />
        <C.Typography
          text={`${displayedPeakHour.day_name}, ${formatHour(displayedPeakHour.hour_no)} · ${displayedPeakHour.total_units} total units (${displayedPeakHour.avg_units.toFixed(1)} avg) · ${Number(displayedPeakHour.total_revenue).toFixed(2)} total revenue (${Number(displayedPeakHour.avg_revenue).toFixed(3)} avg)`}
          variant="caption"
        />
      </C.Box>
      <C.DateRangeModal
        visible={dateRangeVisible}
        onClose={() => setDateRangeVisible(false)}
        range={range}
        onApply={setRange}
      />
    </>
  );
};
