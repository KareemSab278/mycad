import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import * as C from '../../../components';
import { useTheme } from '../../../hooks/use-theme';
import { styles } from '../styles';
import type { AccountMachine, RequestType } from './types';

interface Props {
  visible: boolean;
  onClose: () => void;
  requestMachine: AccountMachine | undefined;
  requestType: RequestType;
  purchaseDate: Date | null;
  onPurchaseDateChange: (value: Date) => void;
  contactNumber: string;
  onContactNumberChange: (value: string) => void;
  reason: string;
  onReasonChange: (value: string) => void;
  transactionId: string;
  onTransactionIdChange: (value: string) => void;
  summary: string;
  onSummaryChange: (value: string) => void;
  description: string;
  onDescriptionChange: (value: string) => void;
  refundDetailsValid: boolean;
  submitting: boolean;
  submissionError: string;
  onSubmit: () => void;
};

export const MachineRequestModal = ({
  visible,
  onClose,
  requestMachine,
  requestType,
  purchaseDate,
  onPurchaseDateChange,
  contactNumber,
  onContactNumberChange,
  reason,
  onReasonChange,
  transactionId,
  onTransactionIdChange,
  summary,
  onSummaryChange,
  description,
  onDescriptionChange,
  refundDetailsValid,
  submitting,
  submissionError,
  onSubmit,
}: Props) => {
  const theme = useTheme();
  const [datePickerVisible, setDatePickerVisible] = useState(false);

  const dateLabel = purchaseDate
    ? purchaseDate.toLocaleDateString(undefined, { dateStyle: 'medium' })
    : 'Select purchase date';

  return (
    <>
      <C.Modal
        visible={visible && !datePickerVisible}
        onClose={() => {
          setDatePickerVisible(false);
          if (!submitting) onClose();
        }}
      >
        <KeyboardAwareScrollView
          bottomOffset={24}
          keyboardShouldPersistTaps="handled"
          mode="layout"
          style={{ flexShrink: 1, maxHeight: '100%' }}
          contentContainerStyle={styles.modalContent}
        >
          <C.Typography text={requestType === 'Refund' ? 'Request a purchase refund' : `Request ${requestType.toLowerCase()}`} variant="title" />
          {requestMachine ? (
            <C.Typography
              text={`${requestMachine.account.account_id} · ${requestMachine.machine.location} · Machine ${requestMachine.machine.machine_id} · ${requestMachine.machine.model_code}`}
              variant="caption"
            />
          ) : null}
          <C.TextField
            label="Contact number (optional)"
            value={contactNumber}
            onChangeText={onContactNumberChange}
            placeholder="Enter a phone number"
            keyboardType="phone-pad"
            editable={!submitting}
          />
          {requestType === 'Refund' ? (
            <>
              <View style={styles.dateField}>
                <C.Typography text="Purchase date" variant="caption" />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={dateLabel}
                  onPress={() => setDatePickerVisible(true)}
                  disabled={submitting}
                  style={[
                    styles.datePickerButton,
                    { backgroundColor: theme.backgroundElement, borderColor: theme.border },
                  ]}
                >
                  <C.Typography text={dateLabel} />
                </Pressable>
              </View>
              <C.TextField
                label="What happened?"
                value={reason}
                onChangeText={onReasonChange}
                placeholder="For example, payment taken but no product dispensed"
                maxLength={30}
                editable={!submitting}
              />
              <C.TextField
                label="Transaction reference (optional)"
                value={transactionId}
                onChangeText={onTransactionIdChange}
                placeholder="Receipt or payment reference"
                editable={!submitting}
              />
            </>
          ) : null}
          {requestType === 'Refund' ? (
            <C.TextArea
              label="Additional details"
              value={summary}
              onChangeText={onSummaryChange}
              placeholder="Add details that will help us review your request"
              style={styles.summaryInput}
              textAlignVertical="top"
              maxLength={256}
              editable={!submitting}
            />
          ) : (
            <>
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
                style={styles.summaryInput}
                textAlignVertical="top"
                maxLength={256}
                editable={!submitting}
              />
            </>
          )}
          {submissionError ? (
            <C.Alert tone="error" title="Request not confirmed" message={submissionError} />
          ) : null}
          <C.Buttons.Primary
            label={submitting ? 'Sending request...' : `Send ${requestType.toLowerCase()} request`}
            onPress={onSubmit}
            isDisabled={
              submitting ||
              (requestType === 'Refund'
                ? !refundDetailsValid
                : !summary.trim() || !description.trim())
            }
          />
          <C.Buttons.Secondary
            label="Cancel"
            onPress={onClose}
            isDisabled={submitting}
          />
        </KeyboardAwareScrollView>
      </C.Modal>
      <C.Modal
        visible={visible && datePickerVisible}
        onClose={() => setDatePickerVisible(false)}
      >
        <View style={styles.modalContent}>
          <C.Typography text="Select purchase date" variant="title" />
          <C.Calendar
            key={purchaseDate ? `${purchaseDate.getFullYear()}-${purchaseDate.getMonth()}` : 'unselected'}
            value={purchaseDate ?? undefined}
            onChange={onPurchaseDateChange}
          />
          <C.Buttons.Primary
            label="Use date and time"
            onPress={() => setDatePickerVisible(false)}
            isDisabled={!purchaseDate}
          />
          <C.Buttons.Secondary label="Cancel" onPress={() => setDatePickerVisible(false)} />
        </View>
      </C.Modal>
    </>
  );
};
