import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { View } from 'react-native';
import * as C from '../../../components';
import { styles } from '../styles';
import type { AccountInfo, Machine } from '../../../types';

type Props = {
  visible: boolean;
  onClose: () => void;
  accounts: AccountInfo[];
  selectedAccountId: string;
  onAccountChange: (value: string) => void;
  machines: Machine[];
  loadingMachines: boolean;
  machineError: string;
  loadingAccount: boolean;
  accountError: string;
  machineId: string;
  onMachineIdChange: (value: string) => void;
  contactNumber: string;
  onContactNumberChange: (value: string) => void;
  summary: string;
  onSummaryChange: (value: string) => void;
  description: string;
  onDescriptionChange: (value: string) => void;
  submitting: boolean;
  submissionError: string;
  onSubmit: () => void;
};

export const SupportRequestModal = ({
  visible,
  onClose,
  accounts,
  selectedAccountId,
  onAccountChange,
  machines,
  loadingMachines,
  machineError,
  loadingAccount,
  accountError,
  machineId,
  onMachineIdChange,
  contactNumber,
  onContactNumberChange,
  summary,
  onSummaryChange,
  description,
  onDescriptionChange,
  submitting,
  submissionError,
  onSubmit,
}: Props) => (
  <C.Modal visible={visible} onClose={() => {
    if (!submitting) onClose();
  }}>
    <KeyboardAwareScrollView
      bottomOffset={24}
      keyboardShouldPersistTaps="handled"
      mode="layout"
      style={styles.modalScroll}
      contentContainerStyle={styles.modalContent}
    >
      <C.Typography text="Ask for help" variant="title" />
      <C.Typography
        text="Choose the account and machine, optionally add a contact number, and describe the issue. Your caller name and email come from your signed-in session."
        variant="caption"
      />
      {accountError ? (
        <C.Alert tone="error" title="Account unavailable" message={accountError} />
      ) : loadingAccount ? (
        <C.Loader />
      ) : accounts.length === 0 ? (
        <C.Typography text="No linked business accounts were found." variant="caption" />
      ) : (
        <View pointerEvents={submitting ? 'none' : 'auto'}>
          <C.Selector
            label="Account"
            options={accounts.map((account) => ({
              label: account.company_name,
              value: account.account_id,
            }))}
            value={selectedAccountId}
            onValueChange={onAccountChange}
          />
        </View>
      )}
      {machineError ? (
        <C.Alert tone="error" title="Machines unavailable" message={machineError} />
      ) : loadingMachines ? (
        <C.Loader />
      ) : machines.length === 0 ? (
        <C.Typography text="No machines are available for this account." variant="caption" />
      ) : (
        <View pointerEvents={submitting ? 'none' : 'auto'}>
          <C.Selector
            label="Machine"
            options={machines.map((machine) => ({
              label: `Machine ${machine.machine_id} · ${machine.model_code} · ${machine.location}`,
              value: machine.machine_id,
            }))}
            value={machineId}
            onValueChange={onMachineIdChange}
          />
        </View>
      )}
      <C.TextField
        label="Contact number (optional)"
        value={contactNumber}
        onChangeText={onContactNumberChange}
        placeholder="Enter a phone number"
        keyboardType="phone-pad"
        editable={!submitting}
      />
      <C.TextField
        label="Brief summary"
        value={summary}
        onChangeText={onSummaryChange}
        placeholder="Briefly summarize the issue"
        maxLength={30}
        editable={!submitting}
      />
      <C.TextArea
        label="Full description"
        value={description}
        onChangeText={onDescriptionChange}
        placeholder="Describe the issue in full"
        textAlignVertical="top"
        maxLength={256}
        editable={!submitting}
      />
      {submissionError ? (
        <C.Alert tone="error" title="Request not confirmed" message={submissionError} />
      ) : null}
      <C.Buttons.Primary
        label={submitting ? 'Sending request...' : 'Send support request'}
        onPress={onSubmit}
        isDisabled={
          submitting ||
          loadingAccount ||
          loadingMachines ||
          Boolean(accountError || machineError) ||
          !selectedAccountId ||
          !machineId ||
          !summary.trim() ||
          !description.trim()
        }
      />
      <C.Buttons.Secondary
        label="Cancel"
        onPress={onClose}
        isDisabled={submitting}
      />
    </KeyboardAwareScrollView>
  </C.Modal>
);
