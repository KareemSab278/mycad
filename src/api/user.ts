
import { Api } from './apiMethods';
import type { Profile } from '../types';

const GetInfo = (signal?: AbortSignal) => Api.Get<Profile>('/me', { signal });

const Search = (email: string, signal?: AbortSignal) =>
  Api.Get<Profile>(`/users/search?email=${encodeURIComponent(email)}`, { signal });

export const User = { GetInfo, Search };