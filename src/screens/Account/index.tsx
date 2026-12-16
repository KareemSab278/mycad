import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Auth } from '../../api';
import * as C from '../../components';
import { useAccountSelection } from '../../hooks/account-selection-context';
import { useAuth } from '../../hooks/auth-context';
import { useUserProfile } from '../../hooks/user-profile-context';
import { SalesChart } from '../Machines/Components/SalesChart';
import { ServiceHistoryModal } from '../Machines/Components/ServiceHistoryModal';
import { DeliveryScheduleModal } from '../Support/Components';
import { ServiceActivity } from './ServiceActivity';

type Props = {
  onOpenMachine?: (
    accountId: string,
    machineId: string,
    intent?: 'service_history',
  ) => void;
};

export const Account = ({ onOpenMachine }: Props) => {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { setStatus } = useAuth();
  const { profile, loading, error: profileError } = useUserProfile();
  const canEditDelivery = profile?.can_edit_delivery === true;
  const canViewMachines = profile?.can_view_machines === true;
  const {
    accounts,
    selectedAccount,
    selectedAccountId,
    loadingAccounts,
    accountError,
  } = useAccountSelection();
  const [accountModalVisible, setAccountModalVisible] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState(false);
  const [deliveryScheduleVisible, setDeliveryScheduleVisible] = useState(false);
  const [serviceHistoryVisible, setServiceHistoryVisible] = useState(false);

  const handleSignOut = async () => {
    setSigningOut(true);
    setSignOutError(false);
    try {
      await Auth.LogOut();
      setStatus('signedOut');
      router.replace('/signIn');
    } catch (error) {
      console.error('Unable to sign out:', error);
      setSignOutError(true);
    } finally {
      setSigningOut(false);
    }
  };

  const editDeliveryOrder = (orderNo: number) => {
    if (!canEditDelivery || !selectedAccountId) return;
    setDeliveryScheduleVisible(false);
    router.push({
      pathname: '/DeliveryScheduleEditor',
      params: {
        account_id: selectedAccountId,
        order_no: String(orderNo),
      },
    });
  };

  const openServiceMachine = (accountId: string, machineId: string) => {
    setServiceHistoryVisible(false);
    onOpenMachine?.(accountId, machineId, 'service_history');
  };

  if (loading || loadingAccounts) return <C.Loader />;

  return (
    <View style={styles.screen}>
      <C.Container contentContainerStyle={{ paddingBottom: 76, paddingTop: insets.top + 12 }}>
        {profileError ? (
          <C.Alert tone="error" title="Profile unavailable" message={profileError} />
        ) : null}
        {accountError ? (
          <C.Alert tone="error" title="Account unavailable" message={accountError} />
        ) : selectedAccount ? (
          <>
            <C.Typography text={selectedAccount.company_name} variant="heading" />
            <SalesChart scope={{ type: 'account', accountId: selectedAccount.account_id }} />
            {canEditDelivery || canViewMachines ? (
              <C.Box title="Account schedules & service calls">
                {accountError ? (
                  <C.Typography text={accountError} variant="caption" />
                ) : accounts.length === 0 ? (
                  <C.Typography text="No linked business accounts were found." variant="caption" />
                ) : (
                  <>
                    {canEditDelivery ? (
                      <C.Buttons.Secondary
                        label="View delivery schedule"
                        onPress={() => setDeliveryScheduleVisible(true)}
                      />
                    ) : null}
                    {canViewMachines ? (
                      <C.Buttons.Secondary
                        label="View service calls"
                        onPress={() => setServiceHistoryVisible(true)}
                      />
                    ) : null}
                  </>
                )}
              </C.Box>
            ) : null}
            <ServiceActivity
              accountId={selectedAccountId}
              onOpenMachine={openServiceMachine}
            />
          </>
        ) : (
          <C.Typography text="Select an account on Home to view its sales." variant="caption" />
        )}
      </C.Container>

      <View pointerEvents="box-none" style={styles.userButton}>
        <C.UserModal
          visible={accountModalVisible}
          onVisibleChange={setAccountModalVisible}
          email={profile?.email ?? ''}
          isAccountAdmin={profile?.is_account_admin === true}
          onManageUsers={() => router.push('/ManageUsers')}
          accountNames={accounts.map((account) => account.company_name)}
          signingOut={signingOut}
          signOutError={signOutError}
          onSignOut={handleSignOut}
        />
      </View>
      {canViewMachines ? (
        <ServiceHistoryModal
          visible={serviceHistoryVisible}
          onClose={() => setServiceHistoryVisible(false)}
          scope={{ type: 'account', accountId: selectedAccountId }}
          onSelectService={(request) => openServiceMachine(request.account_id, request.machine_id)}
        />
      ) : null}
      {canEditDelivery ? (
        <DeliveryScheduleModal
          accountId={selectedAccountId}
          visible={deliveryScheduleVisible}
          onClose={() => setDeliveryScheduleVisible(false)}
          onEditOrder={editDeliveryOrder}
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
