import type { AccountInfo } from './account';


export type MachinePage = {
  machines: Machine[];
  next_after: string | null;
};

export type Machine = {
  name: string;
  account?: string;
  arrangement?: string;
  status?: MachineStatus;
  nextDelivery?: string;
  lastServiced?: string;
  machine_id: string;
  model_code: string;
  location: string;
  root_model: number | string;
  active_service_call: boolean; // 0 or 1
};

export type MachineStatus = 'Online' | 'Service pending' | 'Issue reported' | 'Last serviced';

export type MachineMaintenance = {
  machine_id: string;
  date: string | null;
  site: string | null;
  description: string | null;
};

export type MachineMaintenanceResponse = {
  maintenance: MachineMaintenance | null;
};

export type AccountMaintenanceRecord = {
  machine_id: string;
  date: string | null;
  site: string | null;
  description: string | null;
};

export type AccountMaintenanceResponse = {
  maintenance_records: AccountMaintenanceRecord[];
};

export type ServiceHistoryStatus = 'B' | 'C' | 'D';

export type ServiceHistoryFilters = {
  account?: string;
  status?: ServiceHistoryStatus;
};

export type ServiceHistoryRecord = {
  service_call_id: string;
  account_id: string;
  machine_id: string;
  reported_date: string;
  reported_time: string;
  closed_date: string;
  closed_time: string;
  status: 'Complete' | 'Pending' | 'Cancelled';
  summary: string;
  description: string;
};

export type ServiceHistoryResponse = {
  service_requests: ServiceHistoryRecord[];
};

export type MachineRecord = Machine & Required<Pick<
  Machine,
  'machine_id' | 'account' | 'model_code' | 'arrangement' | 'status' | 'nextDelivery' | 'lastServiced'
>>;

export type ServiceRequestType = 'Maintenance' | 'Support' | 'Refund';

export type MachineServiceRequestTarget = {
  account_id: string;
  site: string;
  machine_id: string;
};

export type MachineServiceRequestInput = MachineServiceRequestTarget & (
  | {
    type: 'Maintenance';
    phone?: string;
    summary: string;
    description: string;
  }
  | {
    type: 'Support';
    phone?: string;
    summary: string;
    description: string;
  }
);

export type MachineRefundRequestInput = MachineServiceRequestTarget & {
  type: 'Refund';
  phone?: string;
  summary: string;
  description: string;
  reason: string;
  purchase_date: string;
  transaction_id?: string;
  additional_details?: string;
};

export type MachineServiceRequestResponse = {
  machine_id: string;
  account_id: string;
  type: ServiceRequestType;
  summary: string;
};

export type LinkedMachine = {
  account: AccountInfo;
  machine: Machine;
};