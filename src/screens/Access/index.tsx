import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Site } from '../../api';
import * as C from '../../components';
import { createIdempotencyKey } from '../../helpers/idempotency';
import { useAccountSelection } from '../../hooks/account-selection-context';
import { useUserProfile } from '../../hooks/user-profile-context';
import type { Rule as SiteAccessRule } from '../../types';
import { SiteAccessRules } from './Components';
import { styles } from './styles';

export const Access = () => {
  const router = useRouter();
  const { profile, loading: loadingProfile } = useUserProfile();
  const canEditAccessRules = profile?.can_edit_access_rules === true;
  const {
    selectedAccount,
    selectedAccountId,
    loadingAccounts,
    accountError,
  } = useAccountSelection();
  const [rules, setRules] = useState<SiteAccessRule[]>([]);
  const [loadingRules, setLoadingRules] = useState(false);
  const [rulesError, setRulesError] = useState('');
  const [saveNotice, setSaveNotice] = useState(0);
  const [saveNoticeTitle, setSaveNoticeTitle] = useState('');
  const [saveNoticeMessage, setSaveNoticeMessage] = useState('');
  const [deletingRule, setDeletingRule] = useState<SiteAccessRule | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const pendingWrite = useRef<{ fingerprint: string; key: string } | null>(null);
  const rulesRequest = useRef<AbortController | null>(null);

  const loadRules = useCallback(() => {
    rulesRequest.current?.abort();
    rulesRequest.current = null;
    if (!canEditAccessRules || loadingAccounts || accountError || !selectedAccountId) {
      setLoadingRules(false);
      setRules([]);
      setRulesError('');
      return;
    }

    const controller = new AbortController();
    rulesRequest.current = controller;
    setLoadingRules(true);
    setRules([]);
    setRulesError('');

    void Site.GetAll(selectedAccountId, controller.signal)
      .then((loadedRules) => {
        if (!controller.signal.aborted) setRules(loadedRules);
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          console.error('Unable to load site access rules:', error);
          setRulesError('Unable to load site access rules. Please try again.');
        }
      })
      .finally(() => {
        if (rulesRequest.current === controller) {
          rulesRequest.current = null;
          setLoadingRules(false);
        }
      });
  }, [accountError, canEditAccessRules, loadingAccounts, selectedAccountId]);

  useFocusEffect(
    useCallback(() => {
      loadRules();
      return () => {
        rulesRequest.current?.abort();
        rulesRequest.current = null;
      };
    }, [loadRules]),
  );

  const openEditor = (rule?: SiteAccessRule) => {
    if (!selectedAccountId) return;
    router.push({
      pathname: '/AccessRuleEditor',
      params: {
        account_id: selectedAccountId,
        ...(rule ? { restriction_id: String(rule.restriction_id) } : {}),
      },
    });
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
      loadRules();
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

  return (
    <SafeAreaView style={styles.page} edges={['top']}>
      <C.Container style={styles.page} keyboardShouldPersistTaps="handled">
        <C.Typography text="Site Settings" variant="heading" />

        {accountError ? (
          <C.Alert tone="error" title="Accounts unavailable" message={accountError} />
        ) : null}

        <C.Box title="Current Rules">
          {loadingAccounts ? (
            <C.Loader />
          ) : selectedAccount ? (
            <>
              <SiteAccessRules
                rules={rules}
                loading={loadingRules}
                error={rulesError}
                deleting={deleting}
                onRetry={loadRules}
                onEdit={(rule) => openEditor(rule)}
                onDelete={(rule) => {
                  setDeletingRule(rule);
                  setDeleteError('');
                  pendingWrite.current = null;
                }}
              />
            </>
          ) : accountError ? null : (
            <C.Typography text="No linked business accounts were found." variant="caption" />
          )}
        </C.Box>

        <C.Box title="Have upcoming site changes?">
          <C.Buttons.Primary
            label="Add a new rule"
            isDisabled={loadingRules || deleting}
            onPress={() => openEditor()}
          />
        </C.Box>
      </C.Container>

      {saveNotice > 0 ? (
        <C.Alert
          key={saveNotice}
          tone="success"
          title={saveNoticeTitle}
          message={saveNoticeMessage}
        />
      ) : null}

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
        {deleteError ? (
          <C.Alert tone="error" title="Unable to delete rule" message={deleteError} />
        ) : null}
        {deleteError ? (
          <C.Buttons.Secondary
            label="Refresh rules"
            onPress={() => {
              setDeletingRule(null);
              setDeleteError('');
              pendingWrite.current = null;
              loadRules();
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
