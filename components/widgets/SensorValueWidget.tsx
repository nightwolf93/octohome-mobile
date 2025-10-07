import { ThemedText } from '@/components/themed-text';
import { useAuth } from '@/contexts/AuthContext';
import { useWebSocket } from '@/contexts/WebSocketContext';
import { useColorScheme } from '@/hooks/use-color-scheme';
import type { WidgetConfig } from '@/types/dashboard';
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

interface SensorValueWidgetProps {
  config: WidgetConfig;
  title: string;
}

export function SensorValueWidget({ config, title }: SensorValueWidgetProps) {
  const { api } = useAuth();
  const { lastMessage } = useWebSocket();
  const colorScheme = useColorScheme();
  const [sensorData, setSensorData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadSensorData();
    // Refresh every 30 seconds or use config refresh interval
    const interval = setInterval(loadSensorData, (config.refreshInterval || 30) * 1000);
    return () => clearInterval(interval);
  }, [config.sensorId]);

  // Listen for WebSocket updates
  useEffect(() => {
    if (!lastMessage || !config.sensorId) return;

    try {
      const data = JSON.parse(lastMessage.data);
      // Update if this is a sensor update event for our sensor
      if (
        data.event_type === 'sensor.update' &&
        data.data?.id === config.sensorId
      ) {
        setSensorData(data.data);
      }
    } catch (err) {
      // Ignore parse errors
    }
  }, [lastMessage, config.sensorId]);

  const loadSensorData = async () => {
    if (!api || !config.sensorId) {
      console.log('SensorValueWidget: No API or sensorId', { api: !!api, sensorId: config.sensorId });
      setLoading(false);
      return;
    }

    try {
      console.log('SensorValueWidget: Loading sensor', config.sensorId, typeof config.sensorId);
      const response = await api.sensors.getSensor(config.sensorId);
      console.log('SensorValueWidget: Response', response);
      
      if (response.success && response.data) {
        setSensorData(response.data);
        setError(null);
      } else {
        console.error('SensorValueWidget: Failed to load', response.error);
        setError(response.error || 'Failed to load sensor');
      }
    } catch (err) {
      console.error('SensorValueWidget: Error loading sensor', err);
      setError('Error loading sensor');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="small" color="#007AFF" />
      </View>
    );
  }

  if (error || !sensorData) {
    return (
      <View style={styles.container}>
        <Ionicons name="warning-outline" size={24} color="#FF453A" />
        <ThemedText style={styles.errorText}>
          {error || 'No sensor configured'}
        </ThemedText>
      </View>
    );
  }

  const formatSensorValue = (sensor: any): string => {
    if (sensor.numeric_value !== null && sensor.numeric_value !== undefined) {
      const numValue = sensor.numeric_value;

      if (sensor.unit) {
        if (sensor.unit === '°C' || sensor.unit === '°F') {
          return `${numValue.toFixed(1)}${sensor.unit}`;
        }
        if (sensor.unit === '%') {
          return `${Math.round(numValue)}%`;
        }
        return `${numValue} ${sensor.unit}`;
      }

      return numValue.toString();
    }

    return sensor.value?.toString() || 'N/A';
  };

  return (
    <View style={styles.container}>
      {config.displayIcon && (
        config.useIoniconsIcon ? (
          <Ionicons 
            name={config.displayIcon as any} 
            size={32} 
            color={colorScheme === 'dark' ? '#fff' : '#000'} 
          />
        ) : (
          <ThemedText style={styles.icon}>{config.displayIcon}</ThemedText>
        )
      )}
      <ThemedText style={styles.value} numberOfLines={1}>
        {formatSensorValue(sensorData)}
      </ThemedText>
      {config.showTitle !== false && (
        <ThemedText style={styles.label} numberOfLines={1}>
          {sensorData.name}
        </ThemedText>
      )}
      <ThemedText style={styles.timestamp}>
        {new Date(sensorData.updated_at || sensorData.last_updated).toLocaleTimeString()}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 6,
  },
  icon: {
    fontSize: 28,
    marginBottom: 6,
  },
  value: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 3,
  },
  label: {
    fontSize: 11,
    opacity: 0.7,
    marginBottom: 3,
  },
  timestamp: {
    fontSize: 9,
    opacity: 0.5,
  },
  errorText: {
    fontSize: 11,
    color: '#FF453A',
    marginTop: 4,
    textAlign: 'center',
  },
});

