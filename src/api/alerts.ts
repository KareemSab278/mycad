import type * as T from '../types';
import { Api } from './apiMethods';

export const StatusAlerts = {
  GetAll: (signal?: AbortSignal) =>
    Api.Get<T.InAppStatusAlerts>('/in-app-status-alerts', { signal }),
};