import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Account } from '../../api';
import * as C from '../../components';
import { useTheme } from '../../hooks/use-theme';
import type { ServiceHistoryRecord } from '../../types';

type Props = {
  accountId: string;
  onOpenMachine: (accountId: string, machineId: string) => void;
};

export const ServiceActivity = ({ accountId, onOpenMachine }: Props) => {
  const theme = useTheme();
  const [result, setResult] = useState<{
    accountId: string;
    requests: ServiceHistoryRecord[];
    error: string;
  } | null>(null);

  useEffect(() => {
    if (!accountId) return;

    const controller = new AbortController();
    let active = true;

    void Account.GetAllServiceRequests(accountId, {}, controller.signal)
      .then(({ service_requests }) => {
        if (active) setResult({ accountId, requests: service_requests, error: '' });
      })
      .catch((error: unknown) => {
        if (active) {
          console.error('Unable to load service activity for the selected account:', error);
          setResult({
            accountId,
            requests: [],
            error: 'Unable to load service activity. Please try again later.',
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
    <C.Box title="Service activity" description="Recent activity for this account">
      {!currentResult ? (
        <C.Loader />
      ) : currentResult.error ? (
        <C.Alert tone="error" title="Service activity unavailable" message={currentResult.error} />
      ) : currentResult.requests.length === 0 ? (
        <C.Typography text="No recent service updates for this account." variant="caption" />
      ) : (
        <ScrollView
          nestedScrollEnabled
          showsVerticalScrollIndicator
          style={styles.list}
          contentContainerStyle={styles.listContent}
        >
          {currentResult.requests.map((request) => (
            <Pressable
              key={request.service_call_id}
              accessibilityRole="button"
              accessibilityLabel={`Machine ${request.machine_id}, ${request.summary}, ${request.status}`}
              onPress={() => onOpenMachine(request.account_id, request.machine_id)}
              style={({ pressed }) => [
                styles.row,
                {
                  backgroundColor: theme.backgroundElement,
                  borderColor: theme.border,
                  opacity: pressed ? 0.75 : 1,
                },
              ]}
            >
              <View style={styles.requestDetails}>
                <C.Typography text={`Machine ${request.machine_id}`} variant="title" />
                <C.Typography text={request.summary} variant="caption" />
              </View>
              <View
                style={[
                  styles.statusBadge,
                  {
                    backgroundColor: request.status === 'Pending' ? '#FDE7B2' : theme.backgroundSelected,
                  },
                ]}
              >
                <C.Typography
                  text={request.status}
                  variant="caption"
                  style={{ color: request.status === 'Pending' ? '#663C00' : theme.text }}
                />
              </View>
            </Pressable>
          ))}
        </ScrollView>
      )}
    </C.Box>
  );
};

const styles = StyleSheet.create({
  list: {
    maxHeight: 280,
  },
  listContent: {
    gap: 8,
  },
  row: {
    alignItems: 'center',
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'space-between',
    padding: 12,
  },
  requestDetails: {
    flex: 1,
    gap: 4,
  },
  statusBadge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
});
