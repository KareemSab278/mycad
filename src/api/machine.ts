
import type {
  AccountInfo,
  DateRange,
  LinkedMachine,
  MachineMaintenanceResponse,
  MachinePage,
  MachinePeakHours,
  MachineRefundRequestInput,
  MachineServiceRequestInput,
  MachineServiceRequestResponse,
  Scalar,
  ServiceHistoryFilters,
  ServiceHistoryResponse,
} from '../types';
import { Api } from './apiMethods';
import { accountCode, accountPath, dateRangeQuery, machineId, serviceHistoryQuery } from './paths';

const dev = process.env.NODE_ENV === 'development';

const GetAll = async (account: string, after?: string, signal?: AbortSignal) => {
  const query = after ? `?after=${encodeURIComponent(after)}` : '';
  const response = await Api.Get<MachinePage>(`${accountPath(account)}/machines${query}`, { signal });
  // if (dev) console.log(
  //   'Machines delivery schedule response:', {
  //   machine_id: response?.machines?.map(m => m.machine_id),
  //   delivery_schedule: response?.machines?.map(m => m.delivery_schedule)
  // });
  return response;
};

const GetAllForAccounts = async (accounts: AccountInfo[], signal?: AbortSignal): Promise<LinkedMachine[]> => {
  const linkedMachines: LinkedMachine[] = [];

  for (const account of accounts) {
    let after: string | undefined;
    const seenCursors = new Set<string>();

    do {
      const page = await GetAll(account.account_id, after, signal);
      linkedMachines.push(...page.machines.map((machine) => ({ account, machine })));

      after = page.next_after ?? undefined;
      if (after && seenCursors.has(after)) {
        throw new Error('The API returned a repeated machine pagination cursor.');
      }
      if (after) seenCursors.add(after);
    } while (after);
  }
  return linkedMachines;
};

// Requires a machine ID and returns its maintenance history; see types/machines.ts for the shape.
const GetMaintenance = (machine: Scalar, signal?: AbortSignal) =>
  Api.Get<MachineMaintenanceResponse>(`/machines/${machineId(machine)}/maintenance`, { signal });

const GetPeakHours = (machine: Scalar, range?: DateRange, signal?: AbortSignal) =>
  Api.Get<MachinePeakHours>(
    `/machines/${machineId(machine)}/peak-hours${dateRangeQuery(range)}`,
    { signal },
  );

const SubmitServiceRequest = (
  body: MachineServiceRequestInput | MachineRefundRequestInput,
  key: string,
  signal?: AbortSignal,
) => {
  accountCode(body.account_id);
  if (!body.site.trim()) throw new Error('A site is required to submit a service request.');
  const { phone, ...requestFields } = body;
  const requestBody = phone?.trim()
    ? { ...requestFields, phone: phone.trim() }
    : requestFields;

  return Api.Post<MachineServiceRequestResponse>(
    `/machines/${machineId(body.machine_id)}/service-requests`,
    requestBody,
    { key, signal },
  );
};

// Loads recent service calls for a machine; the API limits results to the last three months.
const GetServiceRequests = (
  machine: Scalar,
  filters: ServiceHistoryFilters = {},
  signal?: AbortSignal,
) =>
  Api.Get<ServiceHistoryResponse>(
    `/machines/${machineId(machine)}/service-requests${serviceHistoryQuery(filters)}`,
    { signal },
  );

export const Machine = {
  GetAll,
  GetAllForAccounts,
  GetMaintenance,
  GetPeakHours,
  SubmitServiceRequest,
  GetServiceRequests,
};