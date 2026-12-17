import type { AccountSales, DateRange, MachineSales, Scalar } from '../types';
import { Api } from './apiMethods';
import { accountPath, dateRangeQuery, machineId } from './paths';

const GetAccountSales = (account: string, range?: DateRange, signal?: AbortSignal) =>
  Api.Get<AccountSales>(`${accountPath(account)}/sales${dateRangeQuery(range)}`, { signal });

const GetMachineSales = (machine: Scalar, range?: DateRange, signal?: AbortSignal) =>
  Api.Get<MachineSales>(`/machines/${machineId(machine)}/sales${dateRangeQuery(range)}`, { signal });

export const Sales = {
  GetAccountSales,
  GetMachineSales,
};
