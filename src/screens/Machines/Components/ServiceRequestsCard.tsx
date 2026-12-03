import { View } from 'react-native';
import * as C from '../../../components';
import type { ServiceHistoryRecord } from '../../../types';
import { styles } from '../styles';

type Props = {
  machineId: string;
  requests: ServiceHistoryRecord[];
  borderColor: string;
  loading: boolean;
  error: string;
};

export const ServiceRequestsCard = ({ machineId, requests, borderColor, loading, error }: Props) => (
  <C.Box title="Service & purchase requests">
    <View style={styles.cardContent}>
      <C.Typography text={`Recent activity for machine ${machineId}`} variant="caption" />
      {loading ? (
        <C.Loader />
      ) : error ? (
        <C.Typography text={error} variant="caption" />
      ) : requests.length ? requests.map((request) => (
        <View key={request.service_call_id} style={[styles.requestRow, { borderColor }]}>
          <View style={styles.headingText}>
            <C.Typography text={request.summary} variant="body" />
            <C.Typography
              text={request.description}
              variant="caption"
            />
            <C.Typography
              text={`${request.service_call_id} · ${request.reported_date === '0' ? 'Date not recorded' : request.reported_date}`}
              variant="caption"
            />
          </View>
          <C.Typography text={request.status} variant="caption" />
        </View>
      )) : (
        <C.Typography text="No requests for this machine yet." variant="caption" />
      )}
    </View>
  </C.Box>
);
