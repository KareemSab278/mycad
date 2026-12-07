import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, View } from 'react-native';
import * as C from '../../../components';
import { styles } from '../styles';
import { ServiceHistoryModal } from './ServiceHistoryModal';
import { getMachineKey, type AccountMachine, type RequestType } from './types';

type Props = {
  entry: AccountMachine;
  onRequest: (type: RequestType, machineKey: string) => void;
  hasActiveServiceCall: boolean;
  canRequestService: boolean;
};
export const MachineDetailsCard = ({
  entry,
  onRequest,
  hasActiveServiceCall,
  canRequestService,
}: Props) => {
  const imageBaseUrl = process.env.EXPO_PUBLIC_MACHINE_IMAGE_URL?.replace(/\/+$/, '');
  const [actionsModalOpen, setActionsModalOpen] = useState(false);
  const imageSource = imageBaseUrl
    ? `${imageBaseUrl}/${encodeURIComponent(entry.machine.root_model || 0)}.png`
    : undefined;
  const [failedImageSource, setFailedImageSource] = useState<string>();
  const [serviceHistoryVisible, setServiceHistoryVisible] = useState(false);
  const deliverySchedule = Array.isArray(entry.machine.delivery_schedule)
    ? entry.machine.delivery_schedule
    : [];
  const displayedImageSource = imageSource === failedImageSource && imageBaseUrl
    ? `${imageBaseUrl}/0.png`
    : imageSource;

  const request = (type: RequestType) => {
    onRequest(type, getMachineKey(entry));
    setActionsModalOpen(false);
  };

  const router = useRouter();


  return (
    <>
      <C.Card>
        <View style={styles.cardContent}>
          <View style={styles.machineHeading}>
            <View style={{ ...styles.headingText, paddingLeft: 20 }}>
              <C.Typography text={`Machine ${entry.machine.machine_id}`} variant="title" />
              {hasActiveServiceCall && (
                <C.Typography text="Service call active" variant="squint" style={{ color: 'red' }} />
              )}
              <C.Typography text={`Model: ${entry.machine.model_code}`} variant="caption" />
              <C.Typography text={`${entry.account.company_name.trim()}`} variant="caption" />
              <C.Typography text={`${entry.machine.location.trim()}`} variant="caption" />
            </View>

            <Image
              source={{ uri: displayedImageSource }}
              onError={() => {
                if (imageSource) setFailedImageSource(imageSource);
              }}
              resizeMode="contain"
              style={styles.machineDetailsImageCard}
            />
          </View>

          {deliverySchedule.length > 0 ? (
            <View style={styles.deliverySchedule}>
              <C.Typography text="Delivery schedule" variant="title" />
              {deliverySchedule.map((schedule, index) => (
                <View
                  key={`${schedule.account_id}:${schedule.machine_number}:${index}`}
                  style={styles.deliveryScheduleItem}
                >
                  <C.Typography
                    text={`${schedule.delivery_weekday} · Every ${schedule.cycle_weeks} week${schedule.cycle_weeks === 1 ? '' : 's'}`}
                    variant="body"
                  />
                  <C.Typography
                    text={`Last scheduled: ${schedule.last_scheduled_delivery}`}
                    variant="caption"
                  />
                  <C.Typography
                    text={`Next: ${schedule.next_delivery} · Following: ${schedule.following_delivery} · Third: ${schedule.third_delivery}`}
                    variant="caption"
                  />
                  {schedule.site_name ? (
                    <C.Typography text={`Site: ${schedule.site_name}`} variant="caption" />
                  ) : null}
                  {schedule.route_no !== null ? (
                    <C.Typography text={`Route: ${schedule.route_no}`} variant="caption" />
                  ) : null}
                </View>
              ))}
            </View>
          ) : null}

          {canRequestService ? (
            <C.Buttons.Secondary
              label="Support"
              onPress={() => setActionsModalOpen(true)}
            />
          ) : null}
          <C.Buttons.Secondary
            label={`Service history`}
            onPress={() => setServiceHistoryVisible(true)}
          />
          <C.Buttons.Primary
            label="Show insights"
            onPress={() => router.push({
              pathname: '/MachineInsights',
              params: { machine_id: entry.machine.machine_id },
            })}
          />
        </View>
      </C.Card>

      <ServiceHistoryModal
        visible={serviceHistoryVisible}
        onClose={() => setServiceHistoryVisible(false)}
        scope={{
          type: 'machine',
          accountId: entry.account.account_id,
          machineId: entry.machine.machine_id,
        }}
      />

      {canRequestService ? (
      <C.Modal visible={actionsModalOpen} onClose={() => setActionsModalOpen(false)}>
        <View style={styles.modalContent}>
          <C.Typography text="What do you need help with?" variant="title" />
          <C.Buttons.Primary
            label="Request maintenance"
            onPress={() => request('Maintenance')}
          />
          <C.Buttons.Secondary
            label="Customer support"
            onPress={() => request('Support')}
          />
          <C.Buttons.Secondary
            label="Request refund"
            onPress={() => request('Refund')}
          />
          <C.Buttons.Secondary
            label="Cancel"
            onPress={() => setActionsModalOpen(false)}
          />
        </View>
      </C.Modal>
      ) : null}
    </>
  );
};
