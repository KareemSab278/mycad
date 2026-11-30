import { useEffect, useRef, useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Account, Site } from '../../api';
import * as C from '../../components';
import { createIdempotencyKey } from '../../helpers/idempotency';
import type { AccountInfo, BreakPeriod, Day, Rule as SiteAccessRule, RuleType } from '../../types';
import { Helper as H } from './helpers';
import { ClosedDatesEditor, InformationEditor, OpeningHoursEditor, StaffChangesEditor } from './RuleEditors';
import { styles } from './styles';

export const Access = () => {
  const { width } = useWindowDimensions();
  const wide = width >= 800;
  const [accounts, setAccounts] = useState<AccountInfo[]>([]);
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [loadingAccounts, setLoadingAccounts] = useState(true);
  const [accountError, setAccountError] = useState('');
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
  const [saveNotice, setSaveNotice] = useState(0);
  const [saveNoticeTitle, setSaveNoticeTitle] = useState('');
  const [saveNoticeMessage, setSaveNoticeMessage] = useState('');
  const [rules, setRules] = useState<SiteAccessRule[]>([]);
  const [loadingRules, setLoadingRules] = useState(false);
  const [rulesError, setRulesError] = useState('');
  const [reloadRules, setReloadRules] = useState(0);
  const [editingRule, setEditingRule] = useState<SiteAccessRule | null>(null);
  const [loadingRuleId, setLoadingRuleId] = useState('');
  const [savingRule, setSavingRule] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [deletingRule, setDeletingRule] = useState<SiteAccessRule | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const pendingWrite = useRef<{ fingerprint: string; key: string } | null>(null);
  const ruleLoadRequest = useRef(0);

  useEffect(() => {
    let active = true;

    const loadAccounts = async () => {
      try {
        const linkedAccounts = await Account.GetAll();
        if (active) {
          setAccounts(linkedAccounts);
          setSelectedAccountId(linkedAccounts[0]?.account_id ?? '');
        }
      } catch (error) {
        console.error('Unable to load linked accounts:', error);
        if (active) setAccountError('Unable to load your linked accounts. Please try again later.');
      } finally {
        if (active) setLoadingAccounts(false);
      }
    };

    void loadAccounts();
    return () => {
      active = false;
    };
  }, []);

  const selectedAccount = accounts.find((account) => account.account_id === selectedAccountId);

  useEffect(() => {
    if (!selectedAccountId) return;

    const controller = new AbortController();
    let active = true;
    void Promise.resolve().then(async () => {
      if (!active) return;
      setLoadingRules(true);
      setRulesError('');
      try {
        const loadedRules = await Site.GetAll(selectedAccountId, controller.signal);
        if (active) setRules(loadedRules);
      } catch (error) {
        if (active) {
          console.error('Unable to load site access rules:', error);
          setRulesError('Unable to load site access rules. Please try again.');
        }
      } finally {
        if (active) setLoadingRules(false);
      }
    });

    return () => {
      active = false;
      controller.abort();
    };
  }, [reloadRules, selectedAccountId]);

  const resetForm = () => {
    ruleLoadRequest.current += 1;
    setLoadingRuleId('');
    setRuleType(null);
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
    setEditingRule(null);
    setSaveError('');
    pendingWrite.current = null;
  };

  const setBreak = (index: number, field: keyof BreakPeriod, value: string) => {
    setBreaks((current) => current.map((period, i) => i === index ? { ...period, [field]: value } : period));
  };

  const loadRuleForEditing = async (rule: SiteAccessRule) => {
    if (!selectedAccount || loadingRuleId) return;
    const requestId = ++ruleLoadRequest.current;
    setLoadingRuleId(String(rule.restriction_id));
    setSaveError('');

    try {
      const currentRule = await Site.GetOne(selectedAccount.account_id, rule.restriction_id);
      if (requestId !== ruleLoadRequest.current) return;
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
      pendingWrite.current = null;
    } catch (error) {
      if (requestId === ruleLoadRequest.current) {
        console.error('Unable to load site access rule for editing:', error);
        setSaveError(error instanceof Error ? error.message : 'Unable to load this rule. Please try again.');
      }
    } finally {
      if (requestId === ruleLoadRequest.current) setLoadingRuleId('');
    }
  };

  const saveRule = async () => {
    if (!selectedAccount || savingRule) return;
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
      account: selectedAccount.account_id,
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
          selectedAccount.account_id,
          editingRule.restriction_id,
          editingRule.version,
          body,
          key,
        );
      } else {
        await Site.Create(selectedAccount.account_id, body, key);
      }
      pendingWrite.current = null;
      resetForm();
      setReloadRules((count) => count + 1);
      setSaveNoticeTitle('Rule saved');
      setSaveNoticeMessage('Your rule has been sent to our team for review.');
      setSaveNotice((count) => count + 1);
    } catch (error) {
      console.error('Unable to save site access rule:', error);
      setSaveError(error instanceof Error
        ? error.message
        : 'We could not confirm the save. Retry without changing the rule details.');
    } finally {
      setSavingRule(false);
    }
  };

  const deleteRule = async () => {
    if (!selectedAccount || !deletingRule || deleting) return;
    const fingerprint = JSON.stringify({
      account: selectedAccount.account_id,
      id: deletingRule.restriction_id,
      version: deletingRule.version,
      delete: true,
    });
    const key = pendingWrite.current?.fingerprint === fingerprint
      ? pendingWrite.current.key
      : createIdempotencyKey();
    pendingWrite.current = { fingerprint, key };
    setDeleting(true);
    setDeleteError('');

    try {
      await Site.Delete(
        selectedAccount.account_id,
        deletingRule.restriction_id,
        deletingRule.version,
        key,
      );
      pendingWrite.current = null;
      setDeletingRule(null);
      setReloadRules((count) => count + 1);
      setSaveNoticeTitle('Rule deleted');
      setSaveNoticeMessage('The rule has been removed from this account.');
      setSaveNotice((count) => count + 1);
    } catch (error) {
      console.error('Unable to delete site access rule:', error);
      setDeleteError(error instanceof Error
        ? error.message
        : 'We could not confirm the deletion. Retry to safely check whether it was received.');
    } finally {
      setDeleting(false);
    }
  };

  const dateRange = {
    fromDate, untilDate, untilFurtherNotice, onDatePicker: setDatePicker,
    onUntilFurtherNoticeChange: setUntilFurtherNotice, wide,
  };
  const informationProps = { information, onInformationChange: setInformation };

  return (
    <SafeAreaView style={styles.page} edges={['top']}>
      <C.Container style={styles.page} keyboardShouldPersistTaps="handled">
        <C.Typography text="Site Settings" variant="heading" />

        <C.Box title={'1. ' + (accounts.length > 1 ? 'Your accounts' : 'Your account')}>
          {accountError ? (
            <C.Alert tone="error" title="Accounts unavailable" message={accountError} />
          ) : loadingAccounts ? (
            <C.Loader />
          ) : accounts.length ? (
            selectedAccount ? (
              <>
                {accounts.length > 1 ? (
                  <C.Selector
                    label="Select an account"
                    placeholder="Select an account"
                    options={accounts.map((account) => ({
                      label: account.company_name,
                      value: account.account_id,
                    }))}
                    value={selectedAccountId}
                    onValueChange={(accountId) => {
                      if (savingRule || deleting) return;
                      setSelectedAccountId(accountId);
                      resetForm();
                      setRules([]);
                      setRulesError('');
                      setLoadingRules(true);
                      setLoadingRuleId('');
                      setDeletingRule(null);
                      pendingWrite.current = null;
                      setSaveNotice(0);
                    }}
                  />
                ) : null}
                <C.Typography text={`${selectedAccount.account_id} - ${selectedAccount.company_name}`} variant="title" />
                <C.Typography
                  text={[
                    selectedAccount.address1.trim(),
                    selectedAccount.address2.trim(),
                    selectedAccount.town.trim(),
                    selectedAccount.county.trim(),
                    selectedAccount.postcode.trim(),
                  ].filter(Boolean).join(', ')}
                  variant="caption"
                />
              </>
            ) : null
          ) : (
            <C.Typography text="No linked accounts were found." variant="caption" />
          )}
        </C.Box>

        <C.Box title="2. Site Access Rules" description="Configure site access rules for the selected account.">
          <C.Typography text="Keep your site access information up to date so our operators know when they can visit." />

          {selectedAccount && (
            <>
              {loadingRules ? <C.Loader /> : null}
              {rulesError ? (
                <>
                  <C.Alert tone="error" title="Rules unavailable" message={rulesError} />
                  <C.Buttons.Secondary
                    label="Retry loading rules"
                    onPress={() => setReloadRules((count) => count + 1)}
                  />
                </>
              ) : null}
              {!loadingRules && !rulesError && rules.length === 0 ? (
                <C.Typography text="No site access rules have been added for this account." variant="caption" />
              ) : null}
              {!rulesError && rules.map((rule) => {
                const type = H.ruleTypeFromValue(rule.rule_type);
                return (
                  <View key={String(rule.restriction_id)} style={styles.rule}>
                    <C.Typography
                      text={`${type ?? 'Site access'} · ${rule.approved ? 'Approved' : 'Awaiting approval'}`}
                      style={styles.sectionTitle}
                    />
                    <C.Typography
                      text={type ? H.displayRuleSummary(rule, type) : 'This rule type is not supported by this app.'}
                      variant="caption"
                    />
                    <View style={styles.buttons}>
                      <C.Buttons.Secondary
                        label={loadingRuleId === String(rule.restriction_id) ? 'Loading...' : 'Edit'}
                        isDisabled={Boolean(loadingRuleId) || savingRule || deleting}
                        onPress={() => { void loadRuleForEditing(rule); }}
                      />
                      <C.Buttons.Danger
                        label="Delete"
                        isDisabled={Boolean(loadingRuleId) || savingRule || deleting}
                        onPress={() => {
                          setDeletingRule(rule);
                          setDeleteError('');
                          pendingWrite.current = null;
                        }}
                      />
                    </View>
                  </View>
                );
              })}

              {H.ruleTypes.length > 0 && (
                <C.Selector
                  label="Select A Rule Type"
                  placeholder="None Selected"
                  options={H.ruleTypes.map((option) => ({ label: option, value: option }))}
                  value={ruleType ?? ''}
                  onValueChange={(value) => {
                    if (H.isRuleType(value)) {
                      resetForm();
                      setRuleType(value);
                      setSaveNotice(0);
                    }
                  }}
                />
              )}
            </>
          )}
        </C.Box>



        <C.Box title="3. Rule Details">
          {!selectedAccount && (
            <C.Typography text="Select an account to configure site access rules." />
          )}

          {selectedAccount && ruleType === null && (
            <C.Typography text="Please select a rule type to continue." />
          )}

          {selectedAccount && ruleType === 'Closed Dates' && (
            <ClosedDatesEditor dateRange={dateRange} {...informationProps} />
          )}

          {selectedAccount && ruleType === 'Staff Changes' && (
            <StaffChangesEditor
              dateRange={dateRange}
              staffLevel={staffLevel}
              staffLevelInput={staffLevelInput}
              onStaffLevelInputChange={(value) => {
                setStaffLevelInput(value);
                if (/^\d+$/.test(value) && Number(value) <= 200) setStaffLevel(Number(value));
              }}
              onStaffLevelChange={(value) => { setStaffLevel(value); setStaffLevelInput(String(value)); }}
              {...informationProps}
            />
          )}

          {selectedAccount && ruleType === 'Opening Hours' && (
            <OpeningHoursEditor
              wide={wide}
              opening={opening}
              closing={closing}
              breaks={breaks}
              selectedDays={selectedDays}
              onOpeningChange={setOpening}
              onClosingChange={setClosing}
              onBreakChange={setBreak}
              onDayChange={(day, checked) => setSelectedDays((current) => checked ? [...current, day] : current.filter((item) => item !== day))}
              {...informationProps}
            />
          )}

          {selectedAccount && ruleType === 'Information' && <InformationEditor {...informationProps} />}

          {selectedAccount && ruleType !== null && (
            <View style={styles.buttons}>
              <C.Buttons.Primary
                label={savingRule ? 'Saving...' : editingRule ? 'Save Changes' : 'Create Rule'}
                isDisabled={savingRule || deleting}
                onPress={() => { void saveRule(); }}
              />
              {editingRule ? (
                <C.Buttons.Secondary
                  label="Cancel"
                  isDisabled={savingRule}
                  onPress={resetForm}
                />
              ) : null}
            </View>
          )}

          {saveError ? <C.Alert tone="error" title="Unable to save rule" message={saveError} /> : null}

        </C.Box>

      </C.Container>


      <C.Modal visible={datePicker !== null} onClose={() => setDatePicker(null)}>
        <C.Typography text={datePicker === 'from' ? 'Select start date' : 'Select end date'} variant="title" />
        {datePicker && (
          <C.Calendar
            key={datePicker}
            value={datePicker === 'from' ? fromDate : untilDate}
            onChange={(date) => {
              if (datePicker === 'from') setFromDate(date);
              else setUntilDate(date);
              setDatePicker(null);
            }}
          />
        )}
        <C.Buttons.Secondary label="Cancel" onPress={() => setDatePicker(null)} />
      </C.Modal>

      {saveNotice > 0 && (
        <C.Alert
          key={saveNotice}
          tone="success"
          title={saveNoticeTitle}
          message={saveNoticeMessage}
        />
      )}

      <C.Dialog
        visible={deletingRule !== null}
        onClose={() => {
          if (!deleting) {
            setDeletingRule(null);
            setDeleteError('');
            pendingWrite.current = null;
          }
        }}
        canClose={!deleting}
        title="Delete this site access rule?"
        description="This rule will be removed from the account."
      >
        {deleteError ? <C.Alert tone="error" title="Unable to delete rule" message={deleteError} /> : null}
        {deleteError ? (
          <C.Buttons.Secondary
            label="Refresh rules"
            onPress={() => {
              setDeletingRule(null);
              setDeleteError('');
              pendingWrite.current = null;
              setReloadRules((count) => count + 1);
            }}
          />
        ) : null}
        <View style={styles.buttons}>
          <C.Buttons.Secondary
            label="Cancel"
            isDisabled={deleting}
            onPress={() => {
              setDeletingRule(null);
              setDeleteError('');
              pendingWrite.current = null;
            }}
          />
          <C.Buttons.Danger
            label={deleting ? 'Deleting...' : 'Delete'}
            isDisabled={deleting}
            onPress={() => { void deleteRule(); }}
          />
        </View>
      </C.Dialog>

    </SafeAreaView>
  );
};
