import '../global.css';

import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { HeroUINativeProvider } from 'heroui-native';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AlertProvider } from '../components/Alert/Alert';
import { AccountSelectionProvider } from '../hooks/account-selection-context';
import { AppModeProvider, useAppMode } from '../hooks/app-mode-context';
import { AuthProvider, useAuth } from '../hooks/auth-context';
import { ColorSchemeProvider } from '../hooks/color-scheme-context';
import { useColorScheme } from '../hooks/use-color-scheme';
import { UserProfileProvider } from '../hooks/user-profile-context';
import { EngineerNavigationProvider } from '../hooks/engineer-navigation-context';
import type { AppMode } from '../types';
import { SignIn } from '../screens/SignIn';

const backOnlyScreenOptions = {
  headerShown: Platform.OS !== 'android',
  title: '',
  headerBackTitle: Platform.OS === 'ios' ? '' : undefined,
  headerBackButtonDisplayMode: Platform.OS === 'ios' ? 'minimal' : 'default',
  gestureEnabled: Platform.OS === 'ios',
} as const;

const swipeBackScreenOptions = {
  ...backOnlyScreenOptions,
  headerBackVisible: false,
} as const;

const ReauthenticationModal = ({ mode }: { mode: AppMode | null }) => {
  const { reauthenticationRequired, setReauthenticationRequired } = useAuth();
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={reauthenticationRequired}
      transparent
      animationType="fade"
      onRequestClose={() => undefined}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View
          style={{
            flex: 1,
            justifyContent: 'center',
            paddingBottom: Math.max(insets.bottom, 20),
            paddingHorizontal: 20,
            paddingTop: Math.max(insets.top, 20),
            backgroundColor: 'rgba(0, 0, 0, 0.65)',
          }}
        >
          {reauthenticationRequired ? (
            <SignIn
              reauthentication
              {...(mode ? { initialMode: mode } : {})}
              onSignedIn={() => setReauthenticationRequired(false)}
            />
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const AppNavigation = ({
  mode = null,
  modeLoading = true,
}: {
  mode?: AppMode | null;
  modeLoading?: boolean;
}) => {
  const colorScheme = useColorScheme();
  const { status } = useAuth();

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      {status === 'loading' ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator />
        </View>
      ) : (
        <EngineerNavigationProvider>
          <>
            <Stack screenOptions={{ headerShown: false, gestureEnabled: false }}>
              <Stack.Protected guard={status === 'signedIn'}>
                <Stack.Screen name="index" />
              </Stack.Protected>
              <Stack.Protected guard={status === 'signedIn' && !modeLoading && mode === 'customer'}>
                <Stack.Screen name="Access" />
                <Stack.Screen name="AccessRuleEditor" options={backOnlyScreenOptions} />
                <Stack.Screen name="Machines" options={backOnlyScreenOptions} />
                <Stack.Screen name="MachineDetails" options={backOnlyScreenOptions} />
                <Stack.Screen name="Orders" />
                <Stack.Screen name="ComponentsDemo" />
                <Stack.Screen name="ManageUsers" options={backOnlyScreenOptions} />
                <Stack.Screen
                  name="DeliveryScheduleEditor"
                  options={backOnlyScreenOptions}
                />
                <Stack.Screen name="MachineInsights" options={backOnlyScreenOptions} />
                <Stack.Screen name="PDF" options={backOnlyScreenOptions} />
                <Stack.Screen name="Video" options={backOnlyScreenOptions} />
              </Stack.Protected>
              <Stack.Protected guard={status === 'signedIn' && !modeLoading && mode === 'engineer'}>
                <Stack.Screen name="EngineerCallDetails" options={swipeBackScreenOptions} />
                <Stack.Screen name="EngineerMachineDetails" options={swipeBackScreenOptions} />
              </Stack.Protected>
              <Stack.Protected guard={status === 'signedOut'}>
                <Stack.Screen name="signIn" />
              </Stack.Protected>
            </Stack>
            <ReauthenticationModal mode={mode} />
          </>
        </EngineerNavigationProvider>
      )}
    </ThemeProvider>
  );
};

const AuthenticatedAppNavigation = () => {
  const { mode, loading } = useAppMode();
  return <AppNavigation mode={mode} modeLoading={loading} />;
};

const AuthenticatedNavigation = () => {
  const { status } = useAuth();

  return status === 'signedIn' ? (
    <UserProfileProvider>
      <AppModeProvider>
        <AccountSelectionProvider>
          <AuthenticatedAppNavigation />
        </AccountSelectionProvider>
      </AppModeProvider>
    </UserProfileProvider>
  ) : (
    <AppNavigation />
  );
};

export const TabLayout = () => (
  <ColorSchemeProvider>
    <GestureHandlerRootView style={{ flex: 1 }}>
      <KeyboardProvider>
        <HeroUINativeProvider>
          <AlertProvider>
            <AuthProvider>
              <AuthenticatedNavigation />
            </AuthProvider>
          </AlertProvider>
        </HeroUINativeProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  </ColorSchemeProvider>
);

export default TabLayout;
