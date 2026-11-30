import type { LinkedMachine, ServiceRequestType } from '../../../types';

export type RequestType = ServiceRequestType;
export type AccountMachine = LinkedMachine;

export const getMachineKey = ({ account, machine }: AccountMachine) =>
  `${account.account_id}:${machine.machine_id}`;
