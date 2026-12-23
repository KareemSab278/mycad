
import { Api } from './apiMethods';
import type {
  CustomerSearchProfilePayload,
  Profile,
  ProfilePayload,
  Scalar,
} from '../types';

const isScalar = (value: unknown): value is Scalar =>
  typeof value === 'string' || typeof value === 'number';

const normalizeFlag = (value: unknown) => {
  if (value === true || value === 1 || value === '1') return true;
  if (value === false || value === 0 || value === '0') return false;
  throw new Error('The API returned an invalid user permission value.');
};

export const normalizeProfile = (payload: ProfilePayload): Profile => {
  if (
    payload === null ||
    typeof payload !== 'object' ||
    (payload.mode !== 'customer' && payload.mode !== 'engineer') ||
    typeof payload.email !== 'string' ||
    typeof payload.firstname !== 'string' ||
    typeof payload.lastname !== 'string'
  ) {
    throw new Error('The API returned an invalid user profile.');
  }

  if (payload.mode === 'engineer') {
    if (
      payload.user_id !== null ||
      !isScalar(payload.staff_user_id) ||
      !isScalar(payload.employee_id) ||
      !isScalar(payload.engineer_id)
    ) {
      throw new Error('The API returned an invalid engineer profile.');
    }

    return {
      mode: payload.mode,
      user_id: null,
      staff_user_id: payload.staff_user_id,
      employee_id: payload.employee_id,
      engineer_id: payload.engineer_id,
      firstname: payload.firstname,
      lastname: payload.lastname,
      email: payload.email,
      is_account_admin: false,
      is_sub_account: false,
      can_view_invoices: false,
      can_edit_access_rules: false,
      can_view_machines: false,
      can_request_service: false,
      can_edit_delivery: false,
      can_edit_care_schedule: false,
    };
  }

  if (!isScalar(payload.user_id) || !isScalar(payload.engineer_id)) {
    throw new Error('The API returned an invalid customer profile.');
  }

  return {
    mode: payload.mode,
    user_id: payload.user_id,
    engineer_id: payload.engineer_id,
    firstname: payload.firstname,
    lastname: payload.lastname,
    email: payload.email,
    is_account_admin: normalizeFlag(payload.is_account_admin),
    is_sub_account: normalizeFlag(payload.is_sub_account),
    can_view_invoices: normalizeFlag(payload.can_view_invoices),
    can_edit_access_rules: normalizeFlag(payload.can_edit_access_rules),
    can_view_machines: normalizeFlag(payload.can_view_machines),
    can_request_service: normalizeFlag(payload.can_request_service),
    can_edit_delivery: normalizeFlag(payload.can_edit_delivery),
    can_edit_care_schedule: normalizeFlag(payload.can_edit_care_schedule),
  };
};

const normalizeSearchProfile = (payload: CustomerSearchProfilePayload): Profile =>
  normalizeProfile({
    ...payload,
    mode: 'customer',
    engineer_id: payload.engineer_id ?? 0,
  });

const GetInfo = async (signal?: AbortSignal) =>
  normalizeProfile(await Api.Get<ProfilePayload>('/me', { signal }));

const Search = async (email: string, signal?: AbortSignal) =>
  normalizeSearchProfile(await Api.Get<CustomerSearchProfilePayload>(
    `/users/search?email=${encodeURIComponent(email)}`,
    { signal },
  ));

export const User = { GetInfo, Search };