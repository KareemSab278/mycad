import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Account } from '../../../api';
import * as C from '../../../components';
import { useTheme } from '../../../hooks/use-theme';
import type { CustomerServiceSchedule } from '../../../types';
import { styles } from '../styles';

const formatScheduleDate = (value: string) => {
  const date = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  return date ? `${date[3]}/${date[2]}/${date[1]}` : value;
};

export const CareScheduleCard = ({ accountId }: { accountId: string }) => {
  const theme = useTheme();
  const [result, setResult] = useState<{
    accountId: string;
    schedule: CustomerServiceSchedule[];
    error: string;
  } | null>(null);

  useEffect(() => {
    if (!accountId) return;

    const controller = new AbortController();
    let active = true;

    void Account.GetCustomerServiceSchedule(accountId, controller.signal)
      .then((response) => {
        if (active) {
          setResult({
            accountId,
            schedule: response.customer_service_schedule,
            error: '',
          });
        }
      })
      .catch((error: unknown) => {
        console.error('Unable to load customer care schedule:', error);
        if (active) {
          setResult({
            accountId,
            schedule: [],
            error: error instanceof Error
              ? error.message
              : 'Unable to load the customer care schedule.',
          });
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [accountId]);

  const currentResult = result?.accountId === accountId ? result : null;

  return (
    <C.Card>
      <View style={styles.cardContent}>
        <C.Typography
          text={`${currentResult?.schedule[0]?.customer_name ?? ''} care schedule`}
          variant="title"
        />
        <View style={[styles.scheduleItem, { borderColor: theme.border }]}>
          {!accountId ? (
            <C.Typography
              text="Select an account to see its customer care schedule."
              variant="caption"
            />
          ) : !currentResult ? (
            <C.Loader />
          ) : currentResult.error ? (
            <C.Typography text={currentResult.error} variant="caption" />
          ) : currentResult.schedule.length === 0 ? (
            <C.Typography
              text="No customer care schedule is available for this account."
              variant="caption"
            />
          ) : (
            currentResult.schedule.map((schedule) => {
              const careSchedule = [
                { title: 'Previous', date: schedule.last_completed_at, type: schedule.last_completed_type },
                { title: 'Upcoming', date: schedule.next_1_date, type: schedule.next_1_type },
                { title: 'Next', date: schedule.next_2_date, type: schedule.next_2_type },
                { title: 'Later', date: schedule.next_3_date, type: schedule.next_3_type },
              ].flatMap((contact) => contact.date
                ? [{ ...contact, date: contact.date }]
                : []);

              return (
                <View key={schedule.account_no} style={styles.cardContent}>
                  {!careSchedule.length ? (
                    <>
                      <C.Typography
                        text="No completed customer contacts recorded."
                        variant="caption"
                      />
                      <C.Typography
                        text="No upcoming customer contacts are scheduled."
                        variant="caption"
                      />
                    </>
                  ) : careSchedule.map((contact, index) => (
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
