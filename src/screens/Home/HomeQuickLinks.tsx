import { CalendarDays, History, Wrench } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import * as C from '../../components';
import { useTheme } from '../../hooks/use-theme';
import type { Profile } from '../../types';

export type HomeQuickLinkRoute = 'DeliveryScheduleEditor' | 'ReportFault';

type Props = {
  onNavigate: (destination: HomeQuickLinkRoute) => void;
  onOpenServiceCalls: () => void;
  onShowInvoices: () => void;
  profile: Profile | null;
};

export const HomeQuickLinks = ({
  onNavigate,
  onOpenServiceCalls,
  onShowInvoices,
  profile,
}: Props) => {
  const theme = useTheme();
  const actions = [
    {
      title: 'Invoices',
      description: 'Review your recent invoice history and open an invoice.',
      Icon: History,
      onPress: onShowInvoices,
      visible: profile?.can_view_invoices === true,
    },
    {
      title: 'Next delivery',
      description: 'Edit your next eligible delivery.',
      Icon: CalendarDays,
      onPress: () => onNavigate('DeliveryScheduleEditor'),
      visible: profile?.can_edit_delivery === true,
    },
    {
      title: 'Report a fault',
      description: 'Choose a machine and tell us what happened.',
      Icon: Wrench,
      onPress: () => onNavigate('ReportFault'),
      visible: profile?.can_view_machines === true && profile.can_request_service === true,
    },
    {
      title: 'Service calls',
      description: 'Review recent calls for the selected account.',
      Icon: History,
      onPress: onOpenServiceCalls,
      visible: profile?.can_view_machines === true,
    },
  ].filter(({ visible }) => visible);

  if (actions.length === 0) return null;

  return (
    <C.Box title="Quick actions">
      <View style={styles.grid}>
        {actions.map(({ title, description, Icon, onPress, visible }) => (
          <Pressable
            key={title}
            accessibilityRole="button"
            accessibilityLabel={title}
            accessibilityHint={description}
            onPress={onPress}
            style={({ pressed }) => [
              styles.action,
              {
                backgroundColor: theme.background,
                borderColor: theme.border,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <View style={[styles.icon, { backgroundColor: theme.backgroundSelected }]}>
              <Icon size={22} color={theme.button} />
            </View>
            <C.Typography text={title} variant="body" />
          </Pressable>
        ))}
      </View>
    </C.Box>
  );
};

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  action: {
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    flexBasis: '45%',
    flexGrow: 1,
    gap: 8,
    justifyContent: 'center',
    minHeight: 96,
    padding: 10,
  },
  icon: {
    alignItems: 'center',
    borderRadius: 10,
    height: 42,
    justifyContent: 'center',
    width: 42,
  },
});
