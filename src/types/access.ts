import type { Rule as SiteAccessRule } from './site';

export const accessRuleTypes = ['Closed Dates', 'Staff Changes', 'Opening Hours', 'Information'] as const;
export type RuleType = (typeof accessRuleTypes)[number];

export const accessDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;
export type Day = (typeof accessDays)[number];

export type BreakPeriod = { start: string; end: string };

export type RuleFormValues = {
  ruleType: RuleType | null;
  fromDate: Date;
  untilDate: Date;
  untilFurtherNotice: boolean;
  staffLevelInput: string;
  opening: string;
  closing: string;
  breaks: BreakPeriod[];
  selectedDays: Day[];
  information: string;
};

export type InformationProps = {
  information: string;
  onInformationChange: (value: string) => void;
  isInformationRule?: boolean;
};

export type DateRangeProps = {
  fromDate: Date;
  untilDate: Date;
  untilFurtherNotice: boolean;
  onDatePicker: (picker: 'from' | 'until') => void;
  onUntilFurtherNoticeChange: (checked: boolean) => void;
  wide: boolean;
};

export type StaffChangesEditorProps = InformationProps & {
  dateRange: DateRangeProps;
  staffLevel: number;
  staffLevelInput: string;
  onStaffLevelInputChange: (value: string) => void;
  onStaffLevelChange: (value: number) => void;
};

export type OpeningHoursEditorProps = InformationProps & {
  wide: boolean;
  opening: string;
  closing: string;
  breaks: BreakPeriod[];
  selectedDays: Day[];
  onOpeningChange: (value: string) => void;
  onClosingChange: (value: string) => void;
  onBreakChange: (index: number, field: keyof BreakPeriod, value: string) => void;
  onDayChange: (day: Day, checked: boolean) => void;
};

export type SiteAccessRulesProps = {
  rules: SiteAccessRule[];
  loading: boolean;
  error: string;
  loadingRuleId: string;
  saving: boolean;
  deleting: boolean;
  onRetry: () => void;
  onEdit: (rule: SiteAccessRule) => void;
  onDelete: (rule: SiteAccessRule) => void;
};
