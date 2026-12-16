import { useState } from 'react';
import { Image, View } from 'react-native';
import * as C from '../../../components';
import { styles } from '../styles';
import type { AccountMachine } from './types';

type Props = {
  entry: AccountMachine;
  hasActiveServiceCall: boolean;
};
export const MachineDetailsCard = ({
  entry,
  hasActiveServiceCall,
}: Props) => {
  const imageBaseUrl = process.env.EXPO_PUBLIC_MACHINE_IMAGE_URL?.replace(/\/+$/, '');
  const imageSource = imageBaseUrl
    ? `${imageBaseUrl}/${encodeURIComponent(entry.machine.root_model || 0)}.png`
    : undefined;
  const [failedImageSource, setFailedImageSource] = useState<string>();
  const deliverySchedule = Array.isArray(entry.machine.delivery_schedule)
    ? entry.machine.delivery_schedule
    : [];
  const displayedImageSource = imageSource === failedImageSource && imageBaseUrl
    ? `${imageBaseUrl}/0.png`
    : imageSource;

  return (
    <>
      <C.Card>
        <View style={styles.machineDetailsCardContent}>
          <View style={styles.machineHeading}>
            <View style={styles.headingText}>
              <C.Typography text={`Machine ${entry.machine.machine_id}`} variant="title" />
              <C.Typography text={`Model: ${entry.machine.model_code}`} variant="caption" />
              <C.Typography text={`${entry.machine.location.trim()}`} variant="caption" />
              <C.Typography text={`${entry.account.company_name.trim()}`} variant="caption" />
              {hasActiveServiceCall ? (
                <View style={styles.serviceStatusBadge}>
                  <C.Typography
                    text="Service in progress"
                    variant="caption"
                    style={{ color: '#663C00' }}
                  />
                </View>
              ) : null}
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
        </View>
      </C.Card>
    </>
  );
};
