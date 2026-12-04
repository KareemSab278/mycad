import { useRouter } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Auth, User } from '../../api';
import { useAuth } from '../../hooks/auth-context';
import { useAccountSelection } from '../../hooks/account-selection-context';
import type { Profile } from '../../types';
import * as C from './../../components';
import { SalesChart } from '../Machines/Components/SalesChart';
import { HomeQuickLinks, type HomeQuickLinkRoute } from './HomeQuickLinks';

type HomeProps = {
  // leave just incase theres alerts for the machine info or anything for now
  onOpenMachine?: (accountId: string, machineId: string) => void;
  onNavigate: (destination: HomeQuickLinkRoute) => void;
};

export const Home = ({ onNavigate }: HomeProps) => {
  const insets = useSafeAreaInsets();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [accountModalVisible, setAccountModalVisible] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState(false);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const alertsOffset = useRef(0);
  const { setStatus } = useAuth();
  const {
    accounts,
    selectedAccount,
    selectedAccountId,
    setSelectedAccountId,
    loadingAccounts,
    accountError,
  } = useAccountSelection();
  const router = useRouter();

  useEffect(() => {
    let active = true;

    const loadHome = async () => {
      try {
        const user = await User.GetInfo();
        if (active) setProfile(user);
      } catch (error) {
        console.error('Unable to load signed-in user information:', error);
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadHome();
    return () => {
      active = false;
    };
  }, []);

  const handleSignOut = async () => {
    setSigningOut(true);
    setSignOutError(false);
    try {
      const loggedOut = await Auth.LogOut().then(() => true).catch(() => false);

      if (loggedOut) {
        setStatus('signedOut');
        router.replace('/signIn');
      } else {
        setSignOutError(true);
        console.error('Sign out failed');
      }

    } catch (error) {
      console.error('Unable to sign out:', error);
      setSignOutError(true);
    } finally {
      setSigningOut(false);
    }
  };

  const topPadding = insets.top + 12;

  if (loading) return <C.Loader />;

  return (
    <View style={styles.screen}>
      <C.Container
        scrollViewRef={(scrollView) => { scrollRef.current = scrollView; }}
        contentContainerStyle={{ paddingTop: topPadding, paddingBottom: 76 }}
      >
        <C.Typography text="Home" variant="heading" />
        <C.AccountSelector
          loadingAccount={loadingAccounts}
          accountError={accountError}
          accounts={accounts}
          selectedAccountId={selectedAccountId}
          changeAccount={setSelectedAccountId}
        />
        {selectedAccount ? (
          <SalesChart scope={{ type: 'account', accountId: selectedAccount.account_id }} />
        ) : null}
        <HomeQuickLinks onNavigate={onNavigate} onOpenAccountModal={() => setAccountModalVisible(true)} />
        <C.StatusAlerts />
      </C.Container>

      <View pointerEvents="box-none" style={styles.userButton}>
        <C.UserModal
          visible={accountModalVisible}
          onVisibleChange={setAccountModalVisible}
          email={profile?.email ?? ''}
          accountNames={accounts.map(account => account.company_name)}
          signingOut={signingOut}
          signOutError={signOutError}
          onSignOut={async () => { await handleSignOut(); }}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  userButton: {
    bottom: 16,
    position: 'absolute',
    right: 16,
    zIndex: 1,
  },
});
