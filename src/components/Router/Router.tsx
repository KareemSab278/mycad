import { useRouter } from 'expo-router';
import { ClipboardList, House, Map, Menu as MenuIcon, MessageCircleText, PcCase, ShieldUser, UserRound } from 'lucide-react-native';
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
import { Auth } from '../../api';
import * as C from '../../components';
import { useAccountSelection } from '../../hooks/account-selection-context';
import { useAppMode } from '../../hooks/app-mode-context';
import { useAuth } from '../../hooks/auth-context';
import { useTheme } from '../../hooks/use-theme';
import { useUserProfile } from '../../hooks/user-profile-context';
import type {
  AppMode,
  EngineerCallListType,
  EngineerCallSummary,
  EngineerMachineSummary,
} from '../../types';
import { Access } from '../../screens/Access';
import { Account } from '../../screens/Account';
// import { ComponentsDemo } from '../../screens/ComponentsDemo';
import { Home } from '../../screens/Home';
import type { HomeQuickLinkRoute } from '../../screens/Home/HomeQuickLinks';
import {
  EngineerCallDetails,
  EngineerCalls,
  EngineerHome,
  EngineerMachineDetails,
  EngineerMachines,
  EngineerMaps,
  type EngineerDestination,
} from '../../screens/Engineer';
import { Machines } from '../../screens/Machines';
import { Support } from '../../screens/Support';
import { Button } from '../Buttons/Buttons';
import { styles } from './style';

const ANIMATION_DURATION = 100;

const customerRoutes = [
  { key: 'home', label: 'Home', Screen: Home, Icon: House },
  { key: 'account', label: 'Account', Screen: Account, Icon: UserRound },
  { key: 'machines', label: 'Machines', Screen: Machines, Icon: PcCase },
  { key: 'access', label: 'Access', tabLabel: 'Site', Screen: Access, Icon: ShieldUser },
  { key: 'support', label: 'Support', Screen: Support, Icon: MessageCircleText },
  // { label: 'Components Demo', Screen: ComponentsDemo, Icon: CircleQuestionMark },
] as const;

const engineerRoutes = [
  { key: 'home', label: 'Home', Screen: EngineerHome, Icon: House },
  { key: 'calls', label: 'Service Calls', Screen: EngineerCalls, Icon: ClipboardList },
  { key: 'machines', label: 'Machines', Screen: EngineerMachines, Icon: PcCase },
  { key: 'maps', label: 'Maps', Screen: EngineerMaps, Icon: Map },
] as const;

