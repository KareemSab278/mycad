import { useLocalSearchParams } from 'expo-router';
import { Plus, Trash2 } from 'lucide-react-native';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  InputAccessoryView,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Account } from '../../api';
import { isApiError } from '../../api/apiMethods';
import * as C from '../../components';
import { createIdempotencyKey } from '../../helpers/idempotency';
import { useAccountSelection } from '../../hooks/account-selection-context';
import { useTheme } from '../../hooks/use-theme';
import { useUserProfile } from '../../hooks/user-profile-context';
import type {
  DeliveryScheduleOrder,
  DeliveryScheduleProduct,
  DeliveryScheduleUpdateRequest,
} from '../../types';
import { formatOrderDate, isDeliveryEditable } from './Components/deliveryScheduleUtils';
import { styles } from './styles';

type SelectedProduct = {
  product_no: number;
  quantity: string;
};

const routeParam = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

const getInitialProducts = (order: DeliveryScheduleOrder): SelectedProduct[] => {
  const quantityByProduct = new Map<number, number>();
  order.items.forEach((item) => {
    quantityByProduct.set(
      item.product_no,
      (quantityByProduct.get(item.product_no) ?? 0) + item.qty_ordered,
    );
  });

  return Array.from(quantityByProduct, ([product_no, quantity]) => ({
    product_no,
    quantity: String(quantity),
  }));
};

const getTargetOrder = (
  schedule: DeliveryScheduleOrder[],
  orderNo?: number,
) => orderNo
  ? schedule.find(({ header }) => header.order_no === orderNo)
  : [...schedule]
    .filter(({ header }) => {
      const scheduledDate = header.scheduled_yymmdd;
      if (scheduledDate === null || header.delivered_yymmdd !== null) return false;

      const date = String(scheduledDate).padStart(6, '0');
      const year = 2000 + Number(date.slice(0, 2));
      const month = Number(date.slice(2, 4));
      const day = Number(date.slice(4, 6));
      const timestamp = Date.UTC(year, month - 1, day);
      if (
        new Date(timestamp).getUTCFullYear() !== year ||
        new Date(timestamp).getUTCMonth() !== month - 1 ||
        new Date(timestamp).getUTCDate() !== day
      ) {
        return false;
      }

      const today = new Date();
      const todayTimestamp = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
      return timestamp >= todayTimestamp;
    })
    .sort((first, second) =>
      (first.header.scheduled_yymmdd ?? Number.MAX_SAFE_INTEGER)
      - (second.header.scheduled_yymmdd ?? Number.MAX_SAFE_INTEGER),
    )[0];

const getUpdateError = (error: unknown) => {
  if (!isApiError(error)) {
    return error instanceof Error ? error.message : 'Unable to update this delivery schedule.';
  }

  const guidance = error.status === 401
    ? ' Please sign in again.'
    : error.status === 403
      ? ' Delivery schedule editing is not authorized for this account.'
      : error.status === 404
        ? ' Refresh the delivery schedule and try again.'
        : error.status === 409
          ? ' Refresh the schedule and check whether this delivery is still editable.'
          : error.status === 503
            ? ' Please try again later.'
            : '';
  const requestId = error.requestId ? `\nRequest ID: ${error.requestId}` : '';
  return `${error.message}${guidance}${requestId}`;
};

