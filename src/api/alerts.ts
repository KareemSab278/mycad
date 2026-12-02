// get alerts into type Alerts

import type * as T from '../types';
import { Api } from "./apiMethods";
import { accountPath } from "./paths";

const GetAlerts = async (account: string, signal?: AbortSignal) =>{
    const response = await Api.Get<T.Alerts>(accountPath(account), { signal });
    console.log('Alerts response:', response);
    return response;
}