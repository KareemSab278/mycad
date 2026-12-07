import { createContext, useContext, useEffect, useState } from 'react';
import { User } from '../api';
import type { Profile } from '../types';

type UserProfileContextValue = {
  profile: Profile | null;
  loading: boolean;
  error: string;
};

const UserProfileContext = createContext<UserProfileContextValue | null>(null);

export const UserProfileProvider = ({ children }: { children: React.ReactNode }) => {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    void User.GetInfo(controller.signal)
      .then((user) => {
        if (active) setProfile(user);
      })
      .catch((cause: unknown) => {
        if (active) {
          console.error('Unable to load signed-in user information:', cause);
          setError('Unable to load your user profile. Please try again later.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  return (
    <UserProfileContext.Provider value={{ profile, loading, error }}>
      {children}
    </UserProfileContext.Provider>
  );
};

export const useUserProfile = () => {
  const context = useContext(UserProfileContext);
  if (!context) throw new Error('useUserProfile must be used within UserProfileProvider.');
  return context;
};
