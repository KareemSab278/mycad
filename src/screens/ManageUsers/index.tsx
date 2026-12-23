import { useEffect, useRef, useState } from 'react';
import { Alert as NativeAlert, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SubUsers, User } from '../../api';
import * as C from '../../components';
import { createIdempotencyKey } from '../../helpers/idempotency';
import { useAccountSelection } from '../../hooks/account-selection-context';
import { useUserProfile } from '../../hooks/user-profile-context';
import type {
  CreateSubUserRequest,
  CustomerPermission,
  InvitationResult,
  ManagedSubUser,
  Profile,
  SubUserId,
  UpdateSubUserPermissionsRequest,
} from '../../types';
import { customerPermissions } from '../../types/subUsers';

const permissionLabels: Record<CustomerPermission, string> = {
  can_view_invoices: 'View invoices',
  can_edit_access_rules: 'Edit access rules',
  can_view_machines: 'View machines',
  can_request_service: 'Request service',
  can_edit_delivery: 'Edit delivery',
  can_edit_care_schedule: 'Edit care schedule',
};

const getActionError = (error: unknown) => {
  const status = typeof error === 'object' && error !== null && 'status' in error
    ? error.status
    : undefined;
  // if (status === 401) return 'Your sign-in is invalid or expired. Sign in again to continue.';
  // if (status === 403) return 'You are not allowed to perform this action or grant that permission.';
  // if (status === 404) return 'This user could not be found or is not eligible for this action.';
  // if (status === 409) return 'This request conflicts with an existing user or account. Check the details and try again.';
  // if (status === 422) return 'Some of the information is invalid. Check the fields and try again.';
  // if (status === 503) return 'Sub-user management is temporarily unavailable. Try again later.';
  // if (status === 0) return 'Unable to reach the service. Check your connection and retry.';
  return error instanceof Error ? error.message : 'The request could not be completed. Please try again.';
};

