import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Platform, View, useWindowDimensions } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Site } from '../../api';
import * as C from '../../components';
import { createIdempotencyKey } from '../../helpers/idempotency';
import { useAccountSelection } from '../../hooks/account-selection-context';
import { useUserProfile } from '../../hooks/user-profile-context';
import type { BreakPeriod, Day, RuleType, Rule as SiteAccessRule } from '../../types';
import { Helper as H } from './helpers';
import { ClosedDatesEditor, InformationEditor, OpeningHoursEditor, StaffChangesEditor } from './RuleEditors';
import { styles } from './styles';

const routeParam = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

export const AccessRuleEditor = () => {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const wide = width >= 800;
  const { profile, loading: loadingProfile } = useUserProfile();
  const canEditAccessRules = profile?.can_edit_access_rules === true;
  const {
    accounts,
    selectedAccount,
    selectedAccountId,
    setSelectedAccountId,
    loadingAccounts,
    accountError,
  } = useAccountSelection();
  const { account_id: accountParam, restriction_id: restrictionParam } =
    useLocalSearchParams<{ account_id?: string | string[]; restriction_id?: string | string[] }>();
  const accountId = routeParam(accountParam) || selectedAccountId;
  const restrictionId = routeParam(restrictionParam);
  const account = accounts.find(({ account_id }) => account_id === accountId)
    ?? (!accountParam ? selectedAccount : undefined);
  const [ruleType, setRuleType] = useState<RuleType | null>(null);
  const [fromDate, setFromDate] = useState(() => new Date());
  const [untilDate, setUntilDate] = useState(() => new Date());
  const [untilFurtherNotice, setUntilFurtherNotice] = useState(false);
  const [staffLevel, setStaffLevel] = useState(100);
  const [staffLevelInput, setStaffLevelInput] = useState('100');
  const [opening, setOpening] = useState('');
  const [closing, setClosing] = useState('');
  const [breaks, setBreaks] = useState<BreakPeriod[]>(H.emptyBreaks);
  const [selectedDays, setSelectedDays] = useState<Day[]>([]);
  const [information, setInformation] = useState('');
  const [datePicker, setDatePicker] = useState<'from' | 'until' | null>(null);
  const [editingRule, setEditingRule] = useState<SiteAccessRule | null>(null);
  const [loadError, setLoadError] = useState('');
  const [reloadCount, setReloadCount] = useState(0);
  const [savingRule, setSavingRule] = useState(false);
  const [saveError, setSaveError] = useState('');
  const pendingWrite = useRef<{ fingerprint: string; key: string } | null>(null);
  const loadingRule = Boolean(
    restrictionId && account && !loadingAccounts && !accountError && !editingRule && !loadError,
  );

  useEffect(() => {
    if (!canEditAccessRules || loadingAccounts || accountError || !account || !restrictionId) return;

    const controller = new AbortController();
    let active = true;

    void Site.GetOne(account.account_id, restrictionId, controller.signal)
      .then((currentRule) => {
        if (!active) return;
        const type = H.ruleTypeFromValue(currentRule.rule_type);
        if (!type) throw new Error('This rule has an unsupported type and cannot be edited.');

        const today = new Date();
        setEditingRule(currentRule);
        setRuleType(type);
        setFromDate(H.dateFromValue(currentRule.on_from_date, today));
        setUntilDate(H.dateFromValue(currentRule.until_date, today));
        setUntilFurtherNotice(H.isEnabled(currentRule.ufn));
        const currentStaffLevel = Number(currentRule.staff_levels ?? 100);
        setStaffLevel(currentStaffLevel);
        setStaffLevelInput(String(currentStaffLevel));
        setOpening(currentRule.opening_time ?? '');
        setClosing(currentRule.closing_time ?? '');
        setBreaks([
          { start: currentRule.break_1_start ?? '', end: currentRule.break_1_end ?? '' },
          { start: currentRule.break_2_start ?? '', end: currentRule.break_2_end ?? '' },
          { start: currentRule.break_3_start ?? '', end: currentRule.break_3_end ?? '' },
        ]);
        setSelectedDays(H.daysFromRule(currentRule));
        setInformation(currentRule.notes ?? '');
      })
      .catch((error: unknown) => {
        if (active) {
          console.error('Unable to load site access rule for editing:', error);
          setLoadError(error instanceof Error ? error.message : 'Unable to load this rule. Please try again.');
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [account, accountError, canEditAccessRules, loadingAccounts, reloadCount, restrictionId]);

  useEffect(() => {
    if (account && account.account_id !== selectedAccountId) {
      setSelectedAccountId(account.account_id);
    }
  }, [account, selectedAccountId, setSelectedAccountId]);

  const setBreak = (index: number, field: keyof BreakPeriod, value: string) => {
    setBreaks((current) => current.map((period, i) => i === index ? { ...period, [field]: value } : period));
  };

  const selectRuleType = (value: string) => {
    if (!H.isRuleType(value)) return;
    setRuleType(value);
    setFromDate(new Date());
    setUntilDate(new Date());
    setUntilFurtherNotice(false);
    setStaffLevel(100);
    setStaffLevelInput('100');
    setOpening('');
    setClosing('');
    setBreaks(H.emptyBreaks());
    setSelectedDays([]);
    setInformation('');
    setSaveError('');
    pendingWrite.current = null;
  };

  const saveRule = async () => {
    if (!account || savingRule) return;
    const formValues = {
      ruleType, fromDate, untilDate, untilFurtherNotice, staffLevelInput,
      opening, closing, breaks, selectedDays, information,
    };
    const validationError = H.validateRuleInput(formValues);
    if (validationError) {
      setSaveError(validationError);
      return;
    }
    const body = H.buildRuleInput(formValues);
    if (!body) return;

    const fingerprint = JSON.stringify({
      account: account.account_id,
      id: editingRule?.restriction_id,
      version: editingRule?.version,
      body,
    });
    const key = pendingWrite.current?.fingerprint === fingerprint
      ? pendingWrite.current.key
      : createIdempotencyKey();
    pendingWrite.current = { fingerprint, key };
    setSavingRule(true);
    setSaveError('');

    try {
      if (editingRule) {
        await Site.Update(
          account.account_id,
          editingRule.restriction_id,
          editingRule.version,
          body,
          key,
        );
      } else {
        await Site.Create(account.account_id, body, key);
      }
      pendingWrite.current = null;
      router.back();
    } catch (error) {
      console.error('Unable to save site access rule:', error);
      setSaveError(error instanceof Error
        ? error.message
        : 'We could not confirm the save. Retry without changing the rule details.');
    } finally {
      setSavingRule(false);
    }
  };

  const dateRange = {
    fromDate, untilDate, untilFurtherNotice, onDatePicker: setDatePicker,
    onUntilFurtherNoticeChange: setUntilFurtherNotice, wide,
  };
  const informationProps = { information, onInformationChange: setInformation };

  if (loadingProfile) return <C.Loader />;
  if (!canEditAccessRules) {
    return (
      <C.Container contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}>
        <C.Alert
          tone="error"
          title="Access unavailable"
          message="Your account does not have permission to manage site access rules."
        />
      </C.Container>
    );
  }
  if (loadingAccounts || loadingRule) return <C.Loader />;

  return (
    <SafeAreaView style={styles.page} edges={['bottom']}>
      <C.Container
        style={styles.page}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'flex-start',
          paddingBottom: 30,
          paddingTop: insets.top + (Platform.OS === 'android' ? 12 : 30),
        }}
      >
        <View style={styles.content}>

          {accountError ? (
            <C.Alert tone="error" title="Accounts unavailable" message={accountError} />
          ) : !account ? (
            <C.Alert
              tone="error"
              title="Account unavailable"
              message="Select a linked account before editing access rules."
            />
          ) : loadError ? (
            <View style={styles.section}>
              <C.Alert tone="error" title="Rule unavailable" message={loadError} />
              <C.Buttons.Secondary
                label="Retry"
                onPress={() => {
                  setLoadError('');
                  setReloadCount((count) => count + 1);
                }}
              />
            </View>
          ) : (
            <C.Box title={editingRule ? 'Edit current rule' : 'New rule'}>
              {editingRule ? (
                <C.Typography text={ruleType ?? 'Site access rule'} variant="title" />
              ) : (
                <C.Selector
                  label="Rule type"
                  placeholder="Select a rule type"
                  options={H.ruleTypes.map((option) => ({ label: option, value: option }))}
                  value={ruleType ?? ''}
                  onValueChange={selectRuleType}
                />
              )}

              {ruleType === null ? (
                <C.Typography text="Select a rule type to continue." variant="caption" />
              ) : null}
              {ruleType === 'Closed Dates' ? (
                <ClosedDatesEditor dateRange={dateRange} {...informationProps} />
              ) : null}
              {ruleType === 'Staff Changes' ? (
                <StaffChangesEditor
                  dateRange={dateRange}
                  staffLevel={staffLevel}
                  staffLevelInput={staffLevelInput}
                  onStaffLevelInputChange={(value) => {
                    setStaffLevelInput(value);
                    if (/^\d+$/.test(value) && Number(value) <= 200) setStaffLevel(Number(value));
                  }}
                  onStaffLevelChange={(value) => {
                    setStaffLevel(value);
                    setStaffLevelInput(String(value));
                  }}
                  {...informationProps}
                />
              ) : null}
              {ruleType === 'Opening Hours' ? (
                <OpeningHoursEditor
                  wide={wide}
                  opening={opening}
                  closing={closing}
                  breaks={breaks}
                  selectedDays={selectedDays}
                  onOpeningChange={setOpening}
                  onClosingChange={setClosing}
                  onBreakChange={setBreak}
                  onDayChange={(day, checked) => setSelectedDays((current) =>
                    checked ? [...current, day] : current.filter((item) => item !== day),
                  )}
                  {...informationProps}
                />
              ) : null}
              {ruleType === 'Information' ? <InformationEditor {...informationProps} /> : null}

              {ruleType ? (
                <View style={styles.buttons}>
                  <C.Buttons.Primary
                    label={savingRule ? 'Saving...' : editingRule ? 'Save changes' : 'Create rule'}
                    isDisabled={savingRule}
                    onPress={() => { void saveRule(); }}
                  />
                  <C.Buttons.Secondary
                    label="Cancel"
                    isDisabled={savingRule}
                    onPress={() => router.back()}
                  />
                </View>
              ) : null}
              {saveError ? (
                <C.Alert tone="error" title="Unable to save rule" message={saveError} />
              ) : null}
            </C.Box>
          )}
        </View>
      </C.Container>

      <C.Modal visible={datePicker !== null} onClose={() => setDatePicker(null)}>
        <C.Typography
          text={datePicker === 'from' ? 'Select start date' : 'Select end date'}
          variant="title"
        />
        {datePicker ? (
          <C.Calendar
            key={datePicker}
            value={datePicker === 'from' ? fromDate : untilDate}
            onChange={(date) => {
              if (datePicker === 'from') setFromDate(date);
              else setUntilDate(date);
              setDatePicker(null);
            }}
          />
        ) : null}
      </C.Modal>
    </SafeAreaView>
  );
};
