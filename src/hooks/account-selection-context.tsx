import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Account } from '../api';
import { Try } from '../helpers/ls';
import { useAppMode } from './app-mode-context';
import { useAuth } from './auth-context';
import type { AccountInfo } from '../types';

type AccountSelectionContextValue = {
  accounts: AccountInfo[];
  selectedAccount: AccountInfo | undefined;
  selectedAccountId: string;
  setSelectedAccountId: (accountId: string) => void;
  loadingAccounts: boolean;
  accountError: string;
};

const selectedAccountStorageKey = 'selectedAccountId';
const AccountSelectionContext = createContext<AccountSelectionContextValue | null>(null);

export const AccountSelectionProvider = ({ children }: { children: React.ReactNode }) => {
  const { status } = useAuth();
  const { mode, loading: modeLoading } = useAppMode();
  const [accounts, setAccounts] = useState<AccountInfo[]>([]);
  const [selectedAccountId, setSelectedAccountIdState] = useState('');
  const [loadingAccounts, setLoadingAccounts] = useState(true);
  const [accountError, setAccountError] = useState('');

  useEffect(() => {
    let active = true;

    if (status !== 'signedIn' || modeLoading) {
      return () => {
        active = false;
      };
    }

    if (mode === 'engineer') {
      return () => {
        active = false;
      };
    }

    const loadAccounts = async () => {
      try {
        const [linkedAccounts, storedAccountId] = await Promise.all([
          Account.GetAll(),
          Try.get(selectedAccountStorageKey, ''),
        ]);
        if (!active) return;

        const restoredAccountId = typeof storedAccountId === 'string'
          && linkedAccounts.some((account) => account.account_id === storedAccountId)
          ? storedAccountId
          : linkedAccounts[0]?.account_id ?? '';
        setAccounts(linkedAccounts);
        setSelectedAccountIdState(restoredAccountId);
        if (restoredAccountId !== storedAccountId) {
          if (restoredAccountId) {
            void Try.save(selectedAccountStorageKey, restoredAccountId);
          } else {
            void Try.remove(selectedAccountStorageKey);
          }
        }
      } catch (error) {
        console.error('Unable to load linked accounts:', error);
        if (active) {
          setAccountError('Unable to load your linked accounts. Please try again later.');
        }
      } finally {
        if (active) setLoadingAccounts(false);
      }
    };

    void Promise.resolve().then(() => {
      if (!active) return;
      setLoadingAccounts(true);
      setAccountError('');
      return loadAccounts();
    });
    return () => {
      active = false;
    };
  }, [mode, modeLoading, status]);

  const setSelectedAccountId = useCallback((accountId: string) => {
    if (mode !== 'customer' || !accounts.some((account) => account.account_id === accountId)) {
      console.error('Cannot select an account that is not linked to the signed-in user.');
      return;
    }
    setSelectedAccountIdState(accountId);
    void Try.save(selectedAccountStorageKey, accountId);
  }, [accounts, mode]);

  const activeAccounts = status === 'signedIn' && mode === 'customer' ? accounts : [];
  const activeSelectedAccountId =
    status === 'signedIn' && mode === 'customer' ? selectedAccountId : '';
  const selectedAccount = activeAccounts.find((account) => account.account_id === activeSelectedAccountId);

  return (
    <AccountSelectionContext.Provider
      value={{
        accounts: activeAccounts,
        selectedAccount,
        selectedAccountId: activeSelectedAccountId,
        setSelectedAccountId,
        loadingAccounts: status === 'signedIn'
          ? modeLoading || (mode === 'customer' && loadingAccounts)
          : status === 'loading',
        accountError: status === 'signedIn' ? accountError : '',
      }}
    >
      {children}
    </AccountSelectionContext.Provider>
  );
};

export const useAccountSelection = () => {
  const context = useContext(AccountSelectionContext);
  if (!context) {
    throw new Error('useAccountSelection must be used within AccountSelectionProvider.');
  }
  return context;
};