export const DeliveryScheduleEditor = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { selectedAccountId } = useAccountSelection();
  const { profile, loading: loadingProfile } = useUserProfile();
  const HAS_PRIVS = profile?.can_edit_delivery === true;
  const {
    account_id: accountParam,
    order_no: orderParam,
  } = useLocalSearchParams<{ account_id?: string | string[]; order_no?: string | string[] }>();
  const accountId = routeParam(accountParam) ?? selectedAccountId;
  const orderNoParam = routeParam(orderParam);
  const orderNo = orderNoParam ? Number(orderNoParam) : undefined;
  const invalidRoute = !accountId || (
    orderNoParam !== undefined &&
    (!Number.isSafeInteger(orderNo) || (orderNo ?? 0) < 1)
  );
  const [result, setResult] = useState<{
    accountId: string;
    schedule: DeliveryScheduleOrder[];
    previouslyOrderedProducts: DeliveryScheduleProduct[];
    allProducts: DeliveryScheduleProduct[];
  } | null>(null);
  const [loadError, setLoadError] = useState('');
  const [reloadCount, setReloadCount] = useState(0);
  const [selectedProducts, setSelectedProducts] = useState<SelectedProduct[]>([]);
  const [productPickerVisible, setProductPickerVisible] = useState(false);
  const [showAllProducts, setShowAllProducts] = useState(false);
  const [productSearch, setProductSearch] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState('');
  const [submissionSuccess, setSubmissionSuccess] = useState('');
  const pendingUpdate = useRef<{ fingerprint: string; key: string } | null>(null);

  useEffect(() => {
    if (!HAS_PRIVS || invalidRoute) return;

    const controller = new AbortController();
    let active = true;

    void Account.GetDeliverySchedule(accountId, controller.signal)
      .then((response) => {
        if (!active) return;

        setResult({
          accountId,
          schedule: response.delivery_schedule,
          previouslyOrderedProducts: response.previously_ordered_products,
          allProducts: response.all_products,
        });
        const order = getTargetOrder(response.delivery_schedule, orderNo);
        setSelectedProducts(order ? getInitialProducts(order) : []);
      })
      .catch((error: unknown) => {
        console.error('Failed to load delivery schedule for editing:', error);
        if (active) {
          setLoadError(
            error instanceof Error ? error.message : 'Unable to load this delivery schedule.',
          );
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [HAS_PRIVS, accountId, invalidRoute, orderNo, reloadCount]);

  const currentResult = result?.accountId === accountId ? result : null;
  const order = currentResult
    ? getTargetOrder(currentResult.schedule, orderNo)
    : undefined;
  const editable = isDeliveryEditable(order?.header.scheduled_yymmdd ?? null);
  const selectedProductsAreValid = Boolean(
    order &&
    editable &&
    selectedProducts.length > 0 &&
    selectedProducts.length <= 100 &&
    new Set(selectedProducts.map(({ product_no }) => product_no)).size === selectedProducts.length &&
    selectedProducts.every(({ product_no, quantity }) =>
      Number.isInteger(product_no) &&
      product_no >= 1 &&
      product_no <= 9999 &&
      /^[1-9]\d*$/.test(quantity) &&
      Number.isSafeInteger(Number(quantity)) &&
      Number(quantity) <= 99999,
    ),
  );
  const displayedProductChoices = useMemo(() => {
    const productChoices = showAllProducts
      ? currentResult?.allProducts ?? []
      : currentResult?.previouslyOrderedProducts ?? [];
    const query = productSearch.trim().toLocaleLowerCase();
    return productChoices.filter((product) =>
      !query ||
      product.product_name.toLocaleLowerCase().includes(query) ||
      String(product.product_id).includes(query),
    );
  }, [currentResult, productSearch, showAllProducts]);

  const getUpdateBody = (): DeliveryScheduleUpdateRequest | null => {
    if (!order || order.header.scheduled_yymmdd === null || !selectedProductsAreValid) {
      return null;
    }

    return {
      account_id: accountId,
      order_no: order.header.order_no,
      scheduled_yymmdd: order.header.scheduled_yymmdd,
      products: selectedProducts.map(({ product_no, quantity }) => ({
        product_no,
        quantity: Number(quantity),
      })),
    };
  };

  const submitDeliverySchedule = async () => {
    if (!HAS_PRIVS) return;
    const body = getUpdateBody();
    if (!body || submitting) return;

    const fingerprint = JSON.stringify(body);
    const key = pendingUpdate.current?.fingerprint === fingerprint
      ? pendingUpdate.current.key
      : createIdempotencyKey();
    pendingUpdate.current = { fingerprint, key };
    setSubmitting(true);
    setSubmissionError('');
    setSubmissionSuccess('');

    try {
      const response = await Account.UpdateDeliverySchedule(accountId, body, key);
      if (!response.saved) {
        throw new Error('The server did not confirm that the delivery schedule was saved.');
      }

      pendingUpdate.current = null;
      setSubmissionSuccess('Delivery schedule updated.');
    } catch (error) {
      console.error('Failed to update delivery schedule:', error);
      setSubmissionError(getUpdateError(error));
    } finally {
      setSubmitting(false);
    }
  };

  const loading = !invalidRoute && !loadError && !currentResult;
  const choicesEmptyText = productSearch
    ? 'No products match your search.'
    : 'No products are available in this list.';

  if (loadingProfile) return <C.Loader />;
  if (!HAS_PRIVS) {
    return (
      <SafeAreaView
        style={styles.deliveryPage}
        edges={Platform.OS === 'ios' ? ['bottom'] : ['top', 'bottom']}
      >
        <C.Container contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}>
          <C.Alert
            tone="error"
            title="Delivery editing unavailable"
            message="Your account does not have permission to edit delivery schedules."
          />
        </C.Container>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      edges={['bottom']}
      style={[styles.deliveryPage, { backgroundColor: theme.background }]}
    >
      <KeyboardAvoidingView
        style={styles.deliveryPageKeyboard}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View
          style={[
            styles.deliveryPageContent,
            {
              paddingBottom: 30,
              paddingTop: insets.top + (Platform.OS === 'android' ? 12 : 60),
            },
          ]}
        >
          <C.Typography
            text={orderNo === undefined ? 'Edit next delivery' : 'Edit delivery schedule'}
            variant="heading"
          />

          {invalidRoute ? (
            <C.Typography text="This delivery schedule link is invalid." variant="caption" />
          ) : loading ? (
            <C.Loader />
          ) : loadError ? (
            <View style={styles.deliveryPageMessage}>
              <C.Typography text={loadError} variant="caption" />
              <C.Buttons.Secondary
                label="Retry"
                onPress={() => {
                  setLoadError('');
                  setReloadCount((current) => current + 1);
                }}
              />
            </View>
          ) : !order ? (
            <C.Typography
              text={orderNo === undefined
                ? 'No upcoming editable delivery is available for this account.'
                : 'This order is not available for the selected account.'}
              variant="caption"
            />
          ) : !editable ? (
            <C.Typography
              text="This delivery can only be edited while it is more than three days away."
              variant="caption"
            />
          ) : (
            <>
              <View style={styles.deliveryPageOrderInfo}>
                <C.Typography text={`Order ${order.header.order_no}`} variant="title" />
                <C.Typography
                  text={`Scheduled ${formatOrderDate(order.header.scheduled_yymmdd)}`}
                  variant="body"
                />
              </View>
              <ScrollView
                keyboardShouldPersistTaps="handled"
                automaticallyAdjustKeyboardInsets
                style={styles.deliveryPageEditorScroll}
                contentContainerStyle={styles.deliveryPageEditorContent}
              >
                <C.Typography text="Selected delivery products" variant="title" />
                {selectedProducts.length === 0 ? (
                  <C.Typography
                    text="Add at least one product to this delivery."
                    variant="caption"
                  />
                ) : selectedProducts.map(({ product_no, quantity }) => {
                  const productChoice = currentResult?.allProducts.find(
                    (product) => product.product_id === product_no,
                  ) ?? currentResult?.previouslyOrderedProducts.find(
                    (product) => product.product_id === product_no,
                  );
                  const orderItem = order.items.find((item) => item.product_no === product_no);
                  const productName = productChoice?.product_name
                    ?? orderItem?.description
                    ?? `Product ${product_no}`;
                  const price = productChoice?.price ?? orderItem?.unit_price;

                  return (
                    <View
                      key={product_no}
                      style={[styles.deliveryPageSelectedProduct, { borderColor: theme.border }]}
                    >
                      <View style={styles.deliveryProductRow}>
                        <View style={styles.deliveryProductDetails}>
                          <C.Typography text={productName} variant="body" />
                          <C.Typography
                            text={`Product ${product_no}${price === undefined ? '' : ` · £${price.toFixed(2)}`}`}
                            variant="caption"
                          />
                        </View>
                        <C.TextField
                          accessibilityLabel={`Quantity for ${productName}`}
                          keyboardType="number-pad"
                          maxLength={5}
                          editable={!submitting && !submissionSuccess}
                          value={quantity}
                          onChangeText={(value) => {
                            setSelectedProducts((current) => current.map((product) =>
                              product.product_no === product_no
                                ? { ...product, quantity: value }
                                : product,
                            ));
                            setSubmissionError('');
                          }}
                          style={[
                            styles.deliveryQuantityInput,
                            {
                              backgroundColor: theme.backgroundElement,
                              borderColor: theme.border,
                              color: theme.text,
                            },
                          ]}
                        />
                        <C.Buttons.Danger
                          accessibilityLabel={`Delete ${productName} from delivery`}
                          icon={<Trash2 color="#FFFFFF" size={18} />}
                          isDisabled={submitting || Boolean(submissionSuccess)}
                          style={styles.deleteProductButton}
                          onPress={() => {
                            setSelectedProducts((current) => current.filter(
                              (product) => product.product_no !== product_no,
                            ));
                            setSubmissionError('');
                          }}
                        />
                      </View>
                    </View>
                  );
                })}
                <C.Buttons.Secondary
                  label="Add a product"
                  isDisabled={submitting || Boolean(submissionSuccess)}
                  onPress={() => setProductPickerVisible(true)}
                />
                {submissionError ? (
                  <C.Typography text={submissionError} variant="caption" />
                ) : null}
                {submissionSuccess ? (
                  <C.Typography text={submissionSuccess} variant="body" />
                ) : null}
                {!selectedProductsAreValid ? (
                  <C.Typography
                    text="Choose 1–100 products and enter a whole-number quantity from 1 to 99,999 for each."
                    variant="caption"
                  />
                ) : null}
                <C.Buttons.Primary
                  label={submitting ? 'Saving delivery...' : 'Save delivery changes'}
                  isDisabled={
                    !selectedProductsAreValid ||
                    submitting ||
                    Boolean(submissionSuccess)
                  }
                  onPress={submitDeliverySchedule}
                />
              </ScrollView>
            </>
          )}
        </View>
        <C.Modal
          visible={productPickerVisible}
          onClose={() => setProductPickerVisible(false)}
          contentStyle={styles.productPickerModal}
        >
          <View style={styles.productPickerContent}>
            <C.Typography text="Add a product" variant="title" />
            <View style={styles.productSourceButtons}>
              <C.Buttons.Secondary
                label={`Previously ordered (${currentResult?.previouslyOrderedProducts.length ?? 0})`}
                isDisabled={!showAllProducts || submitting || Boolean(submissionSuccess)}
                onPress={() => setShowAllProducts(false)}
              />
              <C.Buttons.Secondary
                label={`All products (${currentResult?.allProducts.length ?? 0})`}
                isDisabled={showAllProducts || submitting || Boolean(submissionSuccess)}
                onPress={() => setShowAllProducts(true)}
              />
            </View>
            <C.SearchField
              accessibilityLabel="Search delivery products"
              placeholder="Search products by name or number"
              inputAccessoryViewID={
                Platform.OS === 'ios' ? 'delivery-product-search-accessory' : undefined
              }
              onSubmitEditing={Keyboard.dismiss}
              value={productSearch}
              editable={!submitting && !submissionSuccess}
              onChangeText={setProductSearch}
            />
            <FlatList
              data={displayedProductChoices}
              keyExtractor={(product) => String(product.product_id)}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
              automaticallyAdjustKeyboardInsets
              initialNumToRender={12}
              maxToRenderPerBatch={12}
              windowSize={7}
              style={styles.productPickerList}
              contentContainerStyle={styles.productPickerListContent}
              renderItem={({ item }) => {
                const alreadySelected = selectedProducts.some(
                  (selected) => selected.product_no === item.product_id,
                );
                return (
                  <View style={[styles.productChoiceRow, { borderColor: theme.border }]}>
                    <View style={styles.deliveryProductDetails}>
                      <C.Typography text={item.product_name} variant="body" />
                      <C.Typography
                        text={`Product ${item.product_id} · £${item.price.toFixed(2)}`}
                        variant="caption"
                      />
                    </View>
                    <C.Buttons.Secondary
                      accessibilityLabel={`Add ${item.product_name} to delivery`}
                      icon={<Plus color={theme.button} size={20} />}
                      isDisabled={
                        alreadySelected ||
                        submitting ||
                        Boolean(submissionSuccess) ||
                        selectedProducts.length >= 100
                      }
                      style={styles.addProductButton}
                      onPress={() => {
                        setSelectedProducts((current) => [
                          ...current,
                          { product_no: item.product_id, quantity: '1' },
                        ]);
                        setSubmissionError('');
                      }}
                    />
                  </View>
                );
              }}
              ListEmptyComponent={(
                <C.Typography text={choicesEmptyText} variant="caption" />
              )}
            />
            <C.Buttons.Secondary
              label="Done"
              onPress={() => setProductPickerVisible(false)}
            />
            {Platform.OS === 'ios' ? (
              <InputAccessoryView nativeID="delivery-product-search-accessory">
                <View
                  style={{
                    alignItems: 'flex-end',
                    backgroundColor: theme.backgroundElement,
                    borderTopColor: theme.border,
                    borderTopWidth: 1,
                    flexDirection: 'row',
                    justifyContent: 'flex-end',
                    paddingHorizontal: 16,
                    paddingVertical: 4,
                  }}
                >
                  <C.Buttons.Ghost
                    label="Done"
                    onPress={Keyboard.dismiss}
                    style={{
                      alignSelf: 'auto',
                      flexGrow: 0,
                      minWidth: 64,
                    }}
                  />
                </View>
              </InputAccessoryView>
            ) : null}
          </View>
        </C.Modal>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};
