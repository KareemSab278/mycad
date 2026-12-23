import {
  createContext,
  useCallback,
  useContext,
  useMemo,
} from 'react';
import { useUserProfile } from './user-profile-context';
import type { AppMode, UserRole } from '../types';

type AppModeContextValue = {
  userRole: UserRole;
  mode: AppMode;
  availableModes: readonly AppMode[];
  loading: boolean;
  setMode: (mode: AppMode) => Promise<void>;
};

const AppModeContext = createContext<AppModeContextValue | null>(null);

export const AppModeProvider = ({ children }: { children: React.ReactNode }) => {
  const { profile, loading: profileLoading } = useUserProfile();
  const mode = profile?.mode ?? 'customer';
  const userRole = profile?.mode ?? 'customer';
  const availableModes = useMemo(
    () => profile ? [profile.mode] : [],
    [profile],
  );
  const loading = profileLoading || !profile;

  const setMode = useCallback(async (nextMode: AppMode) => {
    if (!profile || nextMode !== profile.mode) {
      console.error(`The ${nextMode} mode is not available for this user.`);
    }
  }, [profile]);

  const value = useMemo(
    () => ({ userRole, mode, availableModes, loading, setMode }),
    [userRole, mode, availableModes, loading, setMode],
  );

  return <AppModeContext.Provider value={value}>{children}</AppModeContext.Provider>;
};

export const useAppMode = () => {
  const context = useContext(AppModeContext);
  if (!context) throw new Error('useAppMode must be used within AppModeProvider.');
  return context;
};
