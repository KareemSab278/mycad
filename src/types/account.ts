import type { CareScheduleItem, Site } from './site';

export type AccountInfo = {
  account_id: string;
  company_name: string;
  address1: string;
  address2: string;
  town: string;
  county: string;
  postcode: string;
};

export type CustomerServiceContactType = 'Phone' | 'Email' | 'Visit';

export type CustomerServiceSchedule = {
  account_no: string;
  customer_name: string;
  profile_name: string;
  last_completed_at: string | null;
  last_completed_type: CustomerServiceContactType | null;
  next_1_date: string | null;
  next_1_type: CustomerServiceContactType | null;
  next_2_date: string | null;
  next_2_type: CustomerServiceContactType | null;
  next_3_date: string | null;
  next_3_type: CustomerServiceContactType | null;
};

export type CustomerServiceScheduleResponse = {
  customer_service_schedule: CustomerServiceSchedule[];
};

export type BusinessAccount = {
  name: string;
  setup_required: boolean | 0 | 1;
  sites: Site[];
  careSchedule?: CareScheduleItem[];
};
