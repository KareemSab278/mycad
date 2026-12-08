
import { Api } from './apiMethods';
import type { Profile, ProfilePayload } from '../types';

const normalizeFlag = (value: unknown) => {
  if (value === true || value === 1 || value === '1') return true;
  if (value === false || value === 0 || value === '0') return false;
  throw new Error('The API returned an invalid user permission value.');
};

export const normalizeProfile = (payload: ProfilePayload): Profile => ({
  user_id: payload.user_id,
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
});

const GetInfo = async (signal?: AbortSignal) =>
  normalizeProfile(await Api.Get<ProfilePayload>('/me', { signal }));

const Search = async (email: string, signal?: AbortSignal) =>
  normalizeProfile(await Api.Get<ProfilePayload>(
    `/users/search?email=${encodeURIComponent(email)}`,
    { signal },
  ));

export const User = { GetInfo, Search };