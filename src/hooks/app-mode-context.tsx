import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Try } from '../helpers/ls';
import type { AppMode, UserRole } from '../types';

const APP_MODE_STORAGE_KEY = 'app-mode';
const HARDCODED_USER_ROLE: UserRole = 'both';

type AppModeContextValue = {
  userRole: UserRole;
  mode: AppMode;
  availableModes: readonly AppMode[];
  loading: boolean;
  setMode: (mode: AppMode) => Promise<void>;
};

const AppModeContext = createContext<AppModeContextValue | null>(null);

const getAvailableModes = (role: UserRole): readonly AppMode[] => {
  if (role === 'both') return ['engineer', 'customer'];
  return [role];
};

const getDefaultMode = (role: UserRole): AppMode =>
  role === 'customer' ? 'customer' : 'engineer';

export const AppModeProvider = ({ children }: { children: React.ReactNode }) => {
  const userRole = HARDCODED_USER_ROLE;
  const availableModes = useMemo(() => getAvailableModes(userRole), [userRole]);
  const defaultMode = getDefaultMode(userRole);
  const [mode, setCurrentMode] = useState<AppMode>(defaultMode);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const loadMode = async () => {
      try {
        const savedMode: unknown = await Try.get(APP_MODE_STORAGE_KEY);
        const initialMode =
          savedMode === 'customer' || savedMode === 'engineer'
            ? savedMode
            : defaultMode;
        const resolvedMode = availableModes.includes(initialMode)
          ? initialMode
          : defaultMode;

        if (active) {
          setCurrentMode(resolvedMode);
          if (resolvedMode !== savedMode) {
            await Try.save(APP_MODE_STORAGE_KEY, resolvedMode);
          }
        }
      } catch (error) {
        console.error('Unable to load the saved app mode:', error);
        if (active) setCurrentMode(defaultMode);
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadMode();
    return () => {
      active = false;
    };
  }, [availableModes, defaultMode]);

  const setMode = useCallback(async (nextMode: AppMode) => {
    if (!availableModes.includes(nextMode)) {
      console.error(`The ${nextMode} mode is not available for this user.`);
      return;
    }
    setCurrentMode(nextMode);
    await Try.save(APP_MODE_STORAGE_KEY, nextMode);
  }, [availableModes]);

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
