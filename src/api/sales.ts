import type { AccountSales, MachineSales, Scalar } from '../types';
import { Api } from './apiMethods';
import { accountPath, machineId } from './paths';

const GetAccountSales = (account: string, signal?: AbortSignal) =>
  Api.Get<AccountSales>(`${accountPath(account)}/sales`, { signal });

const GetMachineSales = (machine: Scalar, signal?: AbortSignal) =>
  Api.Get<MachineSales>(`/machines/${machineId(machine)}/sales`, { signal });

export const Sales = {
  GetAccountSales,
  GetMachineSales,
};