type Route = (typeof customerRoutes)[number] | (typeof engineerRoutes)[number];
type ScreenProps = {
  onOpenSupport?: () => void;
  onOpenMachine?: (
    accountId: string,
    machineId: string,
    intent?: 'service_history',
  ) => void;
  onNavigate?: (
    destination: HomeQuickLinkRoute | EngineerDestination,
    callQueue?: EngineerCallListType,
  ) => void;
  onOpenCallDetails?: (call: EngineerCallSummary) => void;
  onOpenMachineDetails?: (machine: EngineerMachineSummary) => void;
  call?: EngineerCallSummary | null;
  machine?: EngineerMachineSummary | null;
  initialMachineNumber?: string | null;
  initialQueue?: EngineerCallListType;
  onCreateCall?: (machineId: string) => void;
  onBack?: () => void;
  initialMapView?: 'calls' | 'filters';
  onMapViewChange?: (view: 'calls' | 'filters') => void;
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
  const { profile, loading: profileLoading, error: profileError } = useUserProfile();
  const { accounts, selectedAccountId } = useAccountSelection();
  const { mode, userRole, loading: modeLoading, setMode } = useAppMode();
  const { setStatus } = useAuth();
  const landscapeWeb = Platform.OS === 'web' && width > height;
  const routes: Route[] = mode === 'engineer' ? [...engineerRoutes] : [...customerRoutes];
  const visibleRoutes = mode === 'engineer' ? routes : routes.filter((route) => {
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
  const [activeRouteKey, setActiveRouteKey] = useState('home');
  const [transitionDirection, setTransitionDirection] = useState<1 | -1>(1);
  const [hasNavigated, setHasNavigated] = useState(false);
  const [pendingRoute, setPendingRoute] = useState<Route | null>(null);
  const [engineerSubPage, setEngineerSubPage] = useState<'callDetails' | 'machineDetails' | null>(null);
  const [selectedEngineerCall, setSelectedEngineerCall] = useState<EngineerCallSummary | null>(null);
  const [selectedEngineerMachine, setSelectedEngineerMachine] = useState<EngineerMachineSummary | null>(null);
  const [pendingMachineCall, setPendingMachineCall] = useState<string | null>(null);
  const [callsScreenInstance, setCallsScreenInstance] = useState(0);
  const [initialEngineerCallQueue, setInitialEngineerCallQueue] = useState<EngineerCallListType>(1);
  const [engineerMapInitialView, setEngineerMapInitialView] = useState<'calls' | 'filters'>('calls');
  const [accountModalVisible, setAccountModalVisible] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState(false);
  const activeRoute = routes.find((route) => route.key === activeRouteKey) ?? routes[0] as Route;
  const isEngineerSubPage = mode === 'engineer' && engineerSubPage !== null;
  const ActiveScreen = isEngineerSubPage
    ? (engineerSubPage === 'callDetails' ? EngineerCallDetails : EngineerMachineDetails) as ComponentType<ScreenProps>
    : activeRoute.Screen as ComponentType<ScreenProps>;
  const selectRoute = (route: Route) => {
    if (pendingRoute) return;

    if (!visibleRoutes.some(({ key }) => key === route.key)) return;
    const currentIndex = visibleRoutes.findIndex(({ key }) => key === activeRoute.key);
    const nextIndex = visibleRoutes.indexOf(route);
    if (nextIndex === currentIndex) return;

    if (route.key !== 'calls') setPendingMachineCall(null);
    setTransitionDirection(nextIndex > currentIndex ? 1 : -1);
    setHasNavigated(true);
    setEngineerSubPage(null);
    setPendingRoute(route);
  };
  const openEngineerCall = (call: EngineerCallSummary) => {
    setSelectedEngineerCall(call);
    setEngineerSubPage('callDetails');
  };
  const openEngineerMachine = (machine: EngineerMachineSummary) => {
    setSelectedEngineerMachine(machine);
    setEngineerSubPage('machineDetails');
  };
  const createCallForMachine = (machineId: string) => {
    setPendingMachineCall(machineId);
    setCallsScreenInstance((instance) => instance + 1);
    const callsRoute = engineerRoutes.find(({ key }) => key === 'calls');
    if (callsRoute) selectRoute(callsRoute);
  };
  const swipeGesture = usePanGesture({
    enabled: pendingRoute === null && !isEngineerSubPage,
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
    const supportRoute = routes.find((route) => route.key === 'support');
    if (supportRoute) selectRoute(supportRoute);
  };
  const navigate = (
    destination: HomeQuickLinkRoute | EngineerDestination,
    callQueue?: EngineerCallListType,
  ) => {
    if (destination === 'DeliveryScheduleEditor') {
      router.push({
        pathname: '/DeliveryScheduleEditor',
        params: selectedAccountId ? { account_id: selectedAccountId } : {},
      });
      return;
    }
    if (destination === 'ReportFault') {
      router.push({
        pathname: '/Machines',
        params: { intent: 'report_fault' },
      });
      return;
    }
    const routeKey = destination === 'filterDueMap' ? 'maps' : destination;
    if (destination === 'calls') setInitialEngineerCallQueue(callQueue ?? 1);
    if (destination === 'filterDueMap') setEngineerMapInitialView('filters');
    else if (destination === 'maps') setEngineerMapInitialView('calls');
    const route = engineerRoutes.find(({ key }) => key === routeKey);
    if (route) selectRoute(route);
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
      setActiveRouteKey(pendingRoute.key);
      setPendingRoute(null);
    });

    return () => cancelAnimationFrame(frame);
  }, [pendingRoute]);

  const handleModeSwitch = async (nextMode: AppMode) => {
    setActiveRouteKey('home');
    setEngineerSubPage(null);
    setSelectedEngineerCall(null);
    setSelectedEngineerMachine(null);
    setPendingMachineCall(null);
    await setMode(nextMode);
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    setSignOutError(false);
    try {
      await Auth.LogOut();
      setStatus('signedOut');
      router.replace('/signIn');
    } catch (error) {
      console.error('Unable to sign out:', error);
      setSignOutError(true);
    } finally {
      setSigningOut(false);
    }
  };

  if (profileError) {
    return (
      <C.Container>
        <C.Alert
          tone="error"
          title="Profile unavailable"
          message={profileError}
        />
      </C.Container>
    );
  }
  if (profileLoading || modeLoading) return <C.Loader />;

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {landscapeWeb && !keyboardVisible && !isEngineerSubPage && (
        <LandscapeNavigation
          routes={visibleRoutes}
          activeRoute={activeRoute}
          onSelectRoute={selectRoute}
        />
      )}
      <GestureDetector gesture={swipeGesture}>
        <Animated.View
          key={
            isEngineerSubPage
              ? engineerSubPage
              : activeRoute.key === 'calls'
                ? `calls-${callsScreenInstance}`
                : activeRoute.key
          }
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
            onOpenCallDetails={openEngineerCall}
            onOpenMachineDetails={openEngineerMachine}
            call={selectedEngineerCall}
            machine={selectedEngineerMachine}
            initialMachineNumber={pendingMachineCall}
            initialQueue={initialEngineerCallQueue}
            onCreateCall={createCallForMachine}
            onBack={() => setEngineerSubPage(null)}
            initialMapView={engineerMapInitialView}
            onMapViewChange={setEngineerMapInitialView}
          />
          {!profileLoading && !isEngineerSubPage && activeRoute.key === 'home' ? (
            <View pointerEvents="box-none" style={styles.userButton}>
              <C.UserModal
                visible={accountModalVisible}
                onVisibleChange={setAccountModalVisible}
                email={profile?.email ?? ''}
                userRole={userRole}
                appMode={mode}
                onSwitchMode={handleModeSwitch}
                isAccountAdmin={mode === 'customer' && profile?.is_account_admin === true}
                onManageUsers={() => router.push('/ManageUsers')}
                accountNames={accounts.map((account) => account.company_name)}
                signingOut={signingOut}
                signOutError={signOutError}
                onSignOut={handleSignOut}
              />
            </View>
          ) : null}
        </Animated.View>
      </GestureDetector>
      {!isEngineerSubPage && !landscapeWeb && !keyboardVisible && visibleRoutes.length > 1 && <View
        style={[
          styles.navigation,
          { backgroundColor: theme.backgroundElement, borderTopColor: theme.border },
          { paddingBottom: Math.max(insets.bottom, 16) },
        ]}
      >
        {visibleRoutes.map((route) => (
          <Button
            key={route.key}
            accessibilityLabel={('tabLabel' in route && route.tabLabel) || route.label}
            accessibilityRole="tab"
            accessibilityState={{ selected: route.key === activeRoute.key }}
            icon={
              <View style={{ alignItems: 'center', gap: 1 }}>
                <route.Icon
                  size={20}
                  color={route.key === activeRoute.key ? theme.button : theme.textSecondary}
                />
                <C.Typography
                  text={('tabLabel' in route && route.tabLabel) || route.label}
                  variant="caption"
                  style={{ color: route.key === activeRoute.key ? theme.button : theme.textSecondary }}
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