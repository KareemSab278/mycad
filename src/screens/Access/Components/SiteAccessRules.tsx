import { View } from 'react-native';
import * as C from '../../../components';
import type { SiteAccessRulesProps } from '../../../types';
import { Helper as H } from '../helpers';
import { styles } from '../styles';

export const SiteAccessRules = ({
    rules,
    loading,
    error,
    loadingRuleId,
    saving,
    deleting,
    onRetry,
    onEdit,
    onDelete,
}: SiteAccessRulesProps) => (
    <>
        {loading ? <C.Loader /> : null}
        {error ? (
            <>
                <C.Alert tone="error" title="Rules unavailable" message={error} />
                <C.Buttons.Secondary label="Retry loading rules" onPress={onRetry} />
            </>
        ) : null}
        {!loading && !error && rules.length === 0 ? (
            <C.Typography text="No site access rules have been added for this account." variant="caption" />
        ) : null}
        {!error && rules.map((rule) => {
            const type = H.ruleTypeFromValue(rule.rule_type);
            return (
                <View style={styles.section} key={String(rule.restriction_id)}>
                    <View key={String(rule.restriction_id)}>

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
                                isDisabled={Boolean(loadingRuleId) || saving || deleting}
                                onPress={() => onEdit(rule)}
                            />
                            <C.Buttons.Danger
                                label="Delete"
                                isDisabled={Boolean(loadingRuleId) || saving || deleting}
                                onPress={() => onDelete(rule)}
                            />
                        </View>
                    </View>
                </View>
            );
        })}
    </>
);
