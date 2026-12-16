import { useRouter } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Auth } from '../../api';
import { useAccountSelection } from '../../hooks/account-selection-context';
import { useAuth } from '../../hooks/auth-context';
import { useUserProfile } from '../../hooks/user-profile-context';
import { ServiceHistoryModal } from '../Machines/Components/ServiceHistoryModal';
import * as C from './../../components';
import { HomeQuickLinks, type HomeQuickLinkRoute } from './HomeQuickLinks';
import { InvoiceHistoryModal } from './InvoiceHistoryModal';

type HomeProps = {
  onNavigate: (destination: HomeQuickLinkRoute) => void;
};

export const Home = ({ onNavigate }: HomeProps) => {
  const insets = useSafeAreaInsets();
  const [accountModalVisible, setAccountModalVisible] = useState(false);
  const [invoicesVisible, setInvoicesVisible] = useState(false);
  const [serviceCallsVisible, setServiceCallsVisible] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState(false);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const { setStatus } = useAuth();
  const { profile, loading, error: profileError } = useUserProfile();
  const {
    accounts,
    selectedAccountId,
    setSelectedAccountId,
    loadingAccounts,
    accountError,
  } = useAccountSelection();
  const router = useRouter();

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
        <HomeQuickLinks
          onNavigate={onNavigate}
          onOpenServiceCalls={() => setServiceCallsVisible(true)}
          onShowInvoices={() => setInvoicesVisible(true)}
          profile={profile}
        />
        
        <C.StatusAlerts excludeServiceActivity />

        {profileError ? (
          <C.Alert tone="error" title="Profile unavailable" message={profileError} />
        ) : null}
      </C.Container>

      <View pointerEvents="box-none" style={styles.userButton}>
        <C.UserModal
          visible={accountModalVisible}
          onVisibleChange={setAccountModalVisible}
          email={profile?.email ?? ''}
          isAccountAdmin={profile?.is_account_admin === true}
          onManageUsers={() => router.push('/ManageUsers')}
          accountNames={accounts.map(account => account.company_name)}
          signingOut={signingOut}
          signOutError={signOutError}
          onSignOut={async () => { await handleSignOut(); }}
        />
      </View>
      {profile?.can_view_invoices === true ? (
        <InvoiceHistoryModal
          visible={invoicesVisible}
          onClose={() => setInvoicesVisible(false)}
        />
      ) : null}
      {profile?.can_view_machines === true ? (
        <ServiceHistoryModal
          visible={serviceCallsVisible}
          onClose={() => setServiceCallsVisible(false)}
          scope={{ type: 'account', accountId: selectedAccountId }}
        />
      ) : null}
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
