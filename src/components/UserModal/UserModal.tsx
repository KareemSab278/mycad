import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../hooks/use-theme';
import type { AppMode, UserRole } from '../../types';
import { Buttons } from '../Buttons/Buttons';
import { Modal } from '../Modal/Modal';
import { Typography } from '../Typography/Typography';

type UserModalProps = {
  visible: boolean;
  onVisibleChange: (visible: boolean) => void;
  email: string;
  userRole: UserRole;
  appMode: AppMode;
  onSwitchMode: (mode: AppMode) => void | Promise<void>;
  isAccountAdmin: boolean;
  onManageUsers: () => void;
  accountNames?: string[];
  signingOut: boolean;
  signOutError: boolean;
  onSignOut: () => Promise<void>;
};

export const UserModal = ({
  visible,
  onVisibleChange,
  email,
  userRole,
  appMode,
  onSwitchMode,
  isAccountAdmin,
  onManageUsers,
  accountNames,
  signingOut,
  signOutError,
  onSignOut,
}: UserModalProps) => {
  const [confirmingSignOut, setConfirmingSignOut] = useState(false);
  const theme = useTheme();
  const initial = email.trim().charAt(0).toUpperCase() || '?';

  const closeModal = () => {
    if (signingOut) return;
    onVisibleChange(false);
    setConfirmingSignOut(false);
  };

  return (
    <>
      <Buttons.Circle
        accessibilityRole="button"
        accessibilityLabel="Open signed-in account details"
        accessibilityHint="Shows account details and sign-out options"
        onPress={() => onVisibleChange(true)}
        label={initial}
      />

      <Modal visible={visible} onClose={closeModal} canClose={!signingOut}>
        {confirmingSignOut ? (
          <View style={styles.content}>
            <Typography text="Sign out?" variant="title" />
            <Typography text="Are you sure you want to sign out?" variant="body" />
            {signOutError ? (
              <Typography
                text="Unable to sign out. Please try again."
                style={{ color: theme.buttonDanger }}
              />
            ) : null}
            <Buttons.Danger
              label={signingOut ? 'Signing out...' : 'Sign Out'}
              onPress={onSignOut}
              isDisabled={signingOut}
            />
            <Buttons.Secondary
              label="Cancel"
              onPress={() => setConfirmingSignOut(false)}
              isDisabled={signingOut}
            />
          </View>
        ) : (
          <View style={styles.content}>
            {/* <View style={[styles.avatarLarge, { backgroundColor: theme.button }]}>
              <Typography
                text={initial}
                style={{ color: theme.buttonText, fontSize: 28, fontWeight: '700' }}
              />
            </View> */}
            <Typography text={email} variant="body" />
            {userRole === 'both' ? (
              <Buttons.Secondary
                label={`Switch to ${appMode === 'engineer' ? 'customer' : 'engineer'} mode`}
                onPress={() => {
                  const nextMode = appMode === 'engineer' ? 'customer' : 'engineer';
                  closeModal();
                  void onSwitchMode(nextMode);
                }}
              />
            ) : null}
            {accountNames?.length && appMode !== 'engineer' ? (
              <>
                <Typography text={`Business Account${accountNames.length > 1 ? 's' : ''}:`} variant="caption" />
                <Typography text={`${accountNames.map(name => name.trim()).join(', ')}`} variant="caption" />
              </>
            ) : null}
            {isAccountAdmin ? (
              <Buttons.Secondary
                label="Manage users"
                onPress={() => {
                  closeModal();
                  onManageUsers();
                }}
              />
            ) : null}
            <Buttons.Danger
              label="Sign Out"
              onPress={() => {
                setConfirmingSignOut(true);
              }}
            />
          </View>
        )}
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  avatar: {
    alignItems: 'center',
    borderRadius: 22,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  avatarLarge: {
    alignItems: 'center',
    alignSelf: 'center',
    borderRadius: 40,
    height: 80,
    justifyContent: 'center',
    marginBottom: 4,
    width: 80,
  },
  content: {
    alignItems: 'center',
    gap: 12,
  },
});
