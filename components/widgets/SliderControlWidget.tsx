import { ThemedText } from '@/components/themed-text';
import { useAuth } from '@/contexts/AuthContext';
import { useColorScheme } from '@/hooks/use-color-scheme';
import type { WidgetConfig } from '@/types/dashboard';
import { Ionicons } from '@expo/vector-icons';
import Slider from '@react-native-community/slider';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

interface SliderControlWidgetProps {
  config: WidgetConfig;
  title: string;
}

export function SliderControlWidget({ config, title }: SliderControlWidgetProps) {
  const { api } = useAuth();
  const colorScheme = useColorScheme();
  const [currentValue, setCurrentValue] = useState<number>(config.sliderDefaultValue || 0);
  const [loading, setLoading] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [devices, setDevices] = useState<any[]>([]);
  const [sensor, setSensor] = useState<any>(null);
  const debounceTimer = useRef<NodeJS.Timeout | null>(null);

  // Configuration with defaults
  const sliderConfig = {
    min: config.sliderMin || 0,
    max: config.sliderMax || 100,
    step: config.sliderStep || 1,
    parameterName: config.sliderParameterName || 'value',
    showValue: config.sliderShowValue !== false,
    unit: config.sliderUnit || '',
    orientation: config.sliderOrientation || 'horizontal',
  };

  // Get device actions (support both old single-device and new multi-device format)
  const deviceActions = config.sliderDeviceActions && config.sliderDeviceActions.length > 0
    ? config.sliderDeviceActions
    : config.deviceId && config.actionName
    ? [{
        id: '1',
        deviceId: config.deviceId,
        actionName: config.actionName,
        parameterName: config.sliderParameterName || 'value',
      }]
    : [];

  // Load device and sensor data
  useEffect(() => {
    const loadData = async () => {
      if (!api) {
        setLoadingData(false);
        return;
      }

      try {
        setLoadingData(true);
        setError(null);

        // Load all devices
        if (deviceActions.length > 0) {
          const devicePromises = deviceActions.map(action => 
            api.devices.getById(action.deviceId)
          );
          const deviceResponses = await Promise.all(devicePromises);
          
          const loadedDevices = deviceResponses
            .filter(response => response.success)
            .map(response => response.data);
          
          setDevices(loadedDevices);
          
          if (loadedDevices.length === 0) {
            setError('Failed to load devices');
          }
        }

        // Load sensor if configured
        if (config.sliderSensorId) {
          const sensorResponse = await api.sensors.getSensor(config.sliderSensorId);
          if (sensorResponse.success) {
            setSensor(sensorResponse.data);
          }
        }
      } catch (err) {
        setError('Failed to load data');
        console.error('Error loading data:', err);
      } finally {
        setLoadingData(false);
      }
    };

    loadData();
  }, [config.sliderDeviceActions, config.deviceId, config.sliderSensorId, api]);

  // Load sensor value
  const loadSensorValue = async () => {
    if (!sensor || !api) return;

    try {
      const response = await api.sensors.getSensor(sensor.id);
      if (response.success && response.data?.value !== undefined) {
        const sensorValue = parseFloat(response.data.value);
        if (!isNaN(sensorValue)) {
          setCurrentValue(sensorValue);
        }
      }
    } catch (err) {
      console.warn('Failed to load sensor value:', err);
    }
  };

  // Load sensor value periodically
  useEffect(() => {
    if (sensor) {
      loadSensorValue();
      const interval = setInterval(loadSensorValue, 30000);
      return () => clearInterval(interval);
    } else {
      setCurrentValue(config.sliderDefaultValue || sliderConfig.min);
    }
  }, [sensor, api]);

  // Cleanup debounce timer
  useEffect(() => {
    return () => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }
    };
  }, []);

  const executeAction = async (value: number) => {
    if (!api || devices.length === 0 || deviceActions.length === 0) return;

    try {
      setLoading(true);
      setError(null);

      // Execute actions on all devices in parallel
      const actionPromises = deviceActions.map(async (deviceAction) => {
        const device = devices.find(d => d.id === deviceAction.deviceId);
        if (!device) return { success: false, error: 'Device not found' };

        // Prepare action parameters
        const parameters: Record<string, any> = {};
        parameters[deviceAction.parameterName] = value;

        // Get device actions
        const actionsResponse = await api.devices.getActions(device.id);
        if (!actionsResponse.success) {
          return { success: false, error: 'Failed to load actions' };
        }

        const action = actionsResponse.data?.actions.find(a => a.name === deviceAction.actionName);
        if (!action) {
          return { success: false, error: 'Action not found' };
        }

        // Execute the action
        return await api.devices.executeAction(device.id, action.id, parameters);
      });

      const results = await Promise.all(actionPromises);
      
      // Check if all actions succeeded
      const failedActions = results.filter(r => !r.success);
      if (failedActions.length > 0) {
        setError(`${failedActions.length} action(s) failed`);
        // Revert value on error
        if (sensor) {
          loadSensorValue();
        } else {
          setCurrentValue(config.sliderDefaultValue || sliderConfig.min);
        }
      } else {
        // Reload sensor value after successful actions
        if (sensor) {
          setTimeout(() => loadSensorValue(), 1000);
        }
      }
    } catch (err) {
      setError('Failed to execute actions');
      console.error('Error executing actions:', err);
      // Revert value on error
      if (sensor) {
        loadSensorValue();
      } else {
        setCurrentValue(config.sliderDefaultValue || sliderConfig.min);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSliderChange = (value: number) => {
    if (!api || loading || devices.length === 0 || deviceActions.length === 0) return;

    setCurrentValue(value);

    // Clear existing timer
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }

    // Set new timer to execute action after 300ms
    debounceTimer.current = setTimeout(() => {
      executeAction(value);
    }, 300);
  };

  if (loadingData) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="small" color="#007AFF" />
        <ThemedText style={styles.statusText}>Loading...</ThemedText>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.container}>
        <Ionicons name="alert-circle-outline" size={32} color="#FF453A" />
        <ThemedText style={styles.errorText}>{error}</ThemedText>
      </View>
    );
  }

  if (devices.length === 0 || deviceActions.length === 0) {
    return (
      <View style={styles.container}>
        <Ionicons name="alert-circle-outline" size={32} color="#999" />
        <ThemedText style={styles.statusText}>No devices configured</ThemedText>
      </View>
    );
  }

  return (
    <View style={styles.outerContainer}>
      {/* Title - Always on top */}
      {config.showTitle !== false && (
        <ThemedText style={styles.widgetTitle} numberOfLines={1}>
          {title}
        </ThemedText>
      )}

      <View style={[
        styles.container,
        sliderConfig.orientation === 'vertical' && styles.containerVertical,
        config.showTitle !== false && styles.containerWithTitle,
      ]}>
        {/* Icon */}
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

      {/* Value Display */}
      {sliderConfig.showValue && (
        <ThemedText style={[styles.value, loading && styles.loadingOpacity]}>
          {Math.round(currentValue)}{sliderConfig.unit}
        </ThemedText>
      )}

      {/* Slider */}
      <View style={[
        styles.sliderContainer,
        sliderConfig.orientation === 'vertical' && styles.sliderContainerVertical,
      ]}>
        <Slider
          style={[
            styles.slider,
            sliderConfig.orientation === 'vertical' && styles.sliderVertical,
          ]}
          minimumValue={sliderConfig.min}
          maximumValue={sliderConfig.max}
          step={sliderConfig.step}
          value={currentValue}
          onValueChange={handleSliderChange}
          minimumTrackTintColor="#007AFF"
          maximumTrackTintColor={colorScheme === 'dark' ? '#3a3a3c' : '#d1d1d6'}
          thumbTintColor="#007AFF"
          disabled={loading}
        />
      </View>

      {/* Device Info */}
      {(config.sliderShowDeviceInfo) && (
      <View style={styles.deviceInfo}>
        {devices.length === 1 ? (
          <ThemedText style={styles.deviceName} numberOfLines={1}>
            {devices[0].name}
          </ThemedText>
        ) : (
          <ThemedText style={styles.deviceName} numberOfLines={1}>
            <Ionicons name="hardware-chip-outline" size={12} color="#007AFF" /> {devices.length} devices
          </ThemedText>
        )}
        {sensor && (
          <ThemedText style={styles.sensorName} numberOfLines={1}>
            <Ionicons name="analytics-outline" size={10} color="#007AFF" /> {sensor.name}
          </ThemedText>
        )}
      </View>
      )}

      {/* Loading indicator */}
      {loading && (
        <View style={styles.loadingIndicator}>
          <ActivityIndicator size="small" color="#007AFF" />
        </View>
      )}
    </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerContainer: {
    flex: 1,
    padding: 4,
  },
  container: {
    flex: 1,
    padding: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  containerWithTitle: {
    paddingTop: 4,
  },
  containerVertical: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  icon: {
    fontSize: 32,
    marginBottom: 8,
  },
  value: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 12,
  },
  loadingOpacity: {
    opacity: 0.5,
  },
  sliderContainer: {
    width: '100%',
    paddingHorizontal: 12,
    marginBottom: 8,
  },
  sliderContainerVertical: {
    width: 'auto',
    height: '70%',
    maxHeight: 180,
    paddingHorizontal: 0,
    paddingVertical: 16,
    marginBottom: 0,
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  slider: {
    width: '100%',
    height: 40,
  },
  sliderVertical: {
    width: 160,
    height: 40,
    transform: [{ rotate: '-90deg' }],
  },
  deviceInfo: {
    alignItems: 'center',
  },
  deviceName: {
    fontSize: 12,
    fontWeight: '600',
    opacity: 0.7,
    textAlign: 'center',
  },
  sensorName: {
    fontSize: 10,
    opacity: 0.5,
    marginTop: 2,
    textAlign: 'center',
  },
  statusText: {
    fontSize: 12,
    opacity: 0.6,
    marginTop: 8,
    textAlign: 'center',
  },
  errorText: {
    fontSize: 11,
    color: '#FF453A',
    marginTop: 8,
    textAlign: 'center',
  },
  loadingIndicator: {
    position: 'absolute',
    bottom: 8,
    right: 8,
  },
  widgetTitle: {
    fontSize: 11,
    fontWeight: '600',
    opacity: 0.7,
    textAlign: 'center',
    marginBottom: 12,
    paddingHorizontal: 8,
  },
});
