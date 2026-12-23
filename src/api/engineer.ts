import { createIdempotencyKey } from '../helpers/idempotency';
import type {
  AssignEngineerInput,
  CreateEngineerCallInput,
  CreateEngineerCallResponse,
  EngineerApiRecord,
  EngineerAssessmentAnswersResponse,
  EngineerAssessmentCounts,
  EngineerAssessmentInput,
  EngineerAssessmentOverviewResponse,
  EngineerBootstrapResponse,
  EngineerCallCounts,
  EngineerCallHistoryResponse,
  EngineerCallListQuery,
  EngineerCallListResponse,
  EngineerEngineer,
  EngineerEligibleMachinesResponse,
  EngineerFaultListResponse,
  EngineerFilterDueResponse,
  EngineerMachineAssessmentScoresResponse,
  EngineerMachineAssessmentsResponse,
  EngineerMachineDetailsResponse,
  EngineerMachineFilterInfo,
  EngineerMachineListResponse,
  EngineerMachineSummary,
  EngineerMachineVisitInfo,
  EngineerPartsResponse,
  EngineerPaymentIdResponse,
  EngineerPaymentType,
  EngineerRoute,
  EngineerScoredAssessmentInput,
  EngineerScoredAssessmentResultsResponse,
  EngineerLegacyAssessmentAnswersInput,
  EngineerVisitListResponse,
  ProcessEngineerCallInput,
  ProcessEngineerCallResponse,
  Profile,
  Scalar,
  UpdateCoinUnitInput,
  UpdateEngineerAssessmentInput,
  UpdateEngineerCallMetadataInput,
  UpdateEngineerCallMetadataResponse,
} from '../types';
import { machineId, recordId } from './paths';
import { Api } from './apiMethods';

const queryString = (params: Record<string, string>) => {
  const query = new URLSearchParams(params).toString();
  return query ? `?${query}` : '';
};

const withWriteKey = () => ({ key: createIdempotencyKey() });

type RawEngineerFault = {
  FCCODE?: Scalar;
  FCDESC?: string | null;
  FDDESC?: string | null;
  FCMTRR?: Scalar | null;
  FCPYID?: Scalar | null;
  fccode?: Scalar;
  fcdesc?: string | null;
  fddesc?: string | null;
  fcmtrr?: Scalar | null;
  fcpyid?: Scalar | null;
};

const isPositiveId = (value: Scalar | null | undefined): value is Scalar =>
  value !== null && value !== undefined && /^[1-9][0-9]*$/.test(String(value));

const isEngineerId = (value: Scalar | null | undefined): value is Scalar =>
  isPositiveId(value) && String(value).length <= 6;

export const getEngineerRequestIdentity = (
  profile: Pick<Profile, 'mode' | 'engineer_id' | 'employee_id' | 'user_id' | 'firstname' | 'lastname'>,
) => {
  const identity = profile.mode === 'engineer'
    ? isEngineerId(profile.engineer_id)
      ? profile.engineer_id
      : isEngineerId(profile.employee_id)
        ? profile.employee_id
        : null
    : isPositiveId(profile.user_id)
      ? profile.user_id
      : null;

  if (identity === null) {
    throw new Error('The signed-in profile does not include a valid service identity.');
  }

  return {
    id: identity,
    name: `${profile.firstname} ${profile.lastname}`.trim(),
  };
};

