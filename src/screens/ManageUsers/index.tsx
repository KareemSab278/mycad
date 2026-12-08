import { useState } from 'react';
import { Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { User } from '../../api';
import * as C from '../../components';
import { useUserProfile } from '../../hooks/user-profile-context';
import type { Profile } from '../../types';

const permissions: { key: keyof Profile; label: string }[] = [
  { key: 'is_account_admin', label: 'Account administrator' },
  { key: 'is_sub_account', label: 'Sub-account user' },
  { key: 'can_view_invoices', label: 'View invoices' },
  { key: 'can_edit_access_rules', label: 'Edit access rules' },
  { key: 'can_view_machines', label: 'View machines' },
  { key: 'can_request_service', label: 'Request service' },
  { key: 'can_edit_delivery', label: 'Edit delivery' },
  { key: 'can_edit_care_schedule', label: 'Edit care schedule' },
];

export const ManageUsers = () => {
  const insets = useSafeAreaInsets();
  const { profile, loading: loadingProfile, error: profileError } = useUserProfile();
  const HAS_PRIVS = profile?.is_account_admin === true;
  const [email, setEmail] = useState('');
  const [user, setUser] = useState<Profile | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');

  const searchUser = async () => {
    const query = email.trim();
    if (!HAS_PRIVS || !query || searching) return;

    setSearching(true);
    setSearchError('');
    setUser(null);
    try {
      setUser(await User.Search(query));
    } catch (error) {
      console.error('Unable to search for a user:', error);
      const status = typeof error === 'object' && error !== null && 'status' in error
        ? error.status
        : undefined;
      setSearchError(status === 404
        ? 'No active user was found with that email address.'
        : status === 403
          ? 'Your account does not have permission to search for users.'
          : error instanceof Error
            ? error.message
            : 'Unable to search for this user. Please try again.');
    } finally {
      setSearching(false);
    }
  };

  if (loadingProfile) return <C.Loader />;
  if (profileError || !HAS_PRIVS) {
    return (
      <C.Container contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}>
        <C.Alert
          tone="error"
          title={profileError ? 'Profile unavailable' : 'Manage users unavailable'}
          message={profileError || 'Your account does not have permission to manage users.'}
        />
      </C.Container>
    );
  }

  return (
    <C.Container
      contentContainerStyle={{
        paddingTop: Platform.OS === 'ios' ? 16 : insets.top + 16,
      }}
    >
      <View style={{ gap: 16 }}>
        <C.Typography text="Manage users" variant="heading" />
        <C.Box title="Find a user" description="Search using the user's full email address.">
          <C.TextField
            label="Email address"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
            onSubmitEditing={() => { void searchUser(); }}
            returnKeyType="search"
          />
          <C.Buttons.Primary
            label={searching ? 'Searching...' : 'Search'}
            isDisabled={searching || !email.trim()}
            onPress={() => { void searchUser(); }}
          />
          {searchError ? (
            <C.Alert tone="error" title="Search failed" message={searchError} />
          ) : null}
        </C.Box>

        {user ? (
          <C.Box title={`${user.firstname} ${user.lastname}`}>
            <C.Typography text={user.email} variant="body" />
            <C.Typography text={`User ID: ${user.user_id}`} variant="caption" />
            {permissions.map(({ key, label }) => (
              <C.Typography
                key={key}
                text={`${label}: ${user[key] === true ? 'Yes' : 'No'}`}
                variant="body"
              />
            ))}
            <C.Typography
              text="Privilege changes are not available yet because the API update contract has not been provided."
              variant="caption"
            />
          </C.Box>
        ) : null}
      </View>
    </C.Container>
  );
};

export default ManageUsers;
