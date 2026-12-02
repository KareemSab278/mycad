import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Account, Machine } from '../../api';
import * as C from '../../components';
import { createIdempotencyKey } from '../../helpers/idempotency';
import type { AccountInfo, LinkedMachine } from '../../types';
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
  const [accounts, setAccounts] = useState<AccountInfo[]>([]);
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [accountError, setAccountError] = useState('');
  const [loadingAccount, setLoadingAccount] = useState(true);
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
    let active = true;

    const loadAccounts = async () => {
      try {
        const accounts = await Account.GetAll();

        if (active) {
          setAccounts(accounts);
          setSelectedAccountId(accounts[0]?.account_id ?? '');
        }
      } catch (error) {
        console.error('Unable to load support accounts:', error);
        if (active) setAccountError('Unable to load your signed-in account details. Please try again later.');
      } finally {
        if (active) setLoadingAccount(false);
      }
    };

    void loadAccounts();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const account = accounts.find((item) => item.account_id === selectedAccountId);
    if (!account) return;

    const controller = new AbortController();
    let active = true;

    void Machine.GetAllForAccounts([account], controller.signal)
      .then((machines) => {
        if (active) setMachineResult({ accountId: account.account_id, machines, error: '' });
      })
      .catch((error: unknown) => {
        if (active) {
          console.error('Unable to load machines for support request:', error);
          setMachineResult({
            accountId: account.account_id,
            machines: [],
            error: 'Unable to load machines for this account. Please try again later.',
          });
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [accounts, selectedAccountId]);

  const currentMachineResult = machineResult?.accountId === selectedAccountId
    ? machineResult
    : null;
  const accountMachines = currentMachineResult?.machines ?? [];
  const machines = accountMachines.map(({ machine }) => machine);
  const loadingMachines = Boolean(selectedAccountId && !currentMachineResult);
  const machineError = currentMachineResult?.error ?? '';

  const changeAccount = (accountId: string) => {
    setSelectedAccountId(accountId);
    setMachineId('');
    setSubmissionError('');
  };

  const editDeliveryOrder = (orderNo: number) => {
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
      {requestSent ? (
        <C.Alert
          tone="success"
          title="Service request sent"
          message="Your support request was submitted as a pending service call."
        />
      ) : null}
      <InvoiceHistoryModal visible={invoicesVisible} onClose={() => setInvoicesVisible(false)} />
      <ServiceHistoryModal
        visible={serviceHistoryVisible}
        onClose={() => setServiceHistoryVisible(false)}
        scope={{ type: 'account', accountId: selectedAccountId }}
      />
      <DeliveryScheduleModal
        accountId={selectedAccountId}
        visible={deliveryScheduleVisible}
        onClose={() => setDeliveryScheduleVisible(false)}
        onEditOrder={editDeliveryOrder}
      />
      <SupportRequestModal
        visible={helpModalVisible}
        onClose={() => setHelpModalVisible(false)}
        accounts={accounts}
        selectedAccountId={selectedAccountId}
        onAccountChange={changeAccount}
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
      <C.Container contentContainerStyle={{ paddingTop: insets.top + 12 }}>
        <View style={styles.stack}>
          <View style={styles.header}>
            <C.Typography text="Support & billing" variant="heading" />
          </View>

          <C.Box title="Select an account">
            {loadingAccount ? (
              <C.Loader />
            ) : accountError ? (
              <C.Typography text={accountError} variant="caption" />
            ) : accounts.length === 0 ? (
              <C.Typography text="No linked business accounts were found." variant="caption" />
            ) : accounts.length > 1 ? (
              <C.Selector
                options={accounts.map((account) => ({
                  label: account.company_name,
                  value: account.account_id,
                }))}
                value={selectedAccountId}
                onValueChange={changeAccount}
              />
            ) : (
              <C.Typography
                text={`${accounts[0].account_id} · ${accounts[0].company_name}`}
                variant="caption"
              />
            )}
          </C.Box>

          <CareScheduleCard accountId={selectedAccountId} />

          <C.Box title="Account schedules & service calls">
            {loadingAccount ? (
              <C.Loader />
            ) : accountError ? (
              <C.Typography text={accountError} variant="caption" />
            ) : accounts.length === 0 ? (
              <C.Typography text="No linked business accounts were found." variant="caption" />
            ) : (
              <>
                <C.Buttons.Secondary
                  label="View delivery schedule"
                  onPress={() => setDeliveryScheduleVisible(true)}
                />
                <C.Buttons.Secondary
                  label="View service calls"
                  onPress={() => setServiceHistoryVisible(true)}
                />
              </>
            )}
          </C.Box>

          <AccountMaintenanceCard
            selectedAccountId={selectedAccountId}
          />

          <InvoicesCard
            onShowInvoices={() => setInvoicesVisible(true)}
          />

          <HelpCard
            onAskForHelp={() => {
              setRequestSent(false);
              setSubmissionError('');
              setHelpModalVisible(true);
            }}
          />
        </View>
      </C.Container>
    </>
  );
};
