import { useRouter } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Account, Auth, Machine, User } from '../../api';
import { useAuth } from '../../hooks/auth-context';
import type { AccountInfo, LinkedMachine, Profile } from '../../types';
import * as C from './../../components';
import { HomeQuickLinks, type HomeQuickLinkRoute } from './HomeQuickLinks';

type HomeProps = {
  // leave just incase theres alerts for the machine info or anything for now
  onOpenMachine?: (accountId: string, machineId: string) => void;
  onNavigate: (destination: HomeQuickLinkRoute) => void;
};

export const Home = ({ onNavigate }: HomeProps) => {
  const insets = useSafeAreaInsets();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [accounts, setAccounts] = useState<AccountInfo[]>([]);
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [machineResult, setMachineResult] = useState<{
    accountId: string;
    machines: LinkedMachine[];
    error: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [accountError, setAccountError] = useState('');
  const [accountModalVisible, setAccountModalVisible] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState(false);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const alertsOffset = useRef(0);
  const { setStatus } = useAuth();
  const router = useRouter();

  useEffect(() => {
    let active = true;

    const loadHome = async () => {
      try {
        const [user, linkedAccounts] = await Promise.all([
          User.GetInfo(),
          Account.GetAll(),
        ]);
        if (active) {
          setProfile(user);
          setAccounts(linkedAccounts);
          setSelectedAccountId(linkedAccounts[0]?.account_id ?? '');
        }
      } catch (error) {
        console.error('Unable to load home account information:', error);
        if (active) setAccountError('Unable to load your account information. Please try again later.');
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadHome();
    return () => {
      active = false;
    };
  }, []);

  const selectedAccount = accounts.find((account) => account.account_id === selectedAccountId);
  const selectedMachineResult = machineResult?.accountId === selectedAccountId ? machineResult : null;

  useEffect(() => {
    if (!selectedAccount) return;

    let active = true;
    void Machine.GetAllForAccounts([selectedAccount])
      .then((linkedMachines) => {
        if (active) {
          setMachineResult({
            accountId: selectedAccount.account_id,
            machines: linkedMachines,
            error: '',
          });
        }
      })
      .catch((error: unknown) => {
        console.error('Unable to load installed machines:', error);
        if (active) {
          setMachineResult({
            accountId: selectedAccount.account_id,
            machines: [],
            error: 'Unable to load machines for this account. Please try again later.',
          });
        }
      });

    return () => {
      active = false;
    };
  }, [selectedAccount]);

  const handleSignOut = async () => {
    setSigningOut(true);
    setSignOutError(false);
    try {
      const loggedOut = await Auth.LogOut().then(() => true).catch(() => false);

      if (loggedOut) {
        setStatus('signedOut');
        router.replace('/signIn');
      } else {
        setSignOutError(true);
        console.error('Sign out failed');
      }

    } catch (error) {
      console.error('Unable to sign out:', error);
      setSignOutError(true);
    } finally {
      setSigningOut(false);
    }
  };

  const topPadding = insets.top + 12;

  if (loading) return <C.Loader />;

  return (
    <View style={styles.screen}>
      <C.Container
        scrollViewRef={(scrollView) => { scrollRef.current = scrollView; }}
        contentContainerStyle={{ paddingTop: topPadding, paddingBottom: 76 }}
      >
        <C.Typography text="Home" variant="heading" />
        <HomeQuickLinks onNavigate={onNavigate} onOpenAccountModal={() => setAccountModalVisible(true)} />
        <C.StatusAlerts />
      </C.Container>

      <View pointerEvents="box-none" style={styles.userButton}>
        <C.UserModal
          visible={accountModalVisible}
          onVisibleChange={setAccountModalVisible}
          email={profile?.email ?? ''}
          accountNames={accounts.map(account => account.company_name)}
          signingOut={signingOut}
          signOutError={signOutError}
          onSignOut={async () => { await handleSignOut(); }}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  userButton: {
    bottom: 16,
    position: 'absolute',
    right: 16,
    zIndex: 1,
  },
});
