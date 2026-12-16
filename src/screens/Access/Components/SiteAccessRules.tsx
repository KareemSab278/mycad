import { Pencil, Trash2 } from 'lucide-react-native';
import { View } from 'react-native';
import * as C from '../../../components';
import { useTheme } from '../../../hooks/use-theme';
import type { SiteAccessRulesProps } from '../../../types';
import { Helper as H } from '../helpers';
import { styles } from '../styles';

export const SiteAccessRules = ({
    rules,
    loading,
    error,
    deleting,
    onRetry,
    onEdit,
    onDelete,
}: SiteAccessRulesProps) => {
    const theme = useTheme();

    return (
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
                    <View style={styles.ruleRow}>
                        <View style={styles.ruleDetails}>
                        <C.Typography
                            text={`${type ?? 'Site access'} · ${rule.approved ? 'Approved' : 'Awaiting approval'}`}
                            style={styles.sectionTitle}
                        />
                        <C.Typography
                            text={type ? H.displayRuleSummary(rule, type) : 'This rule type is not supported by this app.'}
                            variant="caption"
                        />
                        </View>
                        <View style={styles.ruleActions}>
                            <C.Buttons.Ghost
                                accessibilityLabel={`Edit ${type ?? 'site access'} rule`}
                                icon={<Pencil color={theme.button} size={18} />}
                                style={styles.ruleActionButton}
                                isDisabled={deleting}
                                onPress={() => onEdit(rule)}
                            />
                            <C.Buttons.Ghost
                                accessibilityLabel={`Delete ${type ?? 'site access'} rule`}
                                icon={<Trash2 color={theme.buttonDanger} size={18} />}
                                style={styles.ruleActionButton}
                                isDisabled={deleting}
                                onPress={() => onDelete(rule)}
                            />
                        </View>
                    </View>
                </View>
            );
        })}
    </>
    );
};
