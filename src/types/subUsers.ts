import type { Scalar } from './api';

export const customerPermissions = [
  'can_view_invoices',
  'can_edit_access_rules',
  'can_view_machines',
  'can_request_service',
  'can_edit_delivery',
  'can_edit_care_schedule',
] as const;

export type CustomerPermission = (typeof customerPermissions)[number];

export type CreateSubUserRequest = {
  email: string;
  firstname?: string;
  lastname?: string;
};

export type AttachSubUserRequest = {
  email: string;
};

export type UpdateSubUserPermissionsRequest =
  Partial<Record<CustomerPermission, boolean>>;

export type CreateSubUserResult = {
  saved: true;
  user_id: number;
  email_submitted: boolean;
};

export type SubUserResult = {
  saved: true;
  user_id: number;
};

export type InvitationResult = {
  user_id: number;
  email_submitted: boolean;
};

export type SubUserId = Scalar;

export type ManagedSubUser = {
  user_id: SubUserId;
  email: string;
  firstname: string;
  lastname: string;
  status: 'active' | 'removed';
  permissions: Record<CustomerPermission, boolean>;
};

export type ManagedSubUsersResult = {
  users: ManagedSubUser[];
};