export const Engineer = {
  GetBootstrap: (): Promise<EngineerBootstrapResponse> =>
    Api.ServiceGet('/bootstrap'),

  GetRoutes: (): Promise<EngineerRoute[]> =>
    Api.ServiceGet('/routes'),

  GetEngineers: (): Promise<EngineerEngineer[]> =>
    Api.ServiceGet('/engineers'),

  GetFaults: async (): Promise<EngineerFaultListResponse> => {
    const response = await Api.ServiceGet<{
      status: number;
      system_message?: string;
      faults: RawEngineerFault[];
    }>('/faults');
    return {
      status: response.status,
      system_message: response.system_message,
      faults: response.faults.map((fault) => {
        const code = fault.FCCODE ?? fault.fccode;
        if (code === undefined) {
          throw new Error('The service fault response is missing a fault code.');
        }
        return {
          fccode: code,
          fcdesc: fault.FCDESC ?? fault.fcdesc ?? '',
          fddesc: fault.FDDESC ?? fault.fddesc ?? '',
          fcmtrr: fault.FCMTRR ?? fault.fcmtrr ?? undefined,
          fcpyid: fault.FCPYID ?? fault.fcpyid ?? undefined,
        };
      }),
    };
  },

  GetParts: (): Promise<EngineerPartsResponse> =>
    Api.ServiceGet('/parts'),

  GetPaymentId: (serial: string, type: EngineerPaymentType): Promise<EngineerPaymentIdResponse> =>
    Api.ServiceGet(`/payment-id${queryString({ serial, type })}`),

  ListMachines: (): Promise<EngineerMachineListResponse> =>
    Api.ServiceGet('/machines'),

  ListRootMachines: (): Promise<EngineerMachineSummary[]> =>
    Api.ServiceGet('/machines?dataroot=1'),

  GetMachine: (id: Scalar): Promise<EngineerMachineDetailsResponse> =>
    Api.ServiceGet(`/machines/${machineId(id)}`),

  GetCallHistory: (id: Scalar): Promise<EngineerCallHistoryResponse> =>
    Api.ServiceGet(`/machines/${machineId(id)}/call-history`),

  GetVisits: (callId: Scalar): Promise<EngineerVisitListResponse> =>
    Api.ServiceGet(`/visits${queryString({ call_id: recordId(callId) })}`),

  GetMachineFilterInfo: (id: Scalar): Promise<EngineerMachineFilterInfo> =>
    Api.ServiceGet(`/machines/${machineId(id)}/filter-info`),

  GetFilterDue: (): Promise<EngineerFilterDueResponse> =>
    Api.ServiceGet('/filter-due'),

  GetMachineVisitInfo: (id: Scalar): Promise<EngineerMachineVisitInfo> =>
    Api.ServiceGet(`/machines/${machineId(id)}/visit-info`),

  ListCalls: (): Promise<EngineerCallListResponse> =>
    Api.ServiceGet('/calls'),

  ListCallsFlat: (): Promise<EngineerCallListResponse['calls']> =>
    Api.ServiceGet('/calls/flat'),

  GetCallList: (): Promise<EngineerCallListResponse> =>
    Api.ServiceGet('/call-list'),

  GetCallCounts: (engineerId: Scalar): Promise<EngineerCallCounts> =>
    Api.ServiceGet(`/call-counts${queryString({ eng_id: String(engineerId) })}`),

  ListAboutCalls: ({
    listType,
    engineerId,
  }: EngineerCallListQuery): Promise<EngineerCallListResponse> =>
    Api.ServiceGet(`/about-calls${queryString({
      eng_id: String(engineerId),
      listtype: String(listType),
    })}`),

  CreateCall: (input: CreateEngineerCallInput): Promise<CreateEngineerCallResponse> =>
    Api.ServicePost('/calls', input, withWriteKey()),

  UpdateCallMetadata: (
    callId: Scalar,
    input: UpdateEngineerCallMetadataInput,
  ): Promise<UpdateEngineerCallMetadataResponse> =>
    Api.ServicePatch(`/calls/${recordId(callId)}/metadata`, input, withWriteKey()),

  ProcessCall: (input: ProcessEngineerCallInput): Promise<ProcessEngineerCallResponse> =>
    Api.ServicePost('/calls/process', input, withWriteKey()),

  AssignEngineer: (callId: Scalar, input: AssignEngineerInput): Promise<EngineerApiRecord> =>
    Api.ServicePatch(`/calls/${recordId(callId)}/engineer`, input, withWriteKey()),

  UpdateCoinUnit: (callId: Scalar, input: UpdateCoinUnitInput): Promise<EngineerApiRecord> =>
    Api.ServicePatch(`/calls/${recordId(callId)}/coin-unit`, input, withWriteKey()),

  GetAssessmentCounts: (): Promise<EngineerAssessmentCounts> =>
    Api.ServiceGet('/assessments/counts'),

  GetEligibleAssessmentMachines: (): Promise<EngineerEligibleMachinesResponse> =>
    Api.ServiceGet('/assessments/eligible-machines'),

  ListAssessments: (status: 'O' | 'C' = 'O'): Promise<EngineerApiRecord[]> =>
    Api.ServiceGet(`/assessments${queryString({ status })}`),

  GetAssessmentOverview: (selectedHeader?: Scalar): Promise<EngineerAssessmentOverviewResponse> =>
    Api.ServiceGet(
      `/assessments/overview${selectedHeader === undefined
        ? ''
        : queryString({ selected_header: recordId(selectedHeader) })}`,
    ),

  GetLegacyAssessmentAnswers: (headerId: Scalar): Promise<EngineerAssessmentAnswersResponse> =>
    Api.ServiceGet(`/assessments/${recordId(headerId)}/legacy-answers`),

  GetAssessmentAnswers: (headerId: Scalar): Promise<EngineerAssessmentAnswersResponse> =>
    Api.ServiceGet(`/assessments/${recordId(headerId)}/answers`),

  GetScoredAssessmentResults: (
    headerId: Scalar,
  ): Promise<EngineerScoredAssessmentResultsResponse> =>
    Api.ServiceGet(`/assessments/${recordId(headerId)}/scored-results`),

  GetMachineAssessments: (id: Scalar): Promise<EngineerMachineAssessmentsResponse> =>
    Api.ServiceGet(`/machines/${machineId(id)}/assessments`),

  GetMachineAssessmentScores: (
    id: Scalar,
  ): Promise<EngineerMachineAssessmentScoresResponse> =>
    Api.ServiceGet(`/machines/${machineId(id)}/assessment-scores`),

  CreateAssessment: (input: EngineerAssessmentInput): Promise<EngineerApiRecord> =>
    Api.ServicePost('/assessments', input, withWriteKey()),

  UpdateAssessmentHeader: (
    headerId: Scalar,
    input: UpdateEngineerAssessmentInput,
  ): Promise<EngineerApiRecord> =>
    Api.ServicePatch(`/assessments/${recordId(headerId)}`, input, withWriteKey()),

  SubmitLegacyAssessmentAnswers: (
    headerId: Scalar,
    input: EngineerLegacyAssessmentAnswersInput,
  ): Promise<EngineerApiRecord> =>
    Api.ServicePost(
      `/assessments/${recordId(headerId)}/legacy-answers`,
      input,
      withWriteKey(),
    ),

  SubmitScoredAssessmentResults: (
    headerId: Scalar,
    input: EngineerScoredAssessmentInput,
  ): Promise<EngineerApiRecord> =>
    Api.ServicePost(
      `/assessments/${recordId(headerId)}/scored-results`,
      input,
      withWriteKey(),
    ),
};
