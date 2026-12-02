import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Account } from '../../../api';
import * as C from '../../../components';
import { useTheme } from '../../../hooks/use-theme';
import type { DeliveryScheduleOrder } from '../../../types';
import { styles } from '../styles';
import { formatOrderDate, isDeliveryEditable } from './deliveryScheduleUtils';

type Props = {
  accountId: string;
  visible: boolean;
  onClose: () => void;
  onEditOrder: (orderNo: number) => void;
};

export const DeliveryScheduleModal = ({
  accountId,
  visible,
  onClose,
  onEditOrder,
}: Props) => {
  const [result, setResult] = useState<{
    accountId: string;
    schedule: DeliveryScheduleOrder[];
    error: string;
  } | null>(null);
  const theme = useTheme();

  useEffect(() => {
    if (!visible || !accountId) return;

    const controller = new AbortController();
    let active = true;

    void Account.GetDeliverySchedule(accountId, controller.signal)
      .then((response) => {
        if (active) {
          setResult({
            accountId,
            schedule: response.delivery_schedule,
            error: '',
          });
        }
      })
      .catch((error: unknown) => {
        console.error('Failed to fetch delivery schedule for account:', accountId, error);
        if (active) {
          setResult({
            accountId,
            schedule: [],
            error: error instanceof Error ? error.message : 'Unable to load the delivery schedule.',
          });
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [accountId, visible]);

  const currentResult = result?.accountId === accountId ? result : null;

  return (
    <C.Modal visible={visible} onClose={onClose}>
      <View style={styles.modalContent}>
        <C.Typography text="Delivery schedule" variant="title" />
        {!accountId ? (
          <C.Typography text="Select an account to see its delivery schedule." variant="caption" />
        ) : !currentResult ? (
          <C.Loader />
        ) : currentResult.error ? (
          <C.Typography text={currentResult.error} variant="caption" />
        ) : currentResult.schedule.length === 0 ? (
          <C.Typography text="No recent orders were found for this account." variant="caption" />
        ) : (
          <ScrollView
            nestedScrollEnabled
            style={styles.deliveryScheduleScroll}
            contentContainerStyle={styles.deliveryScheduleContent}
          >
            {currentResult.schedule.map(({ header, items }) => {
              const deliveredDate = header.delivered_yymmdd === null
                ? null
                : formatOrderDate(header.delivered_yymmdd);
              return (
                <View
                  key={header.order_no}
                  style={[styles.scheduleItem, { borderColor: theme.border }]}
                >
                  <C.Typography text={`Order ${header.order_no}`} variant="title" />
                  <C.Typography
                    text={`Scheduled ${formatOrderDate(header.scheduled_yymmdd)} · Route ${header.route_no}`}
                    variant="body"
                  />
                  {deliveredDate ? (
                    <C.Typography text={`Delivered ${deliveredDate}`} variant="caption" />
                  ) : null}
                  <C.Typography
                    text={`${header.status_code} · ${header.qty_ordered} items · £${header.order_value.toFixed(2)}`}
                    variant="caption"
                  />
                  {items.map((item, index) => (
                    <C.Typography
                      key={`${item.product_no}:${index}`}
                      text={`${item.description} · ${item.qty_ordered} × £${item.unit_price.toFixed(2)}`}
                      variant="caption"
                    />
                  ))}
                  {isDeliveryEditable(header.scheduled_yymmdd) ? (
                    <C.Buttons.Secondary
                      label="Edit the delivery schedule"
                      onPress={() => onEditOrder(header.order_no)}
                    />
                  ) : null}
                </View>
              );
            })}
          </ScrollView>
        )}
        <C.Buttons.Secondary label="Close" onPress={onClose} />
      </View>
    </C.Modal>
  );
};
