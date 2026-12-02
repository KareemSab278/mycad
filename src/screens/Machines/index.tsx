import { Link, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Account, Machine } from '../../api';
import * as C from '../../components';
import { createIdempotencyKey } from '../../helpers/idempotency';
import { useTheme } from '../../hooks/use-theme';
import type {
  MachineRefundRequestInput,
  MachineServiceRequestInput,
  ServiceHistoryRecord,
} from '../../types';
import type { AccountMachine, RequestType } from './Components';
import {
  getMachineKey,
  MachineDetailsCard,
  MachineGrid,
  MachineRequestModal,
  ServiceRequestsCard,
} from './Components';
import { MachineFilters } from './Components/MachineFilters';
import { Helper as H } from './helpers';
import { styles } from './styles';

type MachineSelection = {
  accountId: string;
  machineId: string;
};

type MachinesProps = {
  machineSelection?: MachineSelection | null;
};

export const Machines = ({ machineSelection }: MachinesProps) => {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const {
    account_id: routeAccountId,
    machine_id: routeMachineId,
  } = useLocalSearchParams<{ account_id?: string | string[]; machine_id?: string | string[] }>();
  const requestedAccountId = machineSelection?.accountId
    ?? (Array.isArray(routeAccountId) ? routeAccountId[0] : routeAccountId);
  const requestedMachineId = machineSelection?.machineId
    ?? (Array.isArray(routeMachineId) ? routeMachineId[0] : routeMachineId);
  const [machines, setMachines] = useState<AccountMachine[]>([]);
  const [selectedAccount, setSelectedAccount] = useState('');
  const [selectedModel, setSelectedModel] = useState('');
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [activeMachineId, setActiveMachineId] = useState('');
  const [requestMachineId, setRequestMachineId] = useState('');
  const [requestType, setRequestType] = useState<RequestType>('Maintenance');
  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [requestHistory, setRequestHistory] = useState<{
    key: string;
    requests: ServiceHistoryRecord[];
    error: string;
  } | null>(null);
  const [requestsReloadCount, setRequestsReloadCount] = useState(0);
  const [summary, setSummary] = useState('');
  const [description, setDescription] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [reason, setReason] = useState('');
  const [purchaseDate, setPurchaseDate] = useState<Date | null>(null);
  const [transactionId, setTransactionId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState('');
  const [loading, setLoading] = useState(true);
  const [accountError, setAccountError] = useState('');
  const pendingSubmission = useRef<{
    fingerprint: string;
    key: string;
    machineKey: string;
    type: RequestType;
  } | null>(null);

  const setScrollRef = (scrollView: ComponentRef<typeof ScrollView> | null) => {
    scrollRef.current = scrollView;
  };

  useEffect(() => {
    let active = true;

    const loadMachines = async () => {
      try {
        const accounts = await Account.GetAll();
        const matchingAccounts = requestedAccountId
          ? accounts.filter((account) => account.account_id === requestedAccountId)
          : accounts;
        const accountMachines = await Machine.GetAllForAccounts(matchingAccounts);

        if (active) {
          setMachines(accountMachines);
          const requestedMachine = accountMachines.find((entry) =>
            entry.machine.machine_id === requestedMachineId,
          ) ?? accountMachines[0];
          const requestedMachineKey = requestedMachine ? getMachineKey(requestedMachine) : '';
          setActiveMachineId(requestedMachineKey);
          setRequestMachineId(requestedMachineKey);
        }
      } catch (error) {
        console.error('Unable to load installed machine data:', error);
        if (active) setAccountError('Unable to load your machines. Please try again later.');
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadMachines();
    return () => {
      active = false;
    };
  }, [requestedAccountId, requestedMachineId]);

  const activeMachine = machines.find((entry) => getMachineKey(entry) === activeMachineId) ?? machines[0];
  const requestMachine = machines.find((entry) => getMachineKey(entry) === requestMachineId) ?? activeMachine;
  const showFilters = machines.length > 9;
  const modelFilters = [...new Set(machines.map(({ machine }) => machine.model_code.trim() || 'Unknown model'))]
    .sort((first, second) => first.localeCompare(second));
  const machineKey = activeMachine ? getMachineKey(activeMachine) : undefined;
  const historyMachineId = activeMachine?.machine.machine_id;
  const historyAccountId = activeMachine?.account.account_id;
  const historyKey = historyMachineId && historyAccountId
    ? `${historyAccountId}:${historyMachineId}:${requestsReloadCount}`
    : '';
  const currentHistory = requestHistory?.key === historyKey ? requestHistory : null;
  const requests = currentHistory?.requests ?? [];
  const hasPendingServiceCall = requests.some(({ status }) => status === 'Pending');
  const pendingServiceMachineKey = hasPendingServiceCall ? machineKey : undefined;
  const requestsLoading = Boolean(historyKey && !currentHistory);
  const requestsError = currentHistory?.error ?? '';
  const refundDetailsValid = requestType !== 'Refund' || (
    reason.trim() !== '' && purchaseDate !== null
  );

  useEffect(() => {
    if (!historyMachineId || !historyAccountId) {
      return;
    }

    const controller = new AbortController();
    let active = true;

    void Machine.GetServiceRequests(
      historyMachineId,
      { account: historyAccountId },
      controller.signal,
    )
      .then(({ service_requests }) => {
        if (active) {
          setRequestHistory({
            key: historyKey,
            requests: service_requests,
            error: '',
          });
        }
      })
      .catch((error: unknown) => {
        if (active) {
          console.error('Unable to load machine service-request history:', error);
          setRequestHistory({
            key: historyKey,
            requests: [],
            error: 'Unable to load service-request history. Please try again later.',
          });
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [historyAccountId, historyKey, historyMachineId]);

  const openRequest = (type: RequestType, machineId: string) => {
    const samePendingRequest = pendingSubmission.current?.machineKey === machineId
      && pendingSubmission.current.type === type;
    setRequestType(type);
    setRequestMachineId(machineId);
    if (!samePendingRequest) {
      setSummary('');
      setDescription('');
      setContactNumber('');
      setReason('');
      setPurchaseDate(null);
      setTransactionId('');
      pendingSubmission.current = null;
    }
    setSubmissionError('');
    setRequestModalOpen(true);
  };

  const submitRequest = async () => {
    if (submitting || !requestMachine) return;

    const requestTarget = {
      account_id: requestMachine.account.account_id,
      site: requestMachine.machine.location.trim(),
      machine_id: requestMachine.machine.machine_id,
      ...(contactNumber.trim() ? { phone: contactNumber.trim() } : {}),
    };

    if (!requestTarget.site) {
      setSubmissionError('This machine has no site/location recorded, so the request cannot be submitted.');
      return;
    }
    const requestBody: MachineRefundRequestInput | MachineServiceRequestInput =
      requestType === 'Refund'
        ? {
          ...requestTarget,
          type: 'Refund',
          summary: reason.trim(),
          description: [
            `Reason: ${reason.trim()}`,
            purchaseDate ? `Purchase date: ${H.formatPurchaseDate(purchaseDate)}` : '',
            transactionId.trim() ? `Transaction ID: ${transactionId.trim()}` : '',
            summary.trim() ? `Additional details: ${summary.trim()}` : '',
          ].filter(Boolean).join('\n'),
          reason: reason.trim(),
          purchase_date: purchaseDate ? H.formatPurchaseDate(purchaseDate) : '',
          ...(transactionId.trim() ? { transaction_id: transactionId.trim() } : {}),
          ...(summary.trim() ? { additional_details: summary.trim() } : {}),
        }
        : {
          ...requestTarget,
          type: requestType,
          summary: summary.trim(),
          description: description.trim(),
        };

    if (
      (requestType === 'Refund' && (!reason.trim() || !purchaseDate)) ||
      (requestType !== 'Refund' && (!summary.trim() || !description.trim()))
    ) return;

    const fingerprint = JSON.stringify({
      machine_id: requestMachine.machine.machine_id,
      body: requestBody,
    });
    const previousSubmission = pendingSubmission.current;
    const key = previousSubmission?.fingerprint === fingerprint
      ? previousSubmission.key
      : createIdempotencyKey();
    pendingSubmission.current = {
      fingerprint,
      key,
      machineKey: getMachineKey(requestMachine),
      type: requestType,
    };
    setSubmitting(true);
    setSubmissionError('');

    try {
      await Machine.SubmitServiceRequest(requestBody, key);

      pendingSubmission.current = null;
      setSummary('');
      setDescription('');
      setContactNumber('');
      setReason('');
      setPurchaseDate(null);
      setTransactionId('');
      setRequestModalOpen(false);
      setRequestsReloadCount((current) => current + 1);
    } catch (error) {
      setSubmissionError(
        'We could not confirm this request. Retry without changing the details to safely check whether it was received.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <C.Loader />;

  return (
    <>
      <C.Container scrollViewRef={setScrollRef} contentContainerStyle={{
        paddingTop: insets.top + 12,
      }}>
        <View style={styles.page}>
          <View style={styles.header}>
            <C.Typography text="Your machines" variant="heading" />
          </View>



          {accountError ? (
            <C.Alert tone="error" title="Machines unavailable" message={accountError} />
          ) : machines.length === 0 ? (
            <C.Typography text="No installed machines are available for this account." variant="caption" />
          ) : (
            <>
              <MachineFilters
                showFilters={showFilters}
                machines={machines}
                selectedAccount={selectedAccount}
                setSelectedAccount={setSelectedAccount}
                modelFilters={modelFilters}
                selectedModel={selectedModel}
                setSelectedModel={setSelectedModel}
              />

              {activeMachine ? (
                <>
                  <Link href={`/Machines#${getMachineKey(activeMachine)}`} asChild>
                    <MachineDetailsCard
                      entry={activeMachine}
                      onRequest={openRequest}
                      hasActiveServiceCall={
                        Boolean(activeMachine.machine.active_service_call)
                        || hasPendingServiceCall
                      }
                    />
                  </Link>
                </>
              ) : null}

              {activeMachine ? (
                <>
                  <ServiceRequestsCard
                    machineId={activeMachine.machine.machine_id}
                    requests={requests}
                    borderColor={theme.border}
                    loading={requestsLoading}
                    error={requestsError}
                  />
                </>
              ) : null}

              
              <MachineGrid
                machines={machines}
                selectedMachineKey={machineKey}
                selectedAccount={selectedAccount}
                selectedModel={selectedModel}
                pendingServiceMachineKey={pendingServiceMachineKey}
                onMachinePress={(entry) => {
                  setActiveMachineId(getMachineKey(entry));
                  scrollRef.current?.scrollTo({ y: 0, animated: true, })
                }}
              />

            </>
          )}
        </View>
      </C.Container>

      <MachineRequestModal
        visible={requestModalOpen && Boolean(requestMachine)}
        onClose={() => setRequestModalOpen(false)}
        requestMachine={requestMachine}
        requestType={requestType}
        purchaseDate={purchaseDate}
        onPurchaseDateChange={setPurchaseDate}
        reason={reason}
        onReasonChange={setReason}
        contactNumber={contactNumber}
        onContactNumberChange={setContactNumber}
        transactionId={transactionId}
        onTransactionIdChange={setTransactionId}
        summary={summary}
        onSummaryChange={setSummary}
        description={description}
        onDescriptionChange={setDescription}
        refundDetailsValid={refundDetailsValid}
        submitting={submitting}
        submissionError={submissionError}
        onSubmit={submitRequest}
      />
    </>
  );
};
