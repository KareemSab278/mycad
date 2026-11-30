import {
  accessDays as days,
  accessRuleTypes as ruleTypes,
  type BreakPeriod,
  type Rule as SiteAccessRule,
  type RuleFormValues,
  type RuleInput,
  type RuleType,
} from '../../types';

export const formatDate = (date: Date) =>
  `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}`;

export const dateValue = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export const displayDate = (date: string) => {
  const [year, month, day] = date.split('-');
  return `${day}/${month}/${year}`;
};

export const timeInMinutes = (time: string): number | null => {
  const match = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(time.trim());
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
};

const isRuleType = (value: string): value is RuleType =>
  ruleTypes.some((type) => type === value);

const apiDays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'] as const;

const emptyBreaks = (): BreakPeriod[] =>
  Array.from({ length: 3 }, () => ({ start: '', end: '' }));

const ruleTypeFromValue = (value: string | number): RuleType | null => {
  const index = Number(value);
  return Number.isInteger(index) && index >= 0 && index < ruleTypes.length
    ? ruleTypes[index]
    : null;
};

const isEnabled = (value: unknown) => value === true || value === 1 || value === '1';

const dateFromValue = (value: string | null, fallback: Date) => {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return fallback;
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
};

const daysFromRule = (rule: SiteAccessRule) =>
  apiDays.flatMap((day, index) => isEnabled(rule[day]) ? [days[index]] : []);

const displayRuleSummary = (rule: SiteAccessRule, type: RuleType) => {
  if (type === 'Information') return rule.notes || 'No additional information.';

  const start = rule.on_from_date ? displayDate(rule.on_from_date) : 'Start date not set';
  const end = isEnabled(rule.ufn)
    ? 'Until further notice'
    : rule.until_date ? displayDate(rule.until_date) : 'End date not set';

  if (type === 'Closed Dates') return `${start} - ${end}`;
  if (type === 'Staff Changes') return `${rule.staff_levels ?? '—'}% staff · ${start} - ${end}`;

  const selectedDays = apiDays
    .filter((day) => isEnabled(rule[day]))
    .map((day) => day[0].toUpperCase() + day.slice(1))
    .join(', ');
  const hours = [rule.opening_time, rule.closing_time].filter(Boolean).join(' - ');
  return [selectedDays || 'No days selected', hours].filter(Boolean).join(' · ');
};

const buildRuleInput = ({
  ruleType,
  fromDate,
  untilDate,
  untilFurtherNotice,
  staffLevelInput,
  opening,
  closing,
  breaks,
  selectedDays,
  information,
}: RuleFormValues): RuleInput | null => {
  if (!ruleType) return null;
  const notes = information.trim();
  if (ruleType === 'Closed Dates') {
    return {
      rule_type: 0,
      notes,
      on_from_date: dateValue(fromDate),
      until_date: untilFurtherNotice ? null : dateValue(untilDate),
      ufn: untilFurtherNotice,
    };
  }
  if (ruleType === 'Staff Changes') {
    return {
      rule_type: 1,
      notes,
      staff_levels: Number(staffLevelInput),
      on_from_date: dateValue(fromDate),
      until_date: untilFurtherNotice ? null : dateValue(untilDate),
      ufn: untilFurtherNotice,
    };
  }
  if (ruleType === 'Opening Hours') {
    const dayFields: Pick<RuleInput, (typeof apiDays)[number]> = {
      monday: selectedDays.includes(days[0]),
      tuesday: selectedDays.includes(days[1]),
      wednesday: selectedDays.includes(days[2]),
      thursday: selectedDays.includes(days[3]),
      friday: selectedDays.includes(days[4]),
      saturday: selectedDays.includes(days[5]),
      sunday: selectedDays.includes(days[6]),
    };
    return {
      rule_type: 2,
      notes,
      opening_time: opening.trim() || null,
      closing_time: closing.trim() || null,
      break_1_start: breaks[0].start.trim() || null,
      break_1_end: breaks[0].end.trim() || null,
      break_2_start: breaks[1].start.trim() || null,
      break_2_end: breaks[1].end.trim() || null,
      break_3_start: breaks[2].start.trim() || null,
      break_3_end: breaks[2].end.trim() || null,
      ...dayFields,
    };
  }
  return { rule_type: 3, notes };
};

const validateRuleInput = ({
  ruleType,
  fromDate,
  untilDate,
  untilFurtherNotice,
  staffLevelInput,
  opening,
  closing,
  breaks,
  selectedDays,
}: RuleFormValues) => {
  if (!ruleType) return 'Select a rule type before saving.';
  if ((ruleType === 'Closed Dates' || ruleType === 'Staff Changes') &&
      !untilFurtherNotice && dateValue(fromDate) > dateValue(untilDate)) {
    return 'The end date must be on or after the start date.';
  }
  if (ruleType === 'Staff Changes' &&
      (!/^\d+$/.test(staffLevelInput) || Number(staffLevelInput) > 200)) {
    return 'Enter a staff level between 0% and 200%.';
  }
  if (ruleType === 'Opening Hours') {
    const openMinutes = timeInMinutes(opening);
    const closeMinutes = timeInMinutes(closing);
    if (openMinutes === null || closeMinutes === null) {
      return 'Enter valid opening and closing times in 24-hour HH:MM format.';
    }
    if (selectedDays.length === 0) return 'Select at least one day for these opening hours.';
    for (const period of breaks) {
      if (!period.start.trim() && !period.end.trim()) continue;
      const start = timeInMinutes(period.start);
      const end = timeInMinutes(period.end);
      if (start === null || end === null || end <= start) {
        return 'Each break needs a valid start and end time, with the end after the start.';
      }
    }
  }
  return '';
};

export const Helper = {
  buildRuleInput,
  dateFromValue,
  dateValue,
  daysFromRule,
  displayDate,
  displayRuleSummary,
  emptyBreaks,
  formatDate,
  isEnabled,
  isRuleType,
  ruleTypeFromValue,
  ruleTypes,
  timeInMinutes,
  validateRuleInput,
  days,
};
