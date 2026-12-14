import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Invoice as InvoiceApi } from '../../api';
import * as C from '../../components';
import { useAccountSelection } from '../../hooks/account-selection-context';
import { useTheme } from '../../hooks/use-theme';
import type { InvoiceRecord } from '../../types';

type InvoiceHistoryModalProps = {
  visible: boolean;
  onClose: () => void;
};

export const InvoiceHistoryModal = ({ visible, onClose }: InvoiceHistoryModalProps) => {
  const theme = useTheme();
  const { selectedAccountId } = useAccountSelection();
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [linkError, setLinkError] = useState(false);
  const [nextPage, setNextPage] = useState<number | null>(null);
  const controllerRef = useRef<AbortController | null>(null);

  const openInvoice = async (invoiceId: string | number) => {
    setLinkError(false);
    const url = `https://info.coin-a-drink.co.uk/api/?action=invoices/display_invoice&invoice_id=${encodeURIComponent(String(invoiceId))}`;
    try {
      await Linking.openURL(url);
    } catch (requestError) {
      console.error('Unable to open invoice:', requestError);
      setLinkError(true);
    }
  };

  const loadInvoices = useCallback(async (page = 1, append = false) => {
    if (!selectedAccountId) {
      setInvoices([]);
      setNextPage(null);
      setError('Select an account to view invoices.');
      setLoading(false);
      setLoadingMore(false);
      return;
    }

    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setError('');
    if (append) setLoadingMore(true);
    else {
      setLoading(true);
      setInvoices([]);
      setNextPage(null);
    }
    try {
      const result = await InvoiceApi.GetAll({
        account: selectedAccountId,
        page,
        page_size: 50,
        sort: 'invoice_desc',
      }, controller.signal);
      if (controller.signal.aborted) return;
      setInvoices((current) => append ? [...current, ...result.invoices] : result.invoices);
      setNextPage(result.next_page);
    } catch (requestError) {
      if (!controller.signal.aborted) {
        console.error('Unable to load invoice history:', requestError);
        setError('Unable to load invoices. Please try again.');
      }
    } finally {
      if (controllerRef.current === controller) {
        controllerRef.current = null;
        setLoading(false);
        setLoadingMore(false);
      }
    }
  }, [selectedAccountId]);

  useFocusEffect(
    useCallback(() => {
      if (!visible) return;
      void loadInvoices();
      return () => {
        controllerRef.current?.abort();
        controllerRef.current = null;
      };
    }, [loadInvoices, visible]),
  );

  const close = () => {
    controllerRef.current?.abort();
    controllerRef.current = null;
    setLinkError(false);
    onClose();
  };

  return (
    <C.Modal visible={visible} onClose={close}>
      <C.Typography text="Invoice history" variant="title" />
      {loading ? <C.Typography text="Loading invoices..." variant="caption" /> : null}
      {error ? <C.Typography text={error} style={{ color: theme.buttonDanger }} /> : null}
      {error && selectedAccountId ? (
        <C.Buttons.Secondary label="Retry loading invoices" onPress={() => { void loadInvoices(); }} />
      ) : null}
      {linkError ? (
        <Text accessibilityRole="alert" style={{ color: theme.buttonDanger }}>
          Unable to open the invoice. Please try again.
        </Text>
      ) : null}
      {!loading && !error && invoices.length === 0 ? (
        <C.Typography text="No published invoices are available for this account." variant="caption" />
      ) : null}
      <ScrollView
        style={styles.list}
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
      >
        {invoices.map((invoice) => (
          <View key={String(invoice.invoice_id)} style={[styles.invoice, { borderColor: theme.border }]}>
            <View style={styles.heading}>
              <C.Typography text={`Invoice ${invoice.invoice_id}`} variant="body" style={{ fontWeight: '600' }} />
              <C.Typography text={formatAmount(invoice.total)} variant="body" style={{ fontWeight: '600' }} />
            </View>
            <View style={styles.details}>
              {[
                ['Period', `${formatDate(invoice.period_start)} - ${formatDate(invoice.period_end)}`],
                ['Account', invoice.account_id],
                ['Order', invoice.order_no || '—'],
                ['Ex VAT', formatAmount(invoice.ex_vat_total)],
                [`VAT (${formatRate(invoice.vat_rate)})`, formatAmount(invoice.vat_total)],
              ].map(([label, value]) => (
                <View key={label} style={styles.detail}>
                  <C.Typography text={label} variant="caption" />
                  <C.Typography text={value} variant="body" />
                </View>
              ))}
            </View>
            <C.LinkButton
              text="View invoice"
              onPress={() => { void openInvoice(invoice.invoice_id); }}
            />
          </View>
        ))}
      </ScrollView>
      {nextPage !== null && !error ? (
        <C.Buttons.Secondary
          label={loadingMore ? 'Loading...' : 'Load more invoices'}
          isDisabled={loadingMore}
          onPress={() => { void loadInvoices(nextPage, true); }}
        />
      ) : null}
    </C.Modal>
  );
};

const formatDate = (value: string | number) => {
  const match = String(value).match(/^(\d{4})-?(\d{2})-?(\d{2})$/);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : String(value);
};

const formatAmount = (value: string | number | null) =>
  value === null || value === '' ? '—' : `£${value}`;

const formatRate = (value: string | number | null) =>
  value === null || value === '' ? '—' : `${value}%`;

const styles = StyleSheet.create({
  list: {
    flexShrink: 1,
  },
  listContent: {
    gap: 12,
  },
  invoice: {
    borderRadius: 10,
    borderWidth: 1,
    gap: 12,
    marginBottom: 12,
    padding: 14,
  },
  heading: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
  },
  details: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  detail: {
    minWidth: '40%',
    flexGrow: 1,
  },
});
