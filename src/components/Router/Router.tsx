import { useRouter } from 'expo-router';
import { House, Menu as MenuIcon, MessageCircleText, PcCase, ShieldUser, UserRound } from 'lucide-react-native';
import type { ComponentType } from 'react';
import { useEffect, useState } from 'react';
import { Platform, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { useKeyboardState } from 'react-native-keyboard-controller';
import Animated, {
  Easing,
  SlideInLeft,
  SlideInRight,
  SlideOutLeft,
  SlideOutRight,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as C from '../../components';
import { useAccountSelection } from '../../hooks/account-selection-context';
import { useTheme } from '../../hooks/use-theme';
import { useUserProfile } from '../../hooks/user-profile-context';
import { Access } from '../../screens/Access';
import { Account } from '../../screens/Account';
// import { ComponentsDemo } from '../../screens/ComponentsDemo';
import { Home } from '../../screens/Home';
import type { HomeQuickLinkRoute } from '../../screens/Home/HomeQuickLinks';
import { Machines } from '../../screens/Machines';
import { Support } from '../../screens/Support';
import { Button } from '../Buttons/Buttons';
import { styles } from './style';

const ANIMATION_DURATION = 100;

const routes = [
  { label: 'Home', Screen: Home, Icon: House },
  { label: 'Account', Screen: Account, Icon: UserRound },
  { label: 'Machines', Screen: Machines, Icon: PcCase },
  { label: 'Access', tabLabel: 'Site', Screen: Access, Icon: ShieldUser },
  { label: 'Support', Screen: Support, Icon: MessageCircleText },
  // { label: 'Components Demo', Screen: ComponentsDemo, Icon: CircleQuestionMark },
];

type Route = (typeof routes)[number];
type ScreenProps = {
  onOpenSupport?: () => void;
  onOpenMachine?: (
    accountId: string,
    machineId: string,
    intent?: 'service_history',
  ) => void;
  onNavigate?: (destination: HomeQuickLinkRoute) => void;
};

const LandscapeNavigation = ({
  routes,
  activeRoute,
  onSelectRoute,
}: {
  routes: Route[];
  activeRoute: Route;
  onSelectRoute: (route: Route) => void;
}) => {
  const theme = useTheme();
  const [navigationOpen, setNavigationOpen] = useState(false);

  return (
    <>
      <View style={styles.navigationHeader}>
        <Button
          accessibilityLabel="Open navigation"
          icon={<MenuIcon size={24} color={theme.text} />}
          variant="secondary"
          onPress={() => setNavigationOpen(true)}
          style={styles.navigationMenuButton}
        />
      </View>
      <C.Modal visible={navigationOpen} onClose={() => setNavigationOpen(false)}>
        {routes.map((route) => (
          <Button
            key={route.label}
            icon={
              <route.Icon
                size={30}
                color={route === activeRoute ? theme.background : theme.textSecondary}
              />
            }
            label={route.label}
            variant={route === activeRoute ? 'primary' : 'secondary'}
            onPress={() => {
              setNavigationOpen(false);
              onSelectRoute(route);
            }}
          />
        ))}
      </C.Modal>
    </>
  );
};

export const Router = () => {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const { width, height } = useWindowDimensions();
  const keyboardVisible = useKeyboardState((state) => state.isVisible);
  const { profile } = useUserProfile();
  const { selectedAccountId } = useAccountSelection();
  const landscapeWeb = Platform.OS === 'web' && width > height;
  const visibleRoutes = routes.filter((route) => {
    if (route.label === 'Home') return true;
    if (route.label === 'Account') return true;
    if (route.label === 'Machines') return profile?.can_view_machines === true;
    if (route.label === 'Access') return profile?.can_edit_access_rules === true;
    return Boolean(
      profile?.can_view_machines ||
      profile?.can_request_service ||
      profile?.can_edit_delivery ||
      profile?.can_edit_care_schedule
    );
  });
  const [activeRoute, setActiveRoute] = useState<Route>(routes[0]);
  const [transitionDirection, setTransitionDirection] = useState<1 | -1>(1);
  const [hasNavigated, setHasNavigated] = useState(false);
  const [pendingRoute, setPendingRoute] = useState<Route | null>(null);
  const ActiveScreen = activeRoute.Screen as ComponentType<ScreenProps>;
  const selectRoute = (route: Route) => {
    if (pendingRoute) return;

    if (!visibleRoutes.includes(route)) return;
    const currentIndex = visibleRoutes.indexOf(activeRoute);
    const nextIndex = visibleRoutes.indexOf(route);
    if (nextIndex === currentIndex) return;

    setTransitionDirection(nextIndex > currentIndex ? 1 : -1);
    setHasNavigated(true);
    setPendingRoute(route);
  };
  const swipeGesture = usePanGesture({
    enabled: pendingRoute === null,
    activeOffsetX: [-15, 15],
    failOffsetY: [-15, 15],
    runOnJS: true,
    onDeactivate: (event) => {
      if (
        event.canceled ||
        Math.abs(event.translationX) < 10 ||
        Math.abs(event.translationX) <= Math.abs(event.translationY)
      ) {
        return;
      }

      const currentIndex = visibleRoutes.indexOf(activeRoute);
      const nextIndex = currentIndex + (event.translationX < 0 ? 1 : -1);
      if (nextIndex >= 0 && nextIndex < visibleRoutes.length) {
        selectRoute(visibleRoutes[nextIndex]);
      }
    },
  });
  const openSupport = () => {
    const supportRoute = routes.find((route) => route.label === 'Support');
    if (supportRoute) selectRoute(supportRoute);
  };
  const navigate = (destination: HomeQuickLinkRoute) => {
    if (destination === 'DeliveryScheduleEditor') {
      router.push({
        pathname: '/DeliveryScheduleEditor',
        params: selectedAccountId ? { account_id: selectedAccountId } : {},
      });
      return;
    }
    router.push({
      pathname: '/Machines',
      params: { intent: 'report_fault' },
    });
  };
  const openMachine = (
    accountId: string,
    machineId: string,
    intent?: 'service_history',
  ) => {
    if (profile?.can_view_machines !== true) return;
    router.push({
      pathname: '/MachineDetails',
      params: {
        account_id: accountId,
        machine_id: machineId,
        ...(intent ? { intent } : {}),
      },
    });
  };

  useEffect(() => {
    if (!pendingRoute) return;

    const frame = requestAnimationFrame(() => {
      setActiveRoute(pendingRoute);
      setPendingRoute(null);
    });

    return () => cancelAnimationFrame(frame);
  }, [pendingRoute]);

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {landscapeWeb && !keyboardVisible && (
        <LandscapeNavigation
          routes={visibleRoutes}
          activeRoute={activeRoute}
          onSelectRoute={selectRoute}
        />
      )}
      <GestureDetector gesture={swipeGesture}>
        <Animated.View
          key={activeRoute.label}
          entering={
            hasNavigated
              ? transitionDirection > 0
                ? SlideInRight.duration(ANIMATION_DURATION).easing(Easing.out(Easing.ease))
                : SlideInLeft.duration(ANIMATION_DURATION).easing(Easing.out(Easing.ease))
              : undefined
          }
          exiting={
            pendingRoute
              ? transitionDirection > 0
                ? SlideOutLeft.duration(ANIMATION_DURATION).easing(Easing.in(Easing.ease))
                : SlideOutRight.duration(ANIMATION_DURATION).easing(Easing.in(Easing.ease))
              : undefined
          }
          style={[styles.content, { backgroundColor: theme.background }]}
        >
          <ActiveScreen
            onOpenSupport={openSupport}
            onOpenMachine={openMachine}
            onNavigate={navigate}
          />
        </Animated.View>
      </GestureDetector>
      {!landscapeWeb && !keyboardVisible && visibleRoutes.length > 1 && <View
        style={[
          styles.navigation,
          { backgroundColor: theme.backgroundElement, borderTopColor: theme.border },
          { paddingBottom: Math.max(insets.bottom, 16) },
        ]}
      >
        {visibleRoutes.map((route) => (
          <Button
            key={route.label}
            accessibilityLabel={('tabLabel' in route && route.tabLabel) || route.label}
            accessibilityRole="tab"
            accessibilityState={{ selected: route === activeRoute }}
            icon={
              <View style={{ alignItems: 'center', gap: 1 }}>
                <route.Icon
                  size={20}
                  color={route === activeRoute ? theme.button : theme.textSecondary}
                />
                <C.Typography
                  text={('tabLabel' in route && route.tabLabel) || route.label}
                  variant="caption"
                  style={{ color: route === activeRoute ? theme.button : theme.textSecondary }}
                />
              </View>
            }
            variant="ghost"
            style={styles.navigationButton}
            onPress={() => selectRoute(route)}
          />
        ))}
      </View>}
    </View>
  );
};