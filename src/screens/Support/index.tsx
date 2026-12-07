import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Machine } from '../../api';
import * as C from '../../components';
import { createIdempotencyKey } from '../../helpers/idempotency';
import { useAccountSelection } from '../../hooks/account-selection-context';
import { useUserProfile } from '../../hooks/user-profile-context';
import type { LinkedMachine } from '../../types';
import { InvoiceHistoryModal } from '../Home/InvoiceHistoryModal';
import { AccountMaintenanceCard } from '../Machines/Components/AccountMaintenanceCard';
import { ServiceHistoryModal } from '../Machines/Components/ServiceHistoryModal';
import {
  CareScheduleCard,
  DeliveryScheduleModal,
  HelpCard,
  InvoicesCard,
  SupportRequestModal,
} from './Components';
import { styles } from './styles';

export const Support = () => {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { profile, loading: loadingProfile } = useUserProfile();
  const HAS_PRIVS = {
    canViewInvoices: profile?.can_view_invoices === true,
    canViewMachines: profile?.can_view_machines === true,
    canRequestService: profile?.can_request_service === true,
    canEditDelivery: profile?.can_edit_delivery === true,
    canEditCareSchedule: profile?.can_edit_care_schedule === true,
  };
  const {
    accounts,
    selectedAccount,
    selectedAccountId,
    loadingAccounts: loadingAccount,
    accountError,
  } = useAccountSelection();
  const [machineResult, setMachineResult] = useState<{
    accountId: string;
    machines: LinkedMachine[];
    error: string;
  } | null>(null);
  const [machineId, setMachineId] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [summary, setSummary] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState('');
  const [requestSent, setRequestSent] = useState(false);
  const [invoicesVisible, setInvoicesVisible] = useState(false);
  const [helpModalVisible, setHelpModalVisible] = useState(false);
  const [serviceHistoryVisible, setServiceHistoryVisible] = useState(false);
  const [deliveryScheduleVisible, setDeliveryScheduleVisible] = useState(false);
  const pendingSubmission = useRef<{ fingerprint: string; key: string } | null>(null);

  useEffect(() => {
    if (!HAS_PRIVS.canRequestService || !selectedAccount) return;

    const controller = new AbortController();
    let active = true;

    void Machine.GetAllForAccounts([selectedAccount], controller.signal)
      .then((machines) => {
        if (active) setMachineResult({
          accountId: selectedAccount.account_id,
          machines,
          error: '',
        });
      })
      .catch((error: unknown) => {
        if (active) {
          console.error('Unable to load machines for support request:', error);
          setMachineResult({
            accountId: selectedAccount.account_id,
            machines: [],
            error: 'Unable to load machines for this account. Please try again later.',
          });
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [HAS_PRIVS.canRequestService, selectedAccount]);

  const currentMachineResult = machineResult?.accountId === selectedAccountId
    ? machineResult
    : null;
  const accountMachines = currentMachineResult?.machines ?? [];
  const machines = accountMachines.map(({ machine }) => machine);
  const loadingMachines = Boolean(selectedAccountId && !currentMachineResult);
  const machineError = currentMachineResult?.error ?? '';

  const editDeliveryOrder = (orderNo: number) => {
    if (!HAS_PRIVS.canEditDelivery) return;
    setDeliveryScheduleVisible(false);
    router.push({
      pathname: '/DeliveryScheduleEditor',
      params: {
        account_id: selectedAccountId,
        order_no: String(orderNo),
      },
    });
  };

  const submitRequest = async () => {
    if (!HAS_PRIVS.canRequestService) return;
    const selectedMachine = accountMachines.find(({ machine }) => machine.machine_id === machineId);
    const requestSummary = summary.trim();
    const fullDescription = description.trim();
    if (!selectedMachine || !requestSummary || !fullDescription || submitting) return;

    const requestBody = {
      account_id: selectedMachine.account.account_id,
      site: selectedMachine.machine.location.trim(),
      machine_id: selectedMachine.machine.machine_id,
      ...(contactNumber.trim() ? { phone: contactNumber.trim() } : {}),
      type: 'Support' as const,
      summary: requestSummary,
      description: fullDescription,
    };
    if (!requestBody.site) {
      setSubmissionError('This machine has no site/location recorded, so the request cannot be submitted.');
      return;
    }

    const fingerprint = JSON.stringify(requestBody);
    const key = pendingSubmission.current?.fingerprint === fingerprint
      ? pendingSubmission.current.key
      : createIdempotencyKey();
    pendingSubmission.current = { fingerprint, key };
    setSubmitting(true);
    setSubmissionError('');

    try {
      await Machine.SubmitServiceRequest(requestBody, key);
      pendingSubmission.current = null;
      setSummary('');
      setDescription('');
      setContactNumber('');
      setHelpModalVisible(false);
      setRequestSent(true);
    } catch (error) {
      setSubmissionError(
        'We could not confirm this request. Retry without changing the machine or details to safely check whether it was received.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {requestSent && HAS_PRIVS.canRequestService ? (
        <C.Alert
          tone="success"
          title="Service request sent"
          message="Your support request was submitted as a pending service call."
        />
      ) : null}
      {HAS_PRIVS.canViewInvoices ? (
        <InvoiceHistoryModal visible={invoicesVisible} onClose={() => setInvoicesVisible(false)} />
      ) : null}
      {HAS_PRIVS.canViewMachines ? (
        <ServiceHistoryModal
          visible={serviceHistoryVisible}
          onClose={() => setServiceHistoryVisible(false)}
          scope={{ type: 'account', accountId: selectedAccountId }}
        />
      ) : null}
      {HAS_PRIVS.canEditDelivery ? (
        <DeliveryScheduleModal
          accountId={selectedAccountId}
          visible={deliveryScheduleVisible}
          onClose={() => setDeliveryScheduleVisible(false)}
          onEditOrder={editDeliveryOrder}
        />
      ) : null}
      {HAS_PRIVS.canRequestService ? (
        <SupportRequestModal
          visible={helpModalVisible}
          onClose={() => setHelpModalVisible(false)}
          selectedAccountId={selectedAccountId}
          machines={machines}
          loadingMachines={loadingMachines}
          machineError={machineError}
          loadingAccount={loadingAccount}
          accountError={accountError}
          machineId={machineId}
          onMachineIdChange={(value) => {
            setMachineId(value);
            setSubmissionError('');
          }}
          contactNumber={contactNumber}
          onContactNumberChange={(value) => {
            setContactNumber(value);
            setSubmissionError('');
          }}
          summary={summary}
          onSummaryChange={(value) => {
            setSummary(value);
            setSubmissionError('');
          }}
          description={description}
          onDescriptionChange={(value) => {
            setDescription(value);
            setSubmissionError('');
          }}
          submitting={submitting}
          submissionError={submissionError}
          onSubmit={submitRequest}
        />
      ) : null}
      {loadingProfile ? <C.Loader /> : null}
      {!loadingProfile && !Object.values(HAS_PRIVS).some(Boolean) ? (
        <C.Container contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}>
          <C.Alert
            tone="error"
            title="Support unavailable"
            message="Your account does not have permission to view support and billing."
          />
        </C.Container>
      ) : null}
      {!loadingProfile && Object.values(HAS_PRIVS).some(Boolean) ? (
      <C.Container contentContainerStyle={{ paddingTop: insets.top + 12 }}>
        <View style={styles.stack}>
          <View style={styles.header}>
            <C.Typography text="Support & billing" variant="heading" />
          </View>

          {HAS_PRIVS.canEditCareSchedule ? (
            <CareScheduleCard accountId={selectedAccountId} />
          ) : null}

          {HAS_PRIVS.canEditDelivery || HAS_PRIVS.canViewMachines ? (
          <C.Box title="Account schedules & service calls">
            {loadingAccount ? (
              <C.Loader />
            ) : accountError ? (
              <C.Typography text={accountError} variant="caption" />
            ) : accounts.length === 0 ? (
              <C.Typography text="No linked business accounts were found." variant="caption" />
            ) : (
              <>
                {HAS_PRIVS.canEditDelivery ? (
                  <C.Buttons.Secondary
                    label="View delivery schedule"
                    onPress={() => setDeliveryScheduleVisible(true)}
                  />
                ) : null}
                {HAS_PRIVS.canViewMachines ? (
                  <C.Buttons.Secondary
                    label="View service calls"
                    onPress={() => setServiceHistoryVisible(true)}
                  />
                ) : null}
              </>
            )}
          </C.Box>
          ) : null}

          {HAS_PRIVS.canViewMachines ? (
            <AccountMaintenanceCard selectedAccountId={selectedAccountId} />
          ) : null}

          {HAS_PRIVS.canViewInvoices ? (
            <InvoicesCard onShowInvoices={() => setInvoicesVisible(true)} />
          ) : null}

          {HAS_PRIVS.canRequestService ? (
            <HelpCard
              onAskForHelp={() => {
                setRequestSent(false);
                setSubmissionError('');
                setHelpModalVisible(true);
              }}
            />
          ) : null}
        </View>
      </C.Container>
      ) : null}
    </>
  );
};
