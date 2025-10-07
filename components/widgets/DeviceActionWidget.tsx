import { ThemedText } from '@/components/themed-text';
import { useAuth } from '@/contexts/AuthContext';
import { useNotification } from '@/contexts/NotificationContext';
import { useWebSocket } from '@/contexts/WebSocketContext';
import { useColorScheme } from '@/hooks/use-color-scheme';
import type { WidgetConfig } from '@/types/dashboard';
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, TouchableOpacity, View } from 'react-native';

interface DeviceActionWidgetProps {
  config: WidgetConfig;
  title: string;
}

export function DeviceActionWidget({ config, title }: DeviceActionWidgetProps) {
  const { api } = useAuth();
  const { lastMessage } = useWebSocket();
  const { showSuccess, showError } = useNotification();
  const colorScheme = useColorScheme();
  const [device, setDevice] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [executing, setExecuting] = useState(false);

  useEffect(() => {
    loadDevice();
  }, [config.deviceId]);

  // Listen for WebSocket updates
  useEffect(() => {
    if (!lastMessage || !config.deviceId) return;

    try {
      const data = JSON.parse(lastMessage.data);
      // Update if this is a device update event for our device
      if (
        data.event_type === 'device.update' &&
        data.data?.id === config.deviceId
      ) {
        setDevice(data.data);
      }
    } catch (err) {
      // Ignore parse errors
    }
  }, [lastMessage, config.deviceId]);

  const loadDevice = async () => {
    if (!api || !config.deviceId) {
      setLoading(false);
      return;
    }

    try {
      const response = await api.devices.getDevice(config.deviceId);
      if (response.success && response.data) {
        setDevice(response.data);
      }
    } catch (err) {
      console.error('Error loading device:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleExecute = async () => {
    if (!api || !config.deviceId || !config.actionName || executing) return;

    setExecuting(true);
    try {
      console.log('DeviceActionWidget: Executing action', {
        deviceId: config.deviceId,
        actionName: config.actionName,
        parameters: config.actionParameters,
      });
      
      const response = await api.devices.executeActionByName(
        config.deviceId,
        config.actionName,
        config.actionParameters || {}
      );

      if (response.success) {
        showSuccess('Success', response.message || 'Action executed successfully');
      } else {
        showError('Error', response.error || 'Failed to execute action');
      }
    } catch (err) {
      console.error('DeviceActionWidget: Execute error', err);
      showError('Error', 'Failed to execute action');
    } finally {
      setExecuting(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="small" color="#007AFF" />
      </View>
    );
  }

  if (!device || !config.actionName) {
    return (
      <View style={styles.container}>
        <Ionicons name="warning-outline" size={24} color="#FF453A" />
        <ThemedText style={styles.errorText}>
          No device or action configured
        </ThemedText>
      </View>
    );
  }

  return (
    <TouchableOpacity
      style={styles.container}
      onPress={handleExecute}
      disabled={executing}
      activeOpacity={0.7}
    >
      {config.displayIcon ? (
        config.useIoniconsIcon ? (
          <Ionicons 
            name={config.displayIcon as any} 
            size={32} 
            color={colorScheme === 'dark' ? '#fff' : '#000'} 
          />
        ) : (
          <ThemedText style={styles.icon}>{config.displayIcon}</ThemedText>
        )
      ) : (
        <View style={styles.iconContainer}>
          {executing ? (
            <ActivityIndicator size="small" color={colorScheme === 'dark' ? '#fff' : '#000'} />
          ) : (
            <Ionicons 
              name="flash" 
              size={32} 
              color={colorScheme === 'dark' ? '#fff' : '#000'} 
              style={{ opacity: 0.8 }}
            />
          )}
        </View>
      )}
      <ThemedText style={styles.actionName} numberOfLines={2}>
        {title}
      </ThemedText>
      {config.showDeviceName !== false && (
        <ThemedText style={styles.deviceName} numberOfLines={1}>
          {device.name}
        </ThemedText>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 8,
  },
  iconContainer: {
    marginBottom: 6,
  },
  icon: {
    fontSize: 32,
    marginBottom: 6,
  },
  actionName: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 4,
    textAlign: 'center',
  },
  deviceName: {
    fontSize: 10,
    opacity: 0.6,
    marginTop: 3,
    textAlign: 'center',
  },
  errorText: {
    fontSize: 11,
    color: '#FF453A',
    marginTop: 4,
    textAlign: 'center',
  },
});