export const ManageUsers = () => {
  const insets = useSafeAreaInsets();
  const { profile, loading: loadingProfile, error: profileError } = useUserProfile();
  const { accounts, loadingAccounts, accountError } = useAccountSelection();
  const isAdmin = profile?.is_account_admin === true;
  const hasLinkedAccounts = accounts.length > 0;
  const [createEmail, setCreateEmail] = useState('');
  const [verifyEmail, setVerifyEmail] = useState('');
  const [firstname, setFirstname] = useState('');
  const [lastname, setLastname] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');
  const [createdUser, setCreatedUser] = useState<InvitationResult | null>(null);
  const [email, setEmail] = useState('');
  const [user, setUser] = useState<Profile | null>(null);
  const [permissionDraft, setPermissionDraft] = useState<UpdateSubUserPermissionsRequest>({});
  const [managedUsers, setManagedUsers] = useState<ManagedSubUser[]>([]);
  const [managedUsersError, setManagedUsersError] = useState('');
  const [loadingManagedUsers, setLoadingManagedUsers] = useState(true);
  const [reloadManagedUsers, setReloadManagedUsers] = useState(0);
  const [searching, setSearching] = useState(false);
  const [adding, setAdding] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [managementError, setManagementError] = useState('');
  const [managementMessage, setManagementMessage] = useState('');
  const [savingPermissions, setSavingPermissions] = useState(false);
  const [resending, setResending] = useState(false);
  const [removing, setRemoving] = useState(false);
  const pendingWrites = useRef(new Map<string, string>());

  const findActiveManagedUser = (target: Pick<Profile, 'user_id' | 'email'>) =>
    managedUsers.find((managedUser) => (
      managedUser.status === 'active' &&
      (
        String(managedUser.user_id) === String(target.user_id) ||
        managedUser.email.trim().toLowerCase() === target.email.trim().toLowerCase()
      )
    ));

  const getWriteKey = (fingerprint: string) => {
    const key = pendingWrites.current.get(fingerprint) ?? createIdempotencyKey();
    pendingWrites.current.set(fingerprint, key);
    return key;
  };

  const refreshManagedUsers = () => {
    setLoadingManagedUsers(true);
    setManagedUsersError('');
    setReloadManagedUsers((count) => count + 1);
  };

  useEffect(() => {
    if (!isAdmin || loadingAccounts || accountError || !hasLinkedAccounts) return;

    const controller = new AbortController();
    let active = true;

    void SubUsers.GetAll(controller.signal)
      .then(({ users: results }) => {
        if (active) setManagedUsers(results);
      })
      .catch((error: unknown) => {
        if (active) {
          console.error('Unable to load managed sub-users:', error);
          setManagedUsersError(getActionError(error));
        }
      })
      .finally(() => {
        if (active) setLoadingManagedUsers(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [accountError, hasLinkedAccounts, isAdmin, loadingAccounts, reloadManagedUsers]);

  const createSubUser = async () => {
    if (!profile || !isAdmin || !hasLinkedAccounts || creating) return;
    const emailValue = createEmail.trim();
    const confirmation = verifyEmail.trim();
    const first = firstname.trim();
    const last = lastname.trim();
    setCreateError('');

    if (!emailValue || !emailValue.includes('@')) {
      setCreateError('Enter a valid email address.');
      return;
    }
    if (emailValue.toLowerCase() !== confirmation.toLowerCase()) {
      setCreateError('The email addresses do not match.');
      return;
    }
    if (first.length > 32 || last.length > 32) {
      setCreateError('First and last names must be 32 characters or fewer.');
      return;
    }

    const body: CreateSubUserRequest = { email: emailValue };
    if (first) body.firstname = first;
    if (last) body.lastname = last;
    const fingerprint = JSON.stringify({ action: 'create', body });
    const key = getWriteKey(fingerprint);
    setCreating(true);

    try {
      const result = await SubUsers.Create(body, key);
      pendingWrites.current.delete(fingerprint);
      setCreatedUser({
        user_id: result.user_id,
        email_submitted: result.email_submitted,
      });
      refreshManagedUsers();
      setCreateEmail('');
      setVerifyEmail('');
      setFirstname('');
      setLastname('');
      if (!result.email_submitted) {
        setCreateError('The user was created, but the invitation email was not accepted. You can retry it below.');
      }
    } catch (error) {
      console.error('Unable to create sub-user:', error);
      setCreateError(getActionError(error));
    } finally {
      setCreating(false);
    }
  };

  const resendInvitation = async (target: { user_id: SubUserId }) => {
    if (resending) return;
    setManagementError('');
    setManagementMessage('');
    const fingerprint = JSON.stringify({ action: 'invitation', user_id: target.user_id });
    const key = getWriteKey(fingerprint);
    setResending(true);

    try {
      const result = await SubUsers.ResendInvitation(target.user_id, key);
      pendingWrites.current.delete(fingerprint);
      if (createdUser?.user_id === result.user_id) {
        setCreatedUser({ user_id: result.user_id, email_submitted: result.email_submitted });
        if (result.email_submitted) setCreateError('');
      }
      if (!result.email_submitted) {
        setManagementError('The invitation was not accepted by the mail service. You can retry this action.');
        return;
      }
      setManagementMessage('The activation email has been sent.');
    } catch (error) {
      const status = typeof error === 'object' && error !== null && 'status' in error
        ? error.status
        : undefined;
      if (status !== 0) pendingWrites.current.delete(fingerprint);
      console.error('Unable to resend sub-user invitation:', error);
      setManagementError(getActionError(error));
    } finally {
      setResending(false);
    }
  };

  const addUserAsSubUser = async () => {
    if (
      !user ||
      user.is_account_admin ||
      findActiveManagedUser(user) ||
      loadingManagedUsers ||
      managedUsersError ||
      adding
    ) return;
    setManagementError('');
    setManagementMessage('');
    const body = { email: user.email };
    const appendFingerprint = JSON.stringify({ action: 'append', body });
    const appendKey = getWriteKey(appendFingerprint);
    let invitationFingerprint: string | null = null;
    setAdding(true);

    try {
      const result = await SubUsers.Append(body, appendKey);
      pendingWrites.current.delete(appendFingerprint);
      const inheritedPermissions: Record<CustomerPermission, boolean> = {
        can_view_invoices: profile?.can_view_invoices === true,
        can_edit_access_rules: profile?.can_edit_access_rules === true,
        can_view_machines: profile?.can_view_machines === true,
        can_request_service: profile?.can_request_service === true,
        can_edit_delivery: profile?.can_edit_delivery === true,
        can_edit_care_schedule: profile?.can_edit_care_schedule === true,
      };
      setUser((current) => current
        ? {
          ...current,
          user_id: result.user_id,
          is_account_admin: false,
          is_sub_account: true,
          ...inheritedPermissions,
        }
        : current);
      setPermissionDraft(inheritedPermissions);
      setManagedUsers((current) => [
        {
          user_id: result.user_id,
          email: user.email,
          firstname: user.firstname,
          lastname: user.lastname,
          status: 'active',
          permissions: inheritedPermissions,
        },
        ...current.filter((managedUser) => (
          String(managedUser.user_id) !== String(result.user_id) &&
          managedUser.email.trim().toLowerCase() !== user.email.trim().toLowerCase()
        )),
      ]);
      refreshManagedUsers();
      invitationFingerprint = JSON.stringify({
        action: 'invitation',
        user_id: result.user_id,
      });
      const invitationKey = getWriteKey(invitationFingerprint);
      const invitationResult = await SubUsers.ResendInvitation(result.user_id, invitationKey);
      pendingWrites.current.delete(invitationFingerprint);
      if (!invitationResult.email_submitted) {
        setManagementError('The invitation was not accepted by the mail service. You can retry.');
        return;
      }
      setManagementMessage('User added as a sub-user. The activation email has been sent.');
    } catch (error) {
      const status = typeof error === 'object' && error !== null && 'status' in error
        ? error.status
        : undefined;
      if (status !== 0) {
        pendingWrites.current.delete(appendFingerprint);
        if (invitationFingerprint) pendingWrites.current.delete(invitationFingerprint);
      }
      console.error('Unable to reattach sub-user and send invitation:', error);
      setManagementError(getActionError(error));
    } finally {
      setAdding(false);
    }
  };

  const searchUser = async () => {
    const query = email.trim();
    if (!isAdmin || !query || searching || adding) return;

    setSearching(true);
    setSearchError('');
    setManagementError('');
    setManagementMessage('');
    setUser(null);
    setPermissionDraft({});
    try {
      const foundUser = await User.Search(query);
      const linkedUser = findActiveManagedUser(foundUser);
      const managedProfile = linkedUser
        ? {
          ...foundUser,
          user_id: linkedUser.user_id,
          is_sub_account: true,
          ...linkedUser.permissions,
        }
        : foundUser;
      const draft: UpdateSubUserPermissionsRequest = {};
      for (const permission of customerPermissions) {
        draft[permission] = managedProfile[permission];
      }
      setUser(managedProfile);
      setPermissionDraft(draft);
    } catch (error) {
      console.error('Unable to search for a user:', error);
      setSearchError(getActionError(error));
    } finally {
      setSearching(false);
    }
  };

  const updatePermissions = async () => {
    if (!user?.is_sub_account || user.is_account_admin || user.user_id === null || savingPermissions) return;
    const changes: UpdateSubUserPermissionsRequest = {};
    for (const permission of customerPermissions) {
      const nextValue = permissionDraft[permission];
      if (nextValue !== undefined && nextValue !== user[permission]) {
        changes[permission] = nextValue;
      }
    }
    if (Object.keys(changes).length === 0) return;

    setManagementError('');
    setManagementMessage('');
    const fingerprint = JSON.stringify({
      action: 'permissions',
      user_id: user.user_id,
      body: changes,
    });
    const key = getWriteKey(fingerprint);
    setSavingPermissions(true);

    try {
      await SubUsers.UpdatePermissions(user.user_id, changes, key);
      pendingWrites.current.delete(fingerprint);
      setUser((current) => current ? { ...current, ...changes } : current);
      setManagedUsers((current) => current.map((managedUser) => (
        String(managedUser.user_id) === String(user.user_id)
          ? { ...managedUser, permissions: { ...managedUser.permissions, ...changes } }
          : managedUser
      )));
      setManagementMessage('Permissions have been updated.');
    } catch (error) {
      console.error('Unable to update sub-user permissions:', error);
      setManagementError(getActionError(error));
    } finally {
      setSavingPermissions(false);
    }
  };

  const removeSubUser = async (target: Profile) => {
    if (target.user_id === null || removing) return;
    setManagementError('');
    setManagementMessage('');
    const fingerprint = JSON.stringify({ action: 'remove', user_id: target.user_id });
    const key = getWriteKey(fingerprint);
    setRemoving(true);

    try {
      await SubUsers.Remove(target.user_id, key);
      pendingWrites.current.delete(fingerprint);
      setUser(null);
      setPermissionDraft({});
      refreshManagedUsers();
      setManagementMessage('The user’s access has been removed. Search for their email to add them again later.');
    } catch (error) {
      console.error('Unable to remove sub-user access:', error);
      setManagementError(getActionError(error));
    } finally {
      setRemoving(false);
    }
  };

  const confirmRemove = (target: Profile) => {
    NativeAlert.alert(
      'Remove sub-user access?',
      `${target.email} will lose linked accounts and permissions, and existing sessions will be invalidated.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove access',
          style: 'destructive',
          onPress: () => { void removeSubUser(target); },
        },
      ],
    );
  };

  const permissionChanges = user
    ? customerPermissions.some((permission) => permissionDraft[permission] !== user[permission])
    : false;

  const editManagedUser = (managedUser: ManagedSubUser) => {
    if (managedUser.status !== 'active') return;
    const managedProfile: Profile = {
      mode: 'customer',
      user_id: managedUser.user_id,
      email: managedUser.email,
      firstname: managedUser.firstname,
      lastname: managedUser.lastname,
      is_account_admin: false,
      is_sub_account: true,
      ...managedUser.permissions,
    };
    setUser(managedProfile);
    setPermissionDraft(managedUser.permissions);
    setEmail(managedUser.email);
    setManagementError('');
    setManagementMessage('');
  };

  if (loadingProfile || loadingAccounts) return <C.Loader />;
  if (profileError || accountError || !isAdmin || !hasLinkedAccounts) {
    return (
      <C.Container contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}>
        <C.Alert
          tone="error"
          title={profileError || accountError ? 'Account unavailable' : 'Manage users unavailable'}
          message={profileError || accountError || (!hasLinkedAccounts
            ? 'An account administrator must have at least one linked account to manage sub-users.'
            : 'Only an active account administrator can manage sub-users.')}
        />
      </C.Container>
    );
  }

  return (
    <C.Container contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingTop: insets.top + 12 }}>
      <View style={{ gap: 16, marginTop: 40, paddingBottom: 32 }}>
        <C.Typography text="Manage users" variant="heading" />
        <C.Box
          title="Create a sub-user"
          description="New users inherit your linked accounts and permissions, but are not account administrators."
        >
          <C.TextField
            label="First name (optional)"
            value={firstname}
            onChangeText={setFirstname}
            maxLength={32}
            autoComplete="given-name"
          />
          <C.TextField
            label="Last name (optional)"
            value={lastname}
            onChangeText={setLastname}
            maxLength={32}
            autoComplete="family-name"
          />
          <C.TextField
            label="Email address"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            value={createEmail}
            onChangeText={setCreateEmail}
          />
          <C.TextField
            label="Confirm email address"
            autoCapitalize="none"
            autoComplete="off"
            keyboardType="email-address"
            value={verifyEmail}
            onChangeText={setVerifyEmail}
          />
          <C.Buttons.Primary
            label={creating ? 'Creating...' : 'Create sub-user'}
            isDisabled={creating || !createEmail.trim() || !verifyEmail.trim()}
            onPress={() => { void createSubUser(); }}
          />
          {createError ? (
            <C.Alert
              tone={createdUser && !createdUser.email_submitted ? 'warning' : 'error'}
              title={createdUser && !createdUser.email_submitted ? 'User created' : 'Creation failed'}
              message={createError}
            />
          ) : null}
          {createdUser?.email_submitted ? (
            <C.Alert
              tone="success"
              title="Sub-user created"
              message={`Activation email submitted for user ${createdUser.user_id}.`}
            />
          ) : null}
          {createdUser && !createdUser.email_submitted ? (
            <C.Buttons.Secondary
              label={resending ? 'Resending...' : 'Retry activation email'}
              isDisabled={resending}
              onPress={() => { void resendInvitation(createdUser); }}
            />
          ) : null}
        </C.Box>

        {managedUsers.length > 0 ? (
          <C.Box title="Sub-users and history" description="Active sub-users can be edited. Removed users can be added again by searching their email.">
            {managedUsers.map((managedUser) => (
              <View key={String(managedUser.user_id)} style={{ gap: 8 }}>
                <C.Typography
                  text={`${managedUser.firstname} ${managedUser.lastname}`.trim() || managedUser.email}
                  variant="title"
                />
                <C.Typography text={managedUser.email} variant="body" />
                <C.Typography
                  text={managedUser.status === 'active' ? 'Active sub-user' : 'Removed'}
                  variant="caption"
                />
                {managedUser.status === 'active' ? (
                  <C.Buttons.Secondary
                    label="Edit permissions"
                    onPress={() => editManagedUser(managedUser)}
                  />
                ) : null}
              </View>
            ))}
          </C.Box>
        ) : null}
        {managedUsersError ? (
          <View style={{ gap: 8 }}>
            <C.Alert tone="error" title="Sub-user list unavailable" message={managedUsersError} />
            <C.Buttons.Secondary
              label={loadingManagedUsers ? 'Loading...' : 'Retry loading sub-users'}
              isDisabled={loadingManagedUsers}
              onPress={refreshManagedUsers}
            />
          </View>
        ) : null}

        <C.Box title="Find a user" description="Search for an active user using their full email address.">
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
            isDisabled={searching || adding || !email.trim()}
            onPress={() => { void searchUser(); }}
          />
          {searchError ? (
            <C.Alert tone="error" title="Search failed" message={searchError} />
          ) : null}
          {managementError ? <C.Alert tone="error" title="Action failed" message={managementError} /> : null}
          {managementMessage ? <C.Alert tone="success" title="Action complete" message={managementMessage} /> : null}
        </C.Box>

        {user ? (
          <C.Box title={`${user.firstname} ${user.lastname}`.trim()}>
            <C.Typography text={user.email} variant="body" />
            <C.Typography text={`User ID: ${user.user_id}`} variant="caption" />
            {user.is_account_admin ? (
              <C.Alert
                tone="warning"
                title="Cannot add this user"
                message="Account administrators cannot be added as sub-users."
              />
            ) : findActiveManagedUser(user) ? (
              <>
                <C.Typography text="Permissions" variant="title" />
                {customerPermissions.map((permission) => {
                  const value = permissionDraft[permission] === true;
                  const canGrant = profile?.[permission] === true;
                  return (
                    <C.Toggler
                      key={permission}
                      label={`${permissionLabels[permission]}${!canGrant && !value ? ' (not available to you)' : ''}`}
                      value={value}
                      isDisabled={!canGrant && !value}
                      onValueChange={(nextValue) => {
                        if (!nextValue || canGrant) {
                          setPermissionDraft((current) => ({ ...current, [permission]: nextValue }));
                        }
                      }}
                    />
                  );
                })}
                <C.Buttons.Primary
                  label={savingPermissions ? 'Saving permissions...' : 'Save permissions'}
                  isDisabled={savingPermissions || !permissionChanges}
                  onPress={() => { void updatePermissions(); }}
                />
                <C.Buttons.Secondary
                  label={resending ? 'Resending...' : 'Resend activation email'}
                  isDisabled={resending}
                  onPress={() => {
                    const linkedUser = findActiveManagedUser(user);
                    if (linkedUser) void resendInvitation(linkedUser);
                  }}
                />
                <C.Buttons.Danger
                  label={removing ? 'Removing access...' : 'Remove sub-user access'}
                  isDisabled={removing}
                  onPress={() => { confirmRemove(user); }}
                />
              </>
            ) : (
              <C.Buttons.Primary
                label={adding ? 'Adding user...' : 'Add as sub-user'}
                isDisabled={adding || loadingManagedUsers || Boolean(managedUsersError)}
                onPress={() => { void addUserAsSubUser(); }}
              />
            )}
          </C.Box>
        ) : null}
      </View>
    </C.Container>
  );
};

export default ManageUsers;
