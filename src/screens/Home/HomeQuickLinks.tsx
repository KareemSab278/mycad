import {
  BellRing,
  CalendarDays,
  ChevronRight,
  MessageCircleText,
  PcCase,
  ShieldUser
} from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import * as C from '../../components';
import { useTheme } from '../../hooks/use-theme';
import type { Profile } from '../../types';

export type HomeQuickLinkRoute = 'Machines' | 'Access' | 'Support';

type Props = {
  onNavigate: (destination: HomeQuickLinkRoute) => void;
  onOpenAccountModal: () => void;
  profile: Profile | null;
};

export const HomeQuickLinks = ({ onNavigate, onOpenAccountModal, profile }: Props) => {
  const theme = useTheme();
  const HAS_PRIVS = {
    canEditDelivery: profile?.can_edit_delivery === true,
    canViewMachines: profile?.can_view_machines === true,
    canRequestService: profile?.can_request_service === true,
    canEditAccessRules: profile?.can_edit_access_rules === true,
  };
  const links = [
    {
      title: 'Edit my next delivery',
      description: 'Manage your upcoming delivery schedule.',
      Icon: CalendarDays,
      onPress: () => onNavigate('Support'),
      visible: HAS_PRIVS.canEditDelivery,
    },
    {
      title: 'Upcoming service notifications',
      description: 'Review service activity for your machines.',
      Icon: BellRing,
      onPress: () => onNavigate('Machines'),
      visible: HAS_PRIVS.canViewMachines,
    },
    {
      title: 'View my account',
      description: 'View your account information or sign out.',
      Icon: ShieldUser,
      onPress: onOpenAccountModal,
      visible: true,
    },
    {
      title: 'Support actions',
      description: 'View service calls and account support.',
      Icon: MessageCircleText,
      onPress: () => onNavigate('Support'),
      visible: HAS_PRIVS.canRequestService,
    },
    {
      title: 'View my machines',
      description: 'Browse machines linked to your accounts.',
      Icon: PcCase,
      onPress: () => onNavigate('Machines'),
      visible: HAS_PRIVS.canViewMachines,
    },
    {
      title: 'Site access settings',
      description: 'Manage access rules for your sites.',
      Icon: ShieldUser,
      onPress: () => onNavigate('Access'),
      visible: HAS_PRIVS.canEditAccessRules,
    },
  ];

  return (
    <C.Box title="What would you like to do today?" style={styles.box}>
      <ScrollView
        nestedScrollEnabled
        showsVerticalScrollIndicator
        style={styles.scroll}
        contentContainerStyle={styles.grid}
      >
        {links.filter(({ visible }) => visible).map(({ title, description, Icon, onPress }) => (
          <Pressable
            key={title}
            accessibilityRole="button"
            accessibilityLabel={title}
            onPress={onPress}
            style={({ pressed }) => [
              styles.link,
              {
                backgroundColor: theme.background,
                borderColor: theme.border,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <View style={[styles.icon, { backgroundColor: theme.backgroundSelected }]}>
              <Icon size={20} color={theme.button} />
            </View>
            <View style={styles.linkText}>
              <C.Typography text={title} variant="title" />
              <C.Typography text={description} variant="caption" />
            </View>
            <ChevronRight size={18} color={theme.textSecondary} />
          </Pressable>
        ))}
      </ScrollView>
    </C.Box>
  );
};

const styles = StyleSheet.create({
  box: {
    maxHeight: 400,
  },
  grid: {
    flexDirection: 'column',
    gap: 12,
  },
  scroll: {
    flexGrow: 0,
    maxHeight: 320,
  },
  link: {
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 10,
    minHeight: 112,
    padding: 12,
    width: '100%',
  },
  icon: {
    alignItems: 'center',
    borderRadius: 10,
    height: 38,
    justifyContent: 'center',
    width: 38,
  },
  linkText: {
    flex: 1,
    gap: 4,
  },
});
