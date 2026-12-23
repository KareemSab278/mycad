
import type { AppMode } from './app-mode';
import type { Scalar } from './api';

export type ProfileFlag = boolean | 0 | 1 | '0' | '1';
export type ProfileFlagKey =
  | 'is_account_admin'
  | 'is_sub_account'
  | 'can_view_invoices'
  | 'can_edit_access_rules'
  | 'can_view_machines'
  | 'can_request_service'
  | 'can_edit_delivery'
  | 'can_edit_care_schedule';

export type LoginCredentials = {
  email: string;
  password: string;
};

export type Profile = {
  mode: AppMode;
  user_id: Scalar | null;
  staff_user_id?: Scalar;
  employee_id?: Scalar;
  engineer_id?: Scalar;
  firstname: string;
  lastname: string;
  email: string;
  is_account_admin: boolean;
  is_sub_account: boolean;
  can_view_invoices: boolean;
  can_edit_access_rules: boolean;
  can_view_machines: boolean;
  can_request_service: boolean;
  can_edit_delivery: boolean;
  can_edit_care_schedule: boolean;
};

export type CustomerProfilePayload = Omit<
  Profile,
  'mode' | 'staff_user_id' | 'employee_id' | 'engineer_id' | ProfileFlagKey
> & {
  mode: 'customer';
  user_id: Scalar;
  engineer_id: Scalar;
} &
  Record<ProfileFlagKey, ProfileFlag>;

export type EngineerProfilePayload = {
  mode: 'engineer';
  user_id: null;
  staff_user_id: Scalar;
  employee_id: Scalar;
  engineer_id: Scalar;
  firstname: string;
  lastname: string;
  email: string;
};

export type ProfilePayload = CustomerProfilePayload | EngineerProfilePayload;

export type CustomerSearchProfilePayload = Omit<
  CustomerProfilePayload,
  'mode' | 'engineer_id'
> & {
  mode?: 'customer';
  engineer_id?: Scalar;
};

export type UserSearchResponse = {
  data: CustomerSearchProfilePayload;
  meta: {
    request_id: string;
  };
};

export type LoginSession = {
  access_token: string;
  token_type: 'Bearer';
  expires_in: number;
  user: ProfilePayload;
};