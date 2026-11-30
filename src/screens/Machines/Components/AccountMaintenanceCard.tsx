import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Account } from '../../../api';
import * as C from '../../../components';
import { useTheme } from '../../../hooks/use-theme';
import type { AccountInfo, AccountMaintenanceRecord } from '../../../types';
import { styles } from '../styles';

type Props = {
  accounts: AccountInfo[];
  selectedAccountId: string;
  onAccountChange: (accountId: string) => void;
  accountError: string;
  loading: boolean;
};

export const AccountMaintenanceCard = ({
  accounts,
  selectedAccountId,
  onAccountChange,
  accountError,
  loading,
}: Props) => {
  const [result, setResult] = useState<{
    accountId: string;
    maintenanceRecords: AccountMaintenanceRecord[];
    error: string;
  } | null>(null);
  const theme = useTheme();

  useEffect(() => {
    if (!selectedAccountId) return;

    const controller = new AbortController();
    let active = true;

    void Account.GetMaintenance(selectedAccountId, controller.signal)
      .then(({ maintenance_records }) => {
        if (active) {
          setResult({
            accountId: selectedAccountId,
            maintenanceRecords: maintenance_records,
            error: '',
          });
        }
      })
      .catch((requestError: unknown) => {
        console.error('Unable to load account maintenance history:', requestError);
        if (active) {
          setResult({
            accountId: selectedAccountId,
            maintenanceRecords: [],
            error: 'Unable to load maintenance history. Please try again later.',
          });
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [selectedAccountId]);

  const currentResult = result?.accountId === selectedAccountId ? result : null;

  return (
    <C.Box title={`Latest maintenance${selectedAccountId ? ` on ${selectedAccountId}` : ''}`}>
      {accounts.length > 1 ? (
        <C.Selector
          label="Select an account"
          options={accounts.map((account) => ({
            label: account.company_name,
            value: account.account_id,
          }))}
          value={selectedAccountId}
          onValueChange={onAccountChange}
        />
      ) : accounts[0] ? (
        <C.Typography
          text={`${accounts[0].account_id} · ${accounts[0].company_name}`}
          variant="caption"
        />
      ) : null}

      {loading ? (
        <C.Loader />
      ) : accountError ? (
        <C.Typography text={accountError} variant="caption" />
      ) : accounts.length === 0 ? (
        <C.Typography text="No linked business accounts were found." variant="caption" />
      ) : !selectedAccountId ? (
        <C.Typography text="Select an account to see its maintenance history." variant="caption" />
      ) : !currentResult ? (
        <C.Loader />
      ) : currentResult.error ? (
        <C.Typography text={currentResult.error} variant="caption" />
      ) : currentResult.maintenanceRecords.length === 0 ? (
        <C.Typography text="No maintenance history is available for this account." variant="caption" />
      ) : (
        <ScrollView
          nestedScrollEnabled
          style={styles.maintenanceHistoryScroll}
          contentContainerStyle={styles.serviceHistoryContent}
        >
          {currentResult.maintenanceRecords.map((item) => (
            <View
              key={item.machine_id}
              style={[styles.requestRow, { borderColor: theme.border }]}
            >
              <C.Typography text={`${item.machine_id} - ${item.site || 'Site unavailable'}`} variant="title" />
              <C.Typography
                text={item.description || 'No description available'}
                variant="body"
              />
              <C.Typography
                text={item.date ? `${item.date.slice(0, 4)}-${item.date.slice(4, 6)}-${item.date.slice(6, 8)}` : 'Date unavailable'}
                variant="caption"
              />
            </View>
          ))}
        </ScrollView>
      )}
    </C.Box>
  );
};
