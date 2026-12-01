import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Account } from '../../../api';
import * as C from '../../../components';
import { useTheme } from '../../../hooks/use-theme';
import type {
  CustomerServiceSchedule,
  DeliveryScheduleOrder,
  DeliveryScheduleResponse,
} from '../../../types';
import { styles } from '../styles';

const formatOrderDate = (yymmdd: number | null) => {
  if (yymmdd === null) return 'Not scheduled';
  const date = String(yymmdd).padStart(6, '0');
  return `${date.slice(4, 6)}/${date.slice(2, 4)}/${date.slice(0, 2)}`;
};

const formatScheduleDate = (value: string) => {
  const date = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  return date ? `${date[3]}/${date[2]}/${date[1]}` : value;
};


type DeliveryScheduleModalProps = {
  accountId: string;
  visible: boolean;
  onClose: () => void;
};


const getDeliverySchedule = async (accountId: string, controller: AbortController, onFound: (res: DeliveryScheduleResponse) => void): Promise<DeliveryScheduleResponse> => {
  const res = await Account.GetDeliverySchedule(accountId, controller.signal);
  onFound(res);
  return res;
}


export const DeliveryScheduleModal = ({
  accountId,
  visible,
  onClose,
}: DeliveryScheduleModalProps) => {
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

    getDeliverySchedule(accountId, controller, (res) => {
      if (active) {
        console.log('Delivery schedule fetched for account:', accountId, res);
        setResult({ accountId, schedule: res.delivery_schedule, error: '' });
      }
    }).catch((error) => {
      console.error('Failed to fetch delivery schedule for account:', accountId, error);
      if (active) setResult({ accountId, schedule: [], error: (error as Error).message });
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

export const CareScheduleCard = ({ accountId }: { accountId: string }) => {
  const theme = useTheme();
  const [result, setResult] = useState<{
    accountId: string;
    schedule: CustomerServiceSchedule[];
    error: string;
  } | null>(null);


  const getSchedule = async (accountId: string, controller: AbortController) => {
    try {
      const response = await Account.GetCustomerServiceSchedule(accountId, controller.signal);
      setResult({
        accountId,
        schedule: response.customer_service_schedule,
        error: '',
      });
    } catch (error: unknown) {
      console.error('Unable to load customer care schedule:', error);
      setResult({
        accountId,
        schedule: [],
        error: error instanceof Error ? error.message : 'Unable to load the customer care schedule.',
      });
    }
  };

  useEffect(() => {
    if (!accountId) return;

    const controller = new AbortController();
    let active = true;

    getSchedule(accountId, controller);

    return () => {
      active = false;
      controller.abort();
    };
  }, [accountId]);

  const currentResult = result?.accountId === accountId ? result : null;

  return (
    <C.Card>
      <View style={styles.cardContent}>
        <C.Typography text={`${currentResult?.schedule[0]?.customer_name ?? ''} care schedule`} variant="title" />
        <View style={[styles.scheduleItem, { borderColor: theme.border }]}>

          {!accountId ? (
            <C.Typography text="Select an account to see its customer care schedule." variant="caption" />
          ) : !currentResult ? (
            <C.Loader />
          ) : currentResult.error ? (
            <C.Typography text={currentResult.error} variant="caption" />
          ) : currentResult.schedule.length === 0 ? (
            <C.Typography text="No customer care schedule is available for this account." variant="caption" />
          ) : (
            currentResult.schedule.map((schedule) => {
              const care_schedule = [
                { title: 'Previous', date: schedule.last_completed_at, type: schedule.last_completed_type },
                { title: 'Upcoming', date: schedule.next_1_date, type: schedule.next_1_type },
                { title: 'Next', date: schedule.next_2_date, type: schedule.next_2_type },
                { title: 'Later', date: schedule.next_3_date, type: schedule.next_3_type },
              ].flatMap((contact) => contact.date
                ? [{ ...contact, date: contact.date }]
                : []);

              return (
                <View key={schedule.account_no} style={styles.cardContent}>
                  {!care_schedule.length &&
                    <C.Typography text="No completed customer contacts recorded." variant="caption" />
                  }

                  {!care_schedule.length ?
                    <C.Typography text="No upcoming customer contacts are scheduled." variant="caption" />
                    :
                    care_schedule.map((contact, index) => (
                      <C.Typography
                        key={`${schedule.account_no}:${index}`}
                        text={`${contact.title}: ${formatScheduleDate(contact.date)}${contact.type ? ` · ${contact.type}` : ''}`}
                        variant="body"
                      />
                    ))}

                </View>
              );
            })
          )}
        </View>
      </View>
    </C.Card>
  );
};
