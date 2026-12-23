import { useRef, useState, type ComponentRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAccountSelection } from '../../hooks/account-selection-context';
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
  const [invoicesVisible, setInvoicesVisible] = useState(false);
  const [serviceCallsVisible, setServiceCallsVisible] = useState(false);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const { profile, loading, error: profileError } = useUserProfile();
  const {
    accounts,
    selectedAccountId,
    setSelectedAccountId,
    loadingAccounts,
    accountError,
  } = useAccountSelection();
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
});
