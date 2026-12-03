import { CameraView, useCameraPermissions } from 'expo-camera';
import { Droplet, QrCode } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import * as C from '../../../components';
import { useTheme } from '../../../hooks/use-theme';
import { styles } from '../styles';
import { getMachineKey, type AccountMachine } from './types';

type Props = {
  machines: AccountMachine[];
  onMachinePress: (entry: AccountMachine) => void;
  selectedMachineKey?: string;
  pendingServiceMachineKey?: string;
};

type MachineTileProps = {
  entry: AccountMachine;
  imageBaseUrl?: string;
  isSelected: boolean;
  onPress: () => void;
  hasActiveServiceCall: boolean;
  hasDeliverySchedule: boolean;
};

const MachineTile = ({
  entry,
  imageBaseUrl,
  isSelected,
  onPress,
  hasActiveServiceCall,
  hasDeliverySchedule,
}: MachineTileProps) => {
  const theme = useTheme();
  const [imageSource, setImageSource] = useState(
    imageBaseUrl
      ? `${imageBaseUrl}/${encodeURIComponent(entry.machine.root_model || 0)}.png`
      : undefined,
  );
  const machineName = `Machine ${entry.machine.machine_id}`;
  const location = entry.machine.location.trim() || 'Location unavailable';
  const deliveryLabel = hasDeliverySchedule ? ', has a delivery schedule' : '';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${machineName}, ${location}${hasActiveServiceCall ? ', active service call' : ''}${deliveryLabel}`}
      accessibilityState={{ selected: isSelected }}
      onPress={onPress}
      style={[
        styles.machineTile,
        {
          backgroundColor: theme.backgroundElement,
          borderColor: hasActiveServiceCall ? theme.buttonDanger : theme.border,
          borderWidth: hasActiveServiceCall ? 2 : 1,
        },
      ]}
    >
      <View style={[styles.machineImageContainer, { backgroundColor: theme.backgroundSelected }]}>
        {imageSource ? (
          <Image
            source={{ uri: imageSource }}
            onError={() => setImageSource(`${imageBaseUrl}/0.png`)}
            resizeMode="contain"
            style={[styles.machineImage, { backgroundColor: theme.backgroundSelected }]}
          />
        ) : (
          <View style={styles.machineImage} />
        )}
        {hasDeliverySchedule ? (
          <View
            accessible={false}
            pointerEvents="none"
            style={[
              styles.deliveryIndicator,
              { backgroundColor: theme.backgroundElement, borderColor: theme.border },
            ]}
          >
            <Droplet color="#168BFF" size={18} strokeWidth={2.5} />
          </View>
        ) : null}
      </View>
      <View style={styles.machineTileContent}>
        <C.Typography text={machineName} variant="body" />
        <C.Typography text={location} variant="caption" />
      </View>
    </Pressable>
  );
};

export const MachineGrid = ({
  machines,
  onMachinePress,
  selectedMachineKey,
  pendingServiceMachineKey,
}: Props) => {
  const [machineSearch, setMachineSearch] = useState('');
  const [selectedModel, setSelectedModel] = useState('');
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scanAlert, setScanAlert] = useState<{
    id: number;
    tone: 'success' | 'error';
    title: string;
    message: string;
  } | null>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const hasScanned = useRef(false);
  const theme = useTheme();
  const imageBaseUrl = process.env.EXPO_PUBLIC_MACHINE_IMAGE_URL?.replace(/\/+$/, '');
  const showFilters = machines.length > 9;
  const modelFilters = [...new Set(
    machines.map(({ machine }) => machine.model_code.trim() || 'Unknown model'),
  )].sort((first, second) => first.localeCompare(second));

  useEffect(() => {
    if (scannerOpen && permission?.status === 'undetermined') {
      void requestPermission();
    }
  }, [scannerOpen, permission?.status, requestPermission]);

  useEffect(() => {
    if (scannerOpen) {
      hasScanned.current = false;
    }
  }, [scannerOpen]);

  const handleQrScanned = ({ data }: { data: string }) => {
    if (hasScanned.current) return;
    hasScanned.current = true;
    setScannerOpen(false);

    let machineId: string | null = null;
    try {
      machineId = new URL(data).searchParams.get('id')?.trim() || null;
    } catch {
      machineId = null;
    }

    const matchedMachine = machineId
      ? machines.find(({ machine }) => machine.machine_id === machineId)
      : undefined;

    if (!matchedMachine) {
      setScanAlert((current) => ({
        id: (current?.id ?? 0) + 1,
        tone: 'error',
        title: 'Not Found',
        message: 'Sorry, that machine is not in your account.',
      }));
      return;
    }

    onMachinePress(matchedMachine);
    setScanAlert((current) => ({
      id: (current?.id ?? 0) + 1,
      tone: 'success',
      title: 'Machine Found',
      message: `Found machine ${matchedMachine.machine.machine_id}`,
    }));
  };

  const visibleMachines = machines.filter(({ account, machine }) => {
    const model = machine.model_code.trim() || 'Unknown model';
    const matchesModel = !selectedModel || selectedModel === model;
    const searchableText = [
      machine.machine_id,
      machine.model_code,
      machine.location,
      account.company_name,
    ].join(' ').toLowerCase();

    return matchesModel
      && (!showFilters || searchableText.includes(machineSearch.trim().toLowerCase()));
  });

  return (
    <View style={styles.machineGridContainer}>
      {modelFilters.length > 1 ? (
        <C.Selector
          label="Filter by model"
          placeholder="All models"
          options={[
            { label: 'All models', value: '' },
            ...modelFilters.map((model) => ({ label: model, value: model })),
          ]}
          value={selectedModel}
          onValueChange={setSelectedModel}
        />
      ) : null}
      <View style={styles.machineSearchRow}>
        <View style={styles.machineSearchField}>
          <C.SearchField
            placeholder="Search machines"
            value={machineSearch}
            onChangeText={setMachineSearch}
          />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Scan machine QR code"
          onPress={() => setScannerOpen(true)}
          style={[styles.machineScanButton, { backgroundColor: theme.button }]}
        >
          <QrCode color={theme.buttonText} size={20} />
        </Pressable>
      </View>

      <C.Modal
        visible={scannerOpen}
        onClose={() => setScannerOpen(false)}
      >
        <C.Typography text="Scan machine QR code" variant="title" />
        {permission?.granted ? (
          <CameraView
            style={styles.machineScannerPreview}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={handleQrScanned}
          />
        ) : (
          <View style={styles.machineScannerPermission}>
            <C.Typography
              text={permission?.canAskAgain
                ? 'Camera permission is required to scan machine QR codes.'
                : 'Enable camera access in your device settings to scan machine QR codes.'}
              variant="body"
            />
            {permission?.canAskAgain ? (
              <C.Buttons.Secondary
                label="Allow camera"
                onPress={() => void requestPermission()}
              />
            ) : null}
          </View>
        )}
        <C.Buttons.Secondary label="Cancel" onPress={() => setScannerOpen(false)} />
      </C.Modal>

      {scanAlert ? (
        <C.Alert
          key={scanAlert.id}
          tone={scanAlert.tone}
          title={scanAlert.title}
          message={scanAlert.message}
        />
      ) : null}

      {visibleMachines.length > 0 ? (
        <View style={styles.machineGrid}>
          {visibleMachines.map((entry) => {
            return (
              <MachineTile
                key={getMachineKey(entry)}
                entry={entry}
                imageBaseUrl={imageBaseUrl}
                isSelected={selectedMachineKey === getMachineKey(entry)}
                onPress={() => onMachinePress(entry)}
                hasActiveServiceCall={entry.machine.active_service_call}
                hasDeliverySchedule={
                  Array.isArray(entry.machine.delivery_schedule)
                  && entry.machine.delivery_schedule.length > 0
                }
              />
            );
          })}
        </View>
      ) : (
        <C.Typography text="No machines match your search or filters." variant="caption" />
      )}
    </View>
  );
};
