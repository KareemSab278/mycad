import {
  BellRing,
  CalendarDays,
  ChevronRight,
  CircleAlert,
  MessageCircleText,
  PcCase,
  ShieldUser,
} from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import * as C from '../../components';
import { useTheme } from '../../hooks/use-theme';

export type HomeQuickLinkRoute = 'Machines' | 'Access' | 'Support';

type Props = {
  onNavigate: (destination: HomeQuickLinkRoute) => void;
  onViewAlerts: () => void;
};

export const HomeQuickLinks = ({ onNavigate, onViewAlerts }: Props) => {
  const theme = useTheme();
  const links = [
    {
      title: 'Edit my next delivery',
      description: 'Manage your upcoming delivery schedule.',
      Icon: CalendarDays,
      onPress: () => onNavigate('Support'),
    },
    {
      title: 'Upcoming service notifications',
      description: 'Review service activity for your machines.',
      Icon: BellRing,
      onPress: () => onNavigate('Machines'),
    },
    {
      title: 'Critical account alerts',
      description: 'Check important updates for your accounts.',
      Icon: CircleAlert,
      onPress: onViewAlerts,
    },
    {
      title: 'Support actions',
      description: 'View service calls and account support.',
      Icon: MessageCircleText,
      onPress: () => onNavigate('Support'),
    },
    {
      title: 'All account machines',
      description: 'Browse machines linked to your accounts.',
      Icon: PcCase,
      onPress: () => onNavigate('Machines'),
    },
    {
      title: 'Site access settings',
      description: 'Manage access rules for your sites.',
      Icon: ShieldUser,
      onPress: () => onNavigate('Access'),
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
        {links.map(({ title, description, Icon, onPress }) => (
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
