import type { Scalar } from './api';

export type EngineerCallListType = 1 | 2 | 3 | 4 | 99;

export type EngineerCallCounts = {
  calls_nonpart: number | string;
  calls_parts: number | string;
  all_calls: number | string;
  outstanding_calls: number | string;
};

export type EngineerCallListQuery = {
  engineerId: Scalar;
  listType: EngineerCallListType;
};

export type EngineerCallSummary = {
  call_id: Scalar;
  call_label?: string;
  call_label2?: string;
  machine_id: Scalar;
  site_name?: string;
  lat?: number | string;
  lon?: number | string;
  located?: boolean | number | string;
  fault_desc?: string;
  engineer?: string;
};

export type EngineerCallListResponse = {
  calls: EngineerCallSummary[];
};

export type EngineerMachineSummary = {
  machine_id: Scalar;
  lookup?: string;
  account_id?: Scalar;
  location?: string;
  model_name?: string;
};

export type EngineerMachineListResponse = {
  machines: EngineerMachineSummary[];
};

export type EngineerVisit = {
  enname?: string;
  sbatno?: Scalar;
  visit_times?: string;
  sbardt?: string;
  sbartm?: string;
  sbnarr?: string;
};

export type EngineerVisitListResponse = {
  visits: EngineerVisit[];
};

export type EngineerFault = {
  fccode: Scalar;
  fcdesc?: string;
  fddesc?: string;
  fcpyid?: Scalar;
};

export type EngineerFaultListResponse = {
  faults: EngineerFault[];
};

export type CreateEngineerCallInput = {
  machine: Scalar;
  type: 'P' | 'R';
  notes: string;
  engineerId: Scalar;
  filterCode: string;
};

export type CreateEngineerCallResponse = {
  status: number;
  type?: 'P' | 'R' | string;
  new_call_id?: Scalar;
};

export type ProcessEngineerCallInput =
  | { call_id: Scalar; eng_id: Scalar; sub_action: 'take_call' }
  | { call_id: Scalar; eng_id: Scalar; sub_action: 'check_status' }
  | {
      call_id: Scalar;
      eng_id: Scalar;
      visit_id: Scalar;
      sub_action: 'update_call';
      eng_notes: string;
      parts_req: boolean;
      parts_fitted: boolean;
      filter_fitted: boolean;
      tech_mon: boolean;
      filter_code: string;
    }
  | {
      call_id: Scalar;
      eng_id: Scalar;
      visit_id: Scalar;
      sub_action: 'close_call';
      eng_notes: string;
      parts_fitted: boolean;
      fault_code: Scalar;
      fault_desc: string;
      filter_fitted: boolean;
      filter_code: string;
    };

export type ProcessEngineerCallResponse = {
  response_code?: number;
  system_message?: string;
  open_call?: Scalar;
  visit_id?: Scalar;
  filter_call_id?: Scalar;
};
