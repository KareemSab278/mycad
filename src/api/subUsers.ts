import { createIdempotencyKey } from '../helpers/idempotency';
import type {
  AppendSubUserRequest,
  CreateSubUserRequest,
  CreateSubUserResult,
  InvitationResult,
  ManagedSubUsersResult,
  SubUserId,
  SubUserResult,
  UpdateSubUserPermissionsRequest,
} from '../types';
import { customerPermissions } from '../types/subUsers';
import { Api } from './apiMethods';

const Create = (
  body: CreateSubUserRequest,
  key = createIdempotencyKey(),
) =>
  Api.Post<CreateSubUserResult>('/sub-users', body, { key });

const Append = (
  body: AppendSubUserRequest,
  key = createIdempotencyKey(),
) => {
  console.log('Appending sub-user with body:', body);
  return Api.Post<SubUserResult>('/sub-users/append', body, { key });
};

const GetAll = (signal?: AbortSignal) =>
  Api.Get<ManagedSubUsersResult>('/sub-users', { signal });

const UpdatePermissions = (
  userId: SubUserId,
  body: UpdateSubUserPermissionsRequest,
  key = createIdempotencyKey(),
) => {
  const fields = Object.keys(body);
  const allowedFields = new Set<string>(customerPermissions);
  if (
    fields.length === 0 ||
    fields.some((field) => !allowedFields.has(field)) ||
    Object.values(body).some((value) => typeof value !== 'boolean')
  ) {
    throw new Error('Provide at least one valid customer permission.');
  }

  return Api.Patch<SubUserResult>(
    `/sub-users/${encodeURIComponent(String(userId))}/permissions`,
    body,
    { key },
  );
};

const ResendInvitation = (
  userId: SubUserId,
  key = createIdempotencyKey(),
) =>
  Api.Post<InvitationResult>(
    `/sub-users/${encodeURIComponent(String(userId))}/invitation`,
    {},
    { key },
  );

const Remove = (
  userId: SubUserId,
  key = createIdempotencyKey(),
) =>
  Api.Delete<SubUserResult>(
    `/sub-users/${encodeURIComponent(String(userId))}`,
    {},
    { key },
  );

export const SubUsers = {
  GetAll,
  Create,
  Append,
  UpdatePermissions,
  ResendInvitation,
  Remove,
};
