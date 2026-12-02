import type {
  AccountInfo,
  AccountMaintenanceResponse,
  CustomerServiceScheduleResponse,
  DeliveryScheduleResponse,
  DeliveryScheduleUpdateRequest,
  DeliveryScheduleUpdateResponse,
  ServiceHistoryFilters,
  ServiceHistoryResponse,
} from '../types';
import { Api } from './apiMethods';
import { accountPath, serviceHistoryQuery } from './paths';

const GetAll = (signal?: AbortSignal) => Api.Get<AccountInfo[]>('/accounts', { signal });

// Loads all recent service calls for one account; the API limits results to the last three months.
const GetAllServiceRequests = (
  account: string,
  filters: Omit<ServiceHistoryFilters, 'account'> = {},
  signal?: AbortSignal,
) => 
  Api.Get<ServiceHistoryResponse>(
    `/service-requests${serviceHistoryQuery({
      account,
      status: filters.status,
    })}`,
    { signal },
);

const GetInfo = (account: string, signal?: AbortSignal) =>
  Api.Get<AccountInfo>(accountPath(account), { signal });

// Returns up to 100 recent order documents for an account; see types/orders.ts for the shape.
const GetDeliverySchedule = async (account: string, signal?: AbortSignal) => {
  return await Api.Get<DeliveryScheduleResponse>(`${accountPath(account)}/delivery-schedule`, { signal });
};

const UpdateDeliverySchedule = (
  account: string,
  body: DeliveryScheduleUpdateRequest,
  key: string,
  signal?: AbortSignal,
) => Api.Post<DeliveryScheduleUpdateResponse>(
  `${accountPath(account)}/delivery-schedule`,
  body,
  { key, signal },
);

const GetCustomerServiceSchedule = (
  account: string,
  signal?: AbortSignal,
) => Api.Get<CustomerServiceScheduleResponse>(
  `${accountPath(account)}/customer-service-schedule`,
  { signal },
);

// Requires an account code and returns its latest maintenance row per machine; see types/machines.ts.
const GetMaintenance = (account: string, signal?: AbortSignal) =>
  Api.Get<AccountMaintenanceResponse>(`${accountPath(account)}/maintenance`, { signal });

export const Account = {
  GetAll,
  GetInfo,
  GetAllServiceRequests,
  GetDeliverySchedule,
  UpdateDeliverySchedule,
  GetCustomerServiceSchedule,
  GetMaintenance,
};
