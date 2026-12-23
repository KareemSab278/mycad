import type {
  CreateEngineerCallInput,
  CreateEngineerCallResponse,
  EngineerCallCounts,
  EngineerCallListQuery,
  EngineerCallListResponse,
  EngineerFaultListResponse,
  EngineerMachineListResponse,
  EngineerVisitListResponse,
  ProcessEngineerCallInput,
  ProcessEngineerCallResponse,
  Scalar,
} from '../types';

const notImplemented = async <T>(operation: string): Promise<T> => {
  throw new Error(`Engineer API operation "${operation}" has not been implemented.`);
};

export const Engineer = {
  GetCallCounts: (_engineerId: Scalar): Promise<EngineerCallCounts> =>
    notImplemented('service/get_call_counts'),
  ListCalls: (_query: EngineerCallListQuery): Promise<EngineerCallListResponse> =>
    notImplemented('service/about_calls'),
  ListMachines: (_query?: string): Promise<EngineerMachineListResponse> =>
    notImplemented('service/get_machines'),
  GetVisits: (_callId: Scalar): Promise<EngineerVisitListResponse> =>
    notImplemented('service/get_visits'),
  GetFaults: (): Promise<EngineerFaultListResponse> =>
    notImplemented('service/get_fault_list'),
  ProcessCall: (_input: ProcessEngineerCallInput): Promise<ProcessEngineerCallResponse> =>
    notImplemented('service/process_call'),
  CreateCall: (_input: CreateEngineerCallInput): Promise<CreateEngineerCallResponse> =>
    notImplemented('service/createCall'),
};
