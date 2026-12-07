
import type { Scalar } from './api';

export type LoginCredentials = {
  email: string;
  password: string;
};

export type Profile = {
  user_id: Scalar;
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

export type UserSearchResponse = {
  data: Profile;
  meta: {
    request_id: string;
  };
};

export type LoginSession = {
  access_token: string;
  token_type: 'Bearer';
  expires_in: number;
  user: Profile;
};