import { useEffect, useState } from 'react';
import { Sales } from '../../../api';
import * as C from '../../../components';
import type { ChartDatum } from '../../../components/Charts/types';
import type { DateRange } from '../../../types';

type Props = {
  scope:
    | { type: 'account'; accountId: string }
    | { type: 'machine'; machineId: string };
};

type SalesPoint = {
  saleDate: string;
  value: number;
};

type SalesResult = {
  key: string;
  data: ChartDatum[];
  error?: string;
};

const formatDate = (saleDate: string) => {
  const date = new Date(`${saleDate}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? saleDate
    : date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
};

const toChartData = (points: SalesPoint[]): ChartDatum[] => {
  const orderedPoints = [...points].sort((first, second) =>
    first.saleDate.localeCompare(second.saleDate),
  );
  const labelInterval = Math.max(1, Math.ceil(orderedPoints.length / 6));

  return orderedPoints.map((point, index) => {
    const dateLabel = formatDate(point.saleDate);
    return {
      label: dateLabel,
      axisLabel: index % labelInterval === 0 || index === orderedPoints.length - 1
        ? dateLabel
        : '',
      sales: point.value,
    };
  });
};

export const SalesChart = ({ scope }: Props) => {
  const scopeType = scope.type;
  const scopeId = scope.type === 'account' ? scope.accountId : scope.machineId;
  const key = `${scopeType}:${scopeId}`;
  const [result, setResult] = useState<SalesResult | null>(null);
  const [reloadCount, setReloadCount] = useState(0);
  const [range, setRange] = useState<DateRange | null>(null);
  const [dateRangeVisible, setDateRangeVisible] = useState(false);
  const requestKey = `${key}:${range?.from ?? ''}:${range?.to ?? ''}:${reloadCount}`;
  const currentResult = result?.key === requestKey ? result : null;
  const title = scopeType === 'account' ? 'Account sales' : 'Machine sales';
  const description = scopeType === 'account'
    ? 'Daily transaction sales value (£)'
    : 'Daily meter sales value';
  const dateDescription = range
    ? `${range.from} to ${range.to}`
    : 'last three months';
  const headerAction = (
    <C.DateRangeButton onPress={() => setDateRangeVisible(true)} />
  );

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    const loadSales = async () => {
      try {
        const points = scopeType === 'account'
          ? (await Sales.GetAccountSales(scopeId, range ?? undefined, controller.signal)).daily_sales.map(
            ({ SALE_DATE, SALES_VALUE }) => ({ saleDate: SALE_DATE, value: Number(SALES_VALUE) }),
          )
          : (await Sales.GetMachineSales(scopeId, range ?? undefined, controller.signal)).daily_sales.map(
            ({ sale_date, total_sales }) => ({ saleDate: sale_date, value: Number(total_sales) }),
          );
        if (active) setResult({ key: requestKey, data: toChartData(points) });
      } catch (error) {
        if (active) {
          console.error('Unable to load sales data:', error);
          setResult({
            key: requestKey,
            data: [],
            error: 'Unable to load sales data. Please try again later.',
          });
        }
      }
    };

    void loadSales();
    return () => {
      active = false;
      controller.abort();
    };
  }, [range, requestKey, scopeId, scopeType]);

  if (!currentResult) {
    return (
      <C.Box title={title} description={`${description} · ${dateDescription}`} headerAction={headerAction}>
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
      <C.Box title={title} description={`${description} · ${dateDescription}`} headerAction={headerAction}>
        <C.Alert tone="error" title="Sales unavailable" message={currentResult.error} />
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

  if (currentResult.data.length === 0) {
    return (
      <C.Box title={title} description={`${description} · ${dateDescription}`} headerAction={headerAction}>
        <C.Typography
          text={`No sales data is available for ${dateDescription}.`}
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

  return (
    <>
      <C.Charts.Line
        data={currentResult.data}
        description={`${description} · ${dateDescription}`}
        headerAction={headerAction}
        height={260}
        series={[{
          key: 'sales',
          name: scopeType === 'account' ? 'Transaction sales (£)' : 'Meter sales value',
          color: '#2563EB',
        }]}
        title={title}
      />
      <C.DateRangeModal
        visible={dateRangeVisible}
        onClose={() => setDateRangeVisible(false)}
        range={range}
        onApply={setRange}
      />
    </>
  );
};
