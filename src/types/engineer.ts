import type { Scalar } from './api';

export type EngineerCallListType = 1 | 2 | 3 | 4 | 5 | 99;

export type EngineerCallCounts = {
  calls_nonpart: number | string;
  calls_parts: number | string;
  all_calls: number | string;
  outstanding_calls: number | string;
  prev: number | string;
  qrcode_calls: number | string;
  inbox_calls: number | string;
};

export type EngineerCallListQuery = {
  listType: EngineerCallListType;
  engineerId: Scalar;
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
  [field: string]: unknown;
};

export type EngineerCallListResponse = {
  calls: EngineerCallSummary[];
};

export type EngineerMachineSummary = {
  machine_id: Scalar;
  lookup?: string;
  account_id?: Scalar;
  location?: string;
  postcode?: string;
  root_model?: string;
  model_name?: string;
  model_type?: Scalar;
  located?: string;
  main_tele?: string;
  serial_no?: string;
  marout?: Scalar;
  coin_unit?: Scalar;
  coin_unit_desc?: string;
  operator?: string;
  latitude?: number | string;
  longitude?: number | string;
  card_reader_id?: Scalar;
  card_reader_model?: Scalar;
  [field: string]: unknown;
};

export type EngineerMachineListResponse = {
  status?: number;
  system_message?: string;
  machines: EngineerMachineSummary[];
};

export type EngineerMachineDetailsResponse = {
  status: number;
  system_message?: string;
  info: EngineerApiRecord | null;
  meters: EngineerApiRecord[];
  stock: EngineerApiRecord[];
};

export type EngineerVisit = {
  enname?: string;
  sbatno?: Scalar;
  visit_times?: string;
  sbardt?: string;
  sbartm?: string;
  sbnarr?: string;
  [field: string]: unknown;
};

export type EngineerVisitListResponse = {
  visits: EngineerVisit[];
};

export type EngineerFault = {
  fccode: Scalar;
  fcdesc?: string;
  fddesc?: string;
  fcpyid?: Scalar;
  [field: string]: unknown;
};

export type EngineerFaultListResponse = {
  status: number;
  system_message?: string;
  faults: EngineerFault[];
};

export type EngineerApiRecord = Record<string, unknown>;

export type EngineerBootstrapResponse = {
  status: number;
  system_message?: string;
  user: EngineerApiRecord | null;
  engineers: Record<string, EngineerApiRecord>;
};
export type EngineerRoute = EngineerApiRecord & {
  EMIDNO?: Scalar;
  EMNAME?: string | null;
  EMSUPC?: Scalar | null;
  EMSCAN?: Scalar | null;
  EMRTYP?: Scalar | null;
  EXPHON?: string | null;
};
export type EngineerEngineer = EngineerApiRecord & {
  ENNAME?: string | null;
  ENIDNO?: Scalar;
};
export type EngineerPart = EngineerApiRecord;
export type EngineerPartsResponse = {
  status: number;
  system_message?: string;
  parts: Record<string, EngineerPart>;
};
export type EngineerFilterDueMachine = EngineerApiRecord & {
  machine_id: Scalar;
  mhlati?: number | string;
  mhlong?: number | string;
  maculo?: string;
  mapost?: string;
  svdesc?: string;
  fidesc?: string;
};
export type EngineerFilterDueResponse = {
  status: number;
  system_message?: string;
  filter: EngineerFilterDueMachine[];
};
export type EngineerCallHistoryResponse = {
  status: number;
  system_message?: string;
  calls: EngineerApiRecord[];
};

export type EngineerPaymentType = 'cashless' | 'mech';
export type EngineerPaymentIdResponse = EngineerApiRecord;
export type EngineerMachineFilterInfo = {
  status: number;
  system_message?: string;
  filter: EngineerApiRecord | null;
};
export type EngineerMachineVisitInfo = {
  status: number;
  system_message?: string;
  due_today: number;
  next_visit_due: string;
  last_stock_visits: string | null;
  last_meter_visits: string | null;
};

export type CreateEngineerCallInput = {
  machine: Scalar;
  eng_no: Scalar;
  notes: string;
  saprev?: 'P' | 'R';
};

export type CreateEngineerCallResponse = {
  status: number;
  type?: 'P' | 'R' | string;
  new_call_id?: Scalar;
  error_message?: string;
  system_message?: string;
};

export type UpdateEngineerCallMetadataInput = {
  placed_type: 'S' | 'C';
  priority: '1' | '2';
  placed_name: string;
  short_issue: string;
};

export type UpdateEngineerCallMetadataResponse = {
  status: number;
  error_message?: string;
  system_message?: string;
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
  error_message?: string;
  open_call?: Scalar;
  visit_id?: Scalar;
  filter_call_id?: Scalar;
};

export type AssignEngineerInput = {
  call_id: Scalar;
  eng_id: Scalar;
};

export type UpdateCoinUnitInput = {
  call_id: Scalar;
  machine: Scalar;
  coinunit: Scalar;
};

export type EngineerAssessmentStatus = 'O' | 'C';
export type EngineerAssessmentCounts = EngineerApiRecord;
export type EngineerAssessmentOverviewResponse = { data: EngineerApiRecord[] };
export type EngineerAssessmentAnswersResponse = { data: EngineerApiRecord[] };
export type EngineerScoredAssessmentResultsResponse = {
  data: EngineerApiRecord[];
  question_responses: EngineerApiRecord;
  machines: EngineerApiRecord[];
};
export type EngineerMachineAssessmentsResponse = { datax: EngineerApiRecord[] };
export type EngineerMachineAssessmentScoresResponse = { data: EngineerApiRecord[] };
export type EngineerAssessmentInput = {
  Route: Scalar;
  Start_Date: string;
  user_id: Scalar;
  users_name: string;
  Notes?: string;
};
export type EngineerEligibleMachinesResponse = {
  status: number;
  system_message?: string;
  machines: EngineerMachineSummary[];
};
export type UpdateEngineerAssessmentInput = {
  header_id: Scalar;
  mchacd: Scalar;
  mchtnt?: string;
};
export type EngineerLegacyAssessmentAnswersInput = {
  route_id: Scalar;
  header_id: Scalar;
  machine_no: Scalar;
  model_type: string;
  user_name: string;
  mcaq01: Scalar;
  mcaq02: Scalar;
  mcaq03: Scalar;
  mcaq04: Scalar;
  mcaq05: Scalar;
  mcaq06: Scalar;
  mcaq07: Scalar;
  mcaq08: Scalar;
  mcaq09: Scalar;
  mcaq10: Scalar;
  mcaq11: Scalar;
  mcaq12: Scalar;
  mcacmt?: string;
};
export type EngineerScoredAssessmentInput = {
  route_id: Scalar;
  header_id: Scalar;
  machine_no: Scalar;
  model_type: string;
  user_name: string;
  [field: string]: Scalar | undefined;
};
