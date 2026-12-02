
// goto goes to the page it is related to basically. will be added AFTER api call.
// Api call just gets the message.
type withEvent = { message: string, goTo: () => void }
type noEvent = { message: string }

export type Alerts = {
    new_bills: withEvent[] | noEvent[],
    active_service_requests: withEvent[] | noEvent[] ,
    upcoming_deliveries: withEvent[] | noEvent[],
    upcoming_care_checkins: withEvent[] | noEvent[],
    expiring_site_access_rule: noEvent[],
    recent_complete_maintenance: withEvent[] | noEvent[],
    recent_complete_service_requests: withEvent[] | noEvent[]
}