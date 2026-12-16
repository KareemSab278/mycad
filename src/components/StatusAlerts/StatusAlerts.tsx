import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { StatusAlerts as StatusAlertsApi } from '../../api';
import { useTheme } from '../../hooks/use-theme';
import type { InAppStatusAlerts } from '../../types';
import * as C from '../index';

const categories: { key: keyof InAppStatusAlerts; title: string }[] = [
  { key: 'new_bills', title: 'New bills' },
  { key: 'active_service_requests', title: 'Active service requests' },
  { key: 'upcoming_deliveries', title: 'Upcoming deliveries' },
  { key: 'upcoming_care_checkins', title: 'Upcoming care check-ins' },
  { key: 'expiring_site_access_rule', title: 'Expiring site access rules' },
  { key: 'recent_complete_maintenance', title: 'Recently completed maintenance' },
  { key: 'recent_complete_service_requests', title: 'Recently completed service requests' },
];
const serviceActivityCategories: (keyof InAppStatusAlerts)[] = [
  'active_service_requests',
  'recent_complete_maintenance',
  'recent_complete_service_requests',
];

const getAlertText = (alert: InAppStatusAlerts[keyof InAppStatusAlerts][number]) =>
  alert.message?.trim() || alert.summary?.trim() || alert.description?.trim() || '';

export const StatusAlerts = ({ excludeServiceActivity = false }: { excludeServiceActivity?: boolean }) => {
  const theme = useTheme();
  const [alerts, setAlerts] = useState<InAppStatusAlerts | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const controllerRef = useRef<AbortController | null>(null);
  const activeCategories = alerts
    ? categories.filter((category) =>
      (!excludeServiceActivity || !serviceActivityCategories.includes(category.key))
      && alerts[category.key].some((alert) => getAlertText(alert).length > 0),
    )
    : [];

  const loadAlerts = useCallback(async () => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setLoading(true);
    setError('');

    try {
      const result = await StatusAlertsApi.GetAll(controller.signal);
      setAlerts(result);
    } catch (requestError) {
      if (!controller.signal.aborted) {
        console.error('Unable to load in-app status alerts:', requestError);
        setError('Unable to load status alerts. Please try again.');
      }
    } finally {
      if (controllerRef.current === controller) {
        controllerRef.current = null;
        if (!controller.signal.aborted) setLoading(false);
      }
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadAlerts();
      return () => {
        controllerRef.current?.abort();
        controllerRef.current = null;
      };
    }, [loadAlerts]),
  );

  return (
    <>
      {loading || error ? (
        <C.Box title="Alerts" description="Below are the latest updates on your accounts">
          {loading ? <C.Typography text="Loading alerts..." variant="caption" /> : null}
          {error ? <C.Typography text={error} style={{ color: '#B42318' }} /> : null}
        </C.Box>
      ) : null}

      {alerts && activeCategories.length > 0 ? activeCategories.map((category) => {
        const messages = alerts[category.key].filter((alert) => getAlertText(alert).length > 0);
        return (
          <C.Box
            key={category.key}
            title={category.title}
            description={`${messages.length} update${messages.length === 1 ? '' : 's'}`}
          >
            <ScrollView
              nestedScrollEnabled
              showsVerticalScrollIndicator
              style={styles.messageList}
              contentContainerStyle={styles.messageListContent}
            >
              {messages.map((alert, index) => {
                const mainText = getAlertText(alert);
                const description = alert.description?.trim();
                return (
                  <View
                    key={`${category.key}-${index}-${alert.message ?? alert.summary ?? description}`}
                    style={[styles.message, { borderBottomColor: theme.border }]}
                  >
                    <C.Typography text={mainText} variant="body" />
                    {description && description !== mainText ? (
                      <C.Typography text={description} variant="caption" />
                    ) : null}
                  </View>
                );
              })}
            </ScrollView>
          </C.Box>
        );
      }) : null}

      {alerts && activeCategories.length === 0 && !loading && !error ? (
        <C.Box title="Alerts">
          <C.Typography text="Nothing here today!" variant="body" />
        </C.Box>
      ) : null}
    </>
  );
};

const styles = StyleSheet.create({
  messageList: {
    maxHeight: 280,
  },
  messageListContent: {
    gap: 10,
  },
  message: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 4,
    paddingBottom: 10,
  },
});
