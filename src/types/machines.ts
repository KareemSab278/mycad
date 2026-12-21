import type { AccountInfo } from './account';


export type MachinePage = {
  machines: Machine[];
  next_after: string | null;
};

export type DeliverySchedule = {
  machine_number: string;
  account_id: string;
  contact_no: number;
  site_name: string | null;
  route_no: number | null;
  cycle_weeks: number;
  delivery_weekday: string;
  last_scheduled_delivery: string;
  next_delivery: string;
  following_delivery: string;
  third_delivery: string;
};

export type Machine = {
  machine_id: string;
  model_code: string;
  root_model: string | null;
  location: string;
  active_service_call: boolean;
  is_rented: boolean;
  delivery_schedule: DeliverySchedule[];
};

export type MachineMaintenance = {
  machine_id: string;
  date: string | null;
  site: string | null;
  description: string | null;
};

export type MachineMaintenanceResponse = {
  maintenance: MachineMaintenance | null;
  delivery_schedule: DeliverySchedule[];
};

export type MachinePeakHour = {
  day_name: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday';
  hour_no: number;
  total_units: number;
  total_revenue: number;
  avg_units: number;
  avg_revenue: number;
};

export type MachinePeakHourApiRow = {
  day_name?: string;
  hour_no?: number | string;
  total_units?: number | string;
  total_revenue?: number | string;
  avg_units?: number | string;
  avg_revenue?: number | string;
  DAY_NAME?: string;
  HOUR_NO?: number | string;
  TOTAL_UNITS?: number | string;
  TOTAL_REVENUE?: number | string;
  AVG_UNITS?: number | string;
  AVG_REVENUE?: number | string;
};

export type MachinePeakHours = {
  peak_hours: MachinePeakHourApiRow[];
};

export type AccountMaintenanceRecord = {
  machine_id: string;
  date: string | null;
  site: string | null;
  description: string | null;
  summary: string;
  delivery_schedule: DeliverySchedule[];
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