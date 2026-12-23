import * as LS from '../storage';
import type { AppMode, LoginSession, Profile } from '../types';
import type { UnauthorizedHandler } from './apiMethods';
import { normalizeProfile } from './user';
import {
  Api,
  createApiError,
  isApiError,
  isValidToken,
  setUnauthorizedHandler,
} from './apiMethods';

const clearCredentials = async () => {
  await LS.Creds.removeToken();
  await LS.Creds.remove();
};

const logLoginResponse = (response: unknown) => {
  if (!__DEV__) return;

  if (response !== null && typeof response === 'object' && !Array.isArray(response)) {
    const responseFields = response as Record<string, unknown>;
    const token = responseFields.access_token;
    console.log('Engineer login response (access_token redacted):', {
      ...responseFields,
      access_token: typeof token === 'string'
        ? { redacted: true, prefix: token.split('.')[0] ?? '', length: token.length }
        : token,
    });
    return;
  }

  console.log('Engineer login response:', response);
};

export const Auth = {
  LogIn: async (
    email: string,
    password: string,
    mode?: AppMode,
    signal?: AbortSignal,
  ): Promise<Profile> => {
    const session = await Api.Post<LoginSession>(
      '/auth/login',
      { email, password, ...(mode ? { mode } : {}) },
      { authenticated: false, signal },
    );

    const responseUser = session !== null && typeof session === 'object'
      ? session.user
      : undefined;
    if (mode === 'engineer' || responseUser?.mode === 'engineer' || !responseUser?.mode) {
      logLoginResponse(session);
    }

    if (
      session === null ||
      typeof session !== 'object' ||
      session.token_type !== 'Bearer' ||
      !isValidToken(session.access_token) ||
      session.user === null ||
      typeof session.user !== 'object'
    ) {
      throw createApiError(502, 'The API did not return a valid session.', '/auth/login');
    }

    const user = normalizeProfile(session.user);
    await LS.Creds.saveToken(session.access_token);
    if (await LS.Creds.getToken() !== session.access_token) {
      throw new Error('Could not save your session. Please try again.');
    }
    return user;
  },

  CheckToken: async (signal?: AbortSignal): Promise<boolean> => {
    const token = await LS.Creds.getToken();
    if (!isValidToken(token)) {
      await clearCredentials();
      return false;
    }

    try {
      normalizeProfile(await Api.Get<LoginSession['user']>('/me', { signal }));
      return true;
    } catch (error) {
      if (isApiError(error) && error.status === 401) {
        await clearCredentials();
        return false;
      }
      throw error;
    }
  },

  LogOut: async () => clearCredentials(),

  SetUnauthorizedHandler: (handler: UnauthorizedHandler | null) => setUnauthorizedHandler(handler),
};
