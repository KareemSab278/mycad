
export type AlertMessage =
  | { message: string; summary?: string; description?: string }
  | { summary: string; message?: string; description?: string }
  | { description: string; message?: string; summary?: string };

export type InAppStatusAlerts = {
  new_bills: AlertMessage[];
  active_service_requests: AlertMessage[];
  upcoming_deliveries: AlertMessage[];
  upcoming_care_checkins: AlertMessage[];
  expiring_site_access_rule: AlertMessage[];
  recent_complete_maintenance: AlertMessage[];
  recent_complete_service_requests: AlertMessage[];
};

export type InAppStatusAlertsResponse = {
  data: InAppStatusAlerts;
  meta: {
    request_id: string;
  };
};