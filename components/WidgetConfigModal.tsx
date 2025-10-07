import type { ActionParameter } from '@/api/types';
import { ActionParametersForm } from '@/components/ActionParametersForm';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/contexts/AuthContext';
import { useColorScheme } from '@/hooks/use-color-scheme';
import type { WidgetConfig, WidgetType } from '@/types/dashboard';
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Modal,
    ScrollView,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';

interface WidgetConfigModalProps {
  visible: boolean;
  widgetType: WidgetType;
  currentConfig: WidgetConfig;
  currentTitle?: string;
  currentSize?: { width: number; height: number };
  onClose: () => void;
  onSave: (config: WidgetConfig, title?: string, size?: { width: number; height: number }) => void;
  onOpenMultiActionConfig?: () => void;
  onOpenSliderConfig?: () => void;
  onOpenIconPicker?: () => void;
  onTitleChange?: (title: string) => void;
  onSizeChange?: (size: { width: number; height: number }) => void;
}

// Comprehensive icon sets for home automation
const DOMOTIQUE_ICONS = {
  'Lighting': [
    { name: 'bulb', icon: 'bulb-outline' },
    { name: 'bulb-filled', icon: 'bulb' },
    { name: 'flashlight', icon: 'flashlight-outline' },
    { name: 'flashlight-filled', icon: 'flashlight' },
    { name: 'sunny', icon: 'sunny-outline' },
    { name: 'moon', icon: 'moon-outline' },
    { name: 'contrast', icon: 'contrast-outline' },
  ],
  'Climate': [
    { name: 'thermometer', icon: 'thermometer-outline' },
    { name: 'snow', icon: 'snow-outline' },
    { name: 'flame', icon: 'flame-outline' },
    { name: 'water', icon: 'water-outline' },
    { name: 'cloudy', icon: 'cloudy-outline' },
    { name: 'rainy', icon: 'rainy-outline' },
  ],
  'Security': [
    { name: 'lock-closed', icon: 'lock-closed-outline' },
    { name: 'lock-open', icon: 'lock-open-outline' },
    { name: 'key', icon: 'key-outline' },
    { name: 'shield', icon: 'shield-outline' },
    { name: 'eye', icon: 'eye-outline' },
    { name: 'videocam', icon: 'videocam-outline' },
    { name: 'scan', icon: 'scan-outline' },
    { name: 'alarm', icon: 'alarm-outline' },
    { name: 'notifications', icon: 'notifications-outline' },
  ],
  'Entertainment': [
    { name: 'musical-notes', icon: 'musical-notes-outline' },
    { name: 'volume-high', icon: 'volume-high-outline' },
    { name: 'volume-medium', icon: 'volume-medium-outline' },
    { name: 'volume-low', icon: 'volume-low-outline' },
    { name: 'volume-mute', icon: 'volume-mute-outline' },
    { name: 'tv', icon: 'tv-outline' },
    { name: 'radio', icon: 'radio-outline' },
    { name: 'play', icon: 'play-outline' },
    { name: 'pause', icon: 'pause-outline' },
    { name: 'stop', icon: 'stop-outline' },
  ],
  'Appliances': [
    { name: 'power', icon: 'power-outline' },
    { name: 'cafe', icon: 'cafe-outline' },
    { name: 'restaurant', icon: 'restaurant-outline' },
    { name: 'wine', icon: 'wine-outline' },
    { name: 'bed', icon: 'bed-outline' },
    { name: 'fitness', icon: 'fitness-outline' },
  ],
  'Doors & Windows': [
    { name: 'enter', icon: 'enter-outline' },
    { name: 'exit', icon: 'exit-outline' },
    { name: 'home', icon: 'home-outline' },
    { name: 'business', icon: 'business-outline' },
    { name: 'storefront', icon: 'storefront-outline' },
  ],
  'Energy': [
    { name: 'battery-charging', icon: 'battery-charging-outline' },
    { name: 'battery-full', icon: 'battery-full-outline' },
    { name: 'battery-half', icon: 'battery-half-outline' },
    { name: 'flash', icon: 'flash-outline' },
    { name: 'speedometer', icon: 'speedometer-outline' },
    { name: 'analytics', icon: 'analytics-outline' },
  ],
  'Controls': [
    { name: 'arrow-up', icon: 'arrow-up-outline' },
    { name: 'arrow-down', icon: 'arrow-down-outline' },
    { name: 'add', icon: 'add-outline' },
    { name: 'remove', icon: 'remove-outline' },
    { name: 'play-circle', icon: 'play-circle-outline' },
    { name: 'stop-circle', icon: 'stop-circle-outline' },
    { name: 'refresh', icon: 'refresh-outline' },
    { name: 'sync', icon: 'sync-outline' },
    { name: 'toggle', icon: 'toggle-outline' },
  ],
  'Sensors': [
    { name: 'pulse', icon: 'pulse-outline' },
    { name: 'git-network', icon: 'git-network-outline' },
    { name: 'wifi', icon: 'wifi-outline' },
    { name: 'bluetooth', icon: 'bluetooth-outline' },
    { name: 'cellular', icon: 'cellular-outline' },
    { name: 'locate', icon: 'locate-outline' },
  ],
  'Other': [
    { name: 'settings', icon: 'settings-outline' },
    { name: 'cog', icon: 'cog-outline' },
    { name: 'timer', icon: 'timer-outline' },
    { name: 'time', icon: 'time-outline' },
    { name: 'calendar', icon: 'calendar-outline' },
    { name: 'flag', icon: 'flag-outline' },
    { name: 'star', icon: 'star-outline' },
    { name: 'heart', icon: 'heart-outline' },
    { name: 'paw', icon: 'paw-outline' },
    { name: 'leaf', icon: 'leaf-outline' },
  ],
};

export { DOMOTIQUE_ICONS };

export function WidgetConfigModal({
  visible,
  widgetType,
  currentConfig,
  currentTitle = '',
  currentSize = { width: 1, height: 1 },
  onClose,
  onSave,
  onOpenMultiActionConfig,
  onOpenSliderConfig,
  onOpenIconPicker,
  onTitleChange,
  onSizeChange,
}: WidgetConfigModalProps) {
  const { api } = useAuth();
  const colorScheme = useColorScheme();
  const [config, setConfig] = useState<WidgetConfig>(currentConfig);
  const [title, setTitle] = useState(currentTitle);
  const [size, setSize] = useState(currentSize);
  const [loading, setLoading] = useState(false);
  const [showMultiActionConfig, setShowMultiActionConfig] = useState(false);

  // Data from API
  const [sensors, setSensors] = useState<any[]>([]);
  const [devices, setDevices] = useState<any[]>([]);
  const [scenes, setScenes] = useState<any[]>([]);
  const [deviceActions, setDeviceActions] = useState<any[]>([]);
  const [plugins, setPlugins] = useState<any[]>([]);

  // Filters for sensor selection
  const [selectedPlugin, setSelectedPlugin] = useState<string>('');
  const [selectedDevice, setSelectedDevice] = useState<string>('');
  const [sensorSearchQuery, setSensorSearchQuery] = useState('');

  useEffect(() => {
    if (visible) {
      setConfig(currentConfig);
      setTitle(currentTitle);
      setSize(currentSize);
      loadData();
      // Reset filters when opening modal
      setSelectedPlugin('');
      setSelectedDevice('');
      setSensorSearchQuery('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, widgetType, currentTitle, currentSize.width, currentSize.height]);

  const loadData = async () => {
    if (!api) return;

    setLoading(true);
    try {
      switch (widgetType) {
        case 'sensor-value':
        case 'sensor-chart':
          const [sensorsResponse, pluginsResponse] = await Promise.all([
            api.sensors.getAll(),
            api.plugins.getAll(),
          ]);
          
          if (sensorsResponse.success && sensorsResponse.data) {
            const sensorsList = sensorsResponse.data.sensors || [];
            console.log('Loaded sensors:', sensorsList.length);
            setSensors(sensorsList);
          }
          if (pluginsResponse.success && pluginsResponse.data) {
            // Les plugins retournent un tableau direct dans data.plugins
            // Chaque plugin a une propriété manifest avec l'ID et le nom
            const pluginsList = pluginsResponse.data.plugins || [];
            console.log('Loaded plugins:', pluginsList.length, pluginsList.map(p => ({ id: p.manifest?.id, name: p.manifest?.name })));
            setPlugins(pluginsList);
          }
          break;

        case 'device-action':
          const devicesResponse = await api.devices.getDevices();
          if (devicesResponse.success && devicesResponse.data) {
            setDevices(devicesResponse.data.devices || []);
          }
          break;

        case 'multi-device-action':
          // No data needed upfront, MultiDeviceActionConfigModal will handle it
          break;

        case 'scene-trigger':
          const scenesResponse = await api.scenes.getScenes();
          if (scenesResponse.success && scenesResponse.data) {
            setScenes(scenesResponse.data.scenes || []);
          }
          break;

        case 'slider-control':
          const [sliderDevicesResponse, sliderSensorsResponse, sliderPluginsResponse] = await Promise.all([
            api.devices.getDevices(),
            api.sensors.getAll(),
            api.plugins.getAll(),
          ]);
          if (sliderDevicesResponse.success && sliderDevicesResponse.data) {
            setDevices(sliderDevicesResponse.data.devices || []);
          }
          if (sliderSensorsResponse.success && sliderSensorsResponse.data) {
            setSensors(sliderSensorsResponse.data.sensors || []);
          }
          if (sliderPluginsResponse.success && sliderPluginsResponse.data) {
            const pluginsList = sliderPluginsResponse.data.plugins || [];
            console.log('Loaded plugins for slider control:', pluginsList.length);
            setPlugins(pluginsList);
          }
          break;
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadDeviceActions = async (deviceId: number) => {
    if (!api) return;

    try {
      console.log('WidgetConfigModal: Loading device actions for device', deviceId);
      const response = await api.devices.getActions(deviceId);
      console.log('WidgetConfigModal: Device actions response', response);
      
      if (response.success && response.data) {
        const actions = response.data.actions || [];
        console.log('WidgetConfigModal: Loaded actions', actions.length, actions.map(a => a.name));
        setDeviceActions(actions);
      } else {
        console.error('WidgetConfigModal: Failed to get device actions', response.error);
        setDeviceActions([]);
      }
    } catch (error) {
      console.error('WidgetConfigModal: Error loading device actions:', error);
      setDeviceActions([]);
    }
  };

  const handleSave = () => {
    onSave(config, title, size);
    if (onTitleChange) {
      onTitleChange(title);
    }
    if (onSizeChange) {
      onSizeChange(size);
    }
    onClose();
  };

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

  const getFilteredSensors = () => {
    let filtered = sensors;

    // Filter by plugin
    if (selectedPlugin) {
      filtered = filtered.filter(s => s.plugin_id === selectedPlugin);
    }

    // Filter by device
    if (selectedDevice) {
      filtered = filtered.filter(s => s.device?.id.toString() === selectedDevice);
    }

    // Filter by search query
    if (sensorSearchQuery.trim()) {
      const query = sensorSearchQuery.toLowerCase();
      filtered = filtered.filter(s => 
        s.name.toLowerCase().includes(query) ||
        s.type?.toLowerCase().includes(query) ||
        s.category?.toLowerCase().includes(query) ||
        s.plugin_id?.toLowerCase().includes(query) ||
        s.device?.name.toLowerCase().includes(query) ||
        s.value?.toString().toLowerCase().includes(query)
      );
    }

    return filtered;
  };

  const getDevicesForPlugin = () => {
    if (!selectedPlugin) return [];
    const devicesMap = new Map();
    sensors
      .filter(s => s.plugin_id === selectedPlugin && s.device)
      .forEach(s => {
        if (s.device && !devicesMap.has(s.device.id)) {
          devicesMap.set(s.device.id, { id: s.device.id, name: s.device.name });
        }
      });
    return Array.from(devicesMap.values());
  };

  const renderSensorConfig = () => {
    const filteredSensors = getFilteredSensors();
    const devicesForPlugin = getDevicesForPlugin();
    const hasFilters = selectedPlugin || selectedDevice || sensorSearchQuery.trim();

    return (
      <>
        {/* Plugin Filter */}
        <View style={styles.formGroup}>
          <ThemedText style={styles.formLabel}>Step 1: Filter by Plugin *</ThemedText>
          {loading ? (
            <ActivityIndicator size="small" color="#007AFF" />
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterChipsContainer}>
              <TouchableOpacity
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: !selectedPlugin
                      ? '#007AFF'
                      : (colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5'),
                  },
                ]}
                onPress={() => {
                  setSelectedPlugin('');
                  setSelectedDevice('');
                }}
              >
                <ThemedText 
                  style={[
                    styles.filterChipText, 
                    { color: !selectedPlugin ? '#fff' : (colorScheme === 'dark' ? '#fff' : '#000') }
                  ]}
                >
                  All Plugins
                </ThemedText>
              </TouchableOpacity>
              {plugins.map((plugin) => {
                const pluginId = plugin.manifest?.id || '';
                const isSelected = selectedPlugin === pluginId;
                return (
                  <TouchableOpacity
                    key={pluginId}
                    style={[
                      styles.filterChip,
                      {
                        backgroundColor: isSelected
                          ? '#007AFF'
                          : (colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5'),
                      },
                    ]}
                    onPress={() => {
                      console.log('Selected plugin:', pluginId, plugin.manifest?.name);
                      setSelectedPlugin(pluginId);
                      setSelectedDevice('');
                    }}
                  >
                    <ThemedText 
                      style={[
                        styles.filterChipText, 
                        { color: isSelected ? '#fff' : (colorScheme === 'dark' ? '#fff' : '#000') }
                      ]}
                    >
                      {plugin.manifest?.name || pluginId}
                    </ThemedText>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          )}
        </View>

        {/* Device Filter (only shown when plugin is selected) */}
        {selectedPlugin && devicesForPlugin.length > 0 && (
          <View style={styles.formGroup}>
            <ThemedText style={styles.formLabel}>Step 2: Filter by Device (Optional)</ThemedText>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterChipsContainer}>
              <TouchableOpacity
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: !selectedDevice
                      ? '#007AFF'
                      : (colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5'),
                  },
                ]}
                onPress={() => setSelectedDevice('')}
              >
                <ThemedText 
                  style={[
                    styles.filterChipText, 
                    { color: !selectedDevice ? '#fff' : (colorScheme === 'dark' ? '#fff' : '#000') }
                  ]}
                >
                  All Devices
                </ThemedText>
              </TouchableOpacity>
              {devicesForPlugin.map((device) => {
                const isSelected = selectedDevice === device.id.toString();
                return (
                  <TouchableOpacity
                    key={device.id}
                    style={[
                      styles.filterChip,
                      {
                        backgroundColor: isSelected
                          ? '#007AFF'
                          : (colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5'),
                      },
                    ]}
                    onPress={() => setSelectedDevice(device.id.toString())}
                  >
                    <ThemedText 
                      style={[
                        styles.filterChipText, 
                        { color: isSelected ? '#fff' : (colorScheme === 'dark' ? '#fff' : '#000') }
                      ]}
                    >
                      {device.name}
                    </ThemedText>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        )}

        {/* Search Bar (only shown if plugin is selected) */}
        {selectedPlugin && (
          <View style={styles.formGroup}>
            <ThemedText style={styles.formLabel}>Step 3: Search Sensors (Optional)</ThemedText>
            <View style={[
              styles.searchContainer,
              {
                backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
                borderColor: colorScheme === 'dark' ? '#3c3c3e' : '#e0e0e0',
              },
            ]}>
              <Ionicons name="search-outline" size={20} color="#999" />
              <TextInput
                style={[
                  styles.searchInput,
                  {
                    color: colorScheme === 'dark' ? '#fff' : '#000',
                  },
                ]}
                value={sensorSearchQuery}
                onChangeText={setSensorSearchQuery}
                placeholder="Search by name, type, or value..."
                placeholderTextColor="#999"
              />
              {sensorSearchQuery && (
                <TouchableOpacity onPress={() => setSensorSearchQuery('')}>
                  <Ionicons name="close-circle" size={20} color="#999" />
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}

        {/* Sensor List - Only show if filters are applied */}
        {hasFilters ? (
          <View style={styles.formGroup}>
            <ThemedText style={styles.formLabel}>
              Step 4: Select Sensor * ({filteredSensors.length} available)
            </ThemedText>
            {loading ? (
              <ActivityIndicator size="small" color="#007AFF" />
            ) : filteredSensors.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="cube-outline" size={32} color="#999" />
                <ThemedText style={styles.emptyStateText}>No sensors found with current filters</ThemedText>
              </View>
            ) : (
              <ScrollView style={styles.pickerContainer} nestedScrollEnabled>
                {filteredSensors.map((sensor) => (
                  <TouchableOpacity
                    key={sensor.id}
                    style={[
                      styles.pickerItem,
                      {
                        backgroundColor: config.sensorId === sensor.id
                          ? (colorScheme === 'dark' ? '#007AFF40' : '#007AFF20')
                          : (colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5'),
                      },
                    ]}
                    onPress={() => setConfig({ ...config, sensorId: sensor.id })}
                  >
                    <View style={styles.sensorItem}>
                      <ThemedText style={styles.pickerItemText}>{sensor.name}</ThemedText>
                      <View style={styles.sensorMeta}>
                        {sensor.device?.name && (
                          <ThemedText style={styles.sensorMetaText}>📱 {sensor.device.name}</ThemedText>
                        )}
                        <ThemedText style={styles.sensorValue}>
                          {formatSensorValue(sensor)}
                        </ThemedText>
                      </View>
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
          </View>
        ) : (
          <View style={styles.instructionContainer}>
            <Ionicons name="arrow-up-circle-outline" size={48} color="#007AFF" />
            <ThemedText style={styles.instructionText}>
              Please select a plugin above to start filtering sensors
            </ThemedText>
          </View>
        )}

        <View style={styles.formGroup}>
          <ThemedText style={styles.formLabel}>Display Icon</ThemedText>
          <TouchableOpacity
            style={[
              styles.iconPickerButton,
              {
                backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
              },
            ]}
            onPress={() => {
              console.log('Icon picker button pressed (sensor)!');
              if (onOpenIconPicker) {
                onOpenIconPicker();
              }
            }}
          >
            {config.displayIcon && config.useIoniconsIcon ? (
              <Ionicons 
                name={config.displayIcon as any} 
                size={32} 
                color={colorScheme === 'dark' ? '#fff' : '#000'} 
              />
            ) : (
              <ThemedText style={styles.iconPickerPlaceholder}>
                {config.displayIcon || '📊 Tap to select'}
              </ThemedText>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.formGroup}>
          <ThemedText style={styles.formLabel}>Refresh Interval (seconds)</ThemedText>
          <TextInput
            style={[
              styles.formInput,
              {
                backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
                color: colorScheme === 'dark' ? '#fff' : '#000',
              },
            ]}
            value={String(config.refreshInterval || 30)}
            onChangeText={(text) => setConfig({ ...config, refreshInterval: parseInt(text) || 30 })}
            keyboardType="number-pad"
          />
        </View>
      </>
    );
  };

  const renderSensorChartConfig = () => {
    const filteredSensors = getFilteredSensors();
    const devicesForPlugin = getDevicesForPlugin();
    const hasFilters = selectedPlugin || selectedDevice || sensorSearchQuery.trim();

    return (
      <>
        {/* Sensor Selection (same as sensor-value) */}
        <View style={styles.formGroup}>
          <ThemedText style={styles.formLabel}>Step 1: Filter by Plugin *</ThemedText>
          {loading ? (
            <ActivityIndicator size="small" color="#007AFF" />
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterChipsContainer}>
              <TouchableOpacity
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: !selectedPlugin
                      ? '#007AFF'
                      : (colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5'),
                  },
                ]}
                onPress={() => {
                  setSelectedPlugin('');
                  setSelectedDevice('');
                }}
              >
                <ThemedText 
                  style={[
                    styles.filterChipText, 
                    { color: !selectedPlugin ? '#fff' : (colorScheme === 'dark' ? '#fff' : '#000') }
                  ]}
                >
                  All Plugins
                </ThemedText>
              </TouchableOpacity>
              {plugins.map((plugin) => {
                const pluginId = plugin.manifest?.id || '';
                const isSelected = selectedPlugin === pluginId;
                return (
                  <TouchableOpacity
                    key={pluginId}
                    style={[
                      styles.filterChip,
                      {
                        backgroundColor: isSelected
                          ? '#007AFF'
                          : (colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5'),
                      },
                    ]}
                    onPress={() => {
                      setSelectedPlugin(pluginId);
                      setSelectedDevice('');
                    }}
                  >
                    <ThemedText 
                      style={[
                        styles.filterChipText, 
                        { color: isSelected ? '#fff' : (colorScheme === 'dark' ? '#fff' : '#000') }
                      ]}
                    >
                      {plugin.manifest?.name || pluginId}
                    </ThemedText>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          )}
        </View>

        {/* Device Filter (shown when plugin is selected) */}
        {selectedPlugin && devicesForPlugin.length > 0 && (
          <View style={styles.formGroup}>
            <ThemedText style={styles.formLabel}>Step 2: Select Device *</ThemedText>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterChipsContainer}>
              <TouchableOpacity
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: !selectedDevice
                      ? '#007AFF'
                      : (colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5'),
                  },
                ]}
                onPress={() => setSelectedDevice('')}
              >
                <ThemedText 
                  style={[
                    styles.filterChipText, 
                    { color: !selectedDevice ? '#fff' : (colorScheme === 'dark' ? '#fff' : '#000') }
                  ]}
                >
                  All Devices
                </ThemedText>
              </TouchableOpacity>
              {devicesForPlugin.map((device) => {
                const isSelected = selectedDevice === device.id.toString();
                return (
                  <TouchableOpacity
                    key={device.id}
                    style={[
                      styles.filterChip,
                      {
                        backgroundColor: isSelected
                          ? '#007AFF'
                          : (colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5'),
                      },
                    ]}
                    onPress={() => setSelectedDevice(device.id.toString())}
                  >
                    <ThemedText 
                      style={[
                        styles.filterChipText, 
                        { color: isSelected ? '#fff' : (colorScheme === 'dark' ? '#fff' : '#000') }
                      ]}
                    >
                      {device.name}
                    </ThemedText>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        )}

        {/* Sensor Selection List */}
        <View style={styles.formGroup}>
          <ThemedText style={styles.formLabel}>
            {selectedPlugin && devicesForPlugin.length > 0 ? 'Step 3: Select Sensor *' : 'Step 2: Select Sensor *'}
          </ThemedText>
          {loading ? (
            <ActivityIndicator size="small" color="#007AFF" />
          ) : filteredSensors.length === 0 ? (
            <ThemedText style={styles.noDataText}>
              {hasFilters ? 'No sensors match your filters' : 'No sensors available'}
            </ThemedText>
          ) : (
            <ScrollView style={styles.sensorList} nestedScrollEnabled>
              {filteredSensors.map((sensor) => (
                <TouchableOpacity
                  key={sensor.id}
                  style={[
                    styles.sensorItem,
                    {
                      backgroundColor: config.sensorId === sensor.id
                        ? '#007AFF20'
                        : colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
                      borderColor: config.sensorId === sensor.id
                        ? '#007AFF'
                        : 'transparent',
                    },
                  ]}
                  onPress={() => setConfig({ ...config, sensorId: sensor.id })}
                >
                  <View style={styles.sensorInfo}>
                    <ThemedText style={styles.sensorName}>{sensor.name}</ThemedText>
                    {sensor.device && (
                      <ThemedText style={styles.sensorDevice}>
                        <Ionicons name="cube-outline" size={12} color="#666" /> {sensor.device.name}
                      </ThemedText>
                    )}
                    <ThemedText style={styles.sensorValue}>
                      {formatSensorValue(sensor)}
                    </ThemedText>
                  </View>
                  {config.sensorId === sensor.id && (
                    <Ionicons name="checkmark-circle" size={24} color="#007AFF" />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </View>

        {/* Chart Color */}
        <View style={styles.formGroup}>
          <ThemedText style={styles.formLabel}>Chart Color</ThemedText>
          <View style={styles.colorOptions}>
            {['#007AFF', '#34C759', '#FF453A', '#FF9F0A', '#5AC8FA', '#AF52DE'].map((color) => (
              <TouchableOpacity
                key={color}
                style={[
                  styles.colorOption,
                  {
                    backgroundColor: color,
                    borderWidth: (config.chartColor || '#007AFF') === color ? 3 : 0,
                    borderColor: '#fff',
                  },
                ]}
                onPress={() => setConfig({ ...config, chartColor: color })}
              >
                {(config.chartColor || '#007AFF') === color && (
                  <Ionicons name="checkmark" size={16} color="#fff" />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* History Limit */}
        <View style={styles.formGroup}>
          <ThemedText style={styles.formLabel}>Data Points</ThemedText>
          <View style={styles.sizeButtons}>
            {[20, 50, 100, 200].map((limit) => (
              <TouchableOpacity
                key={limit}
                style={[
                  styles.sizeButton,
                  {
                    backgroundColor: (config.historyLimit || 50) === limit
                      ? '#007AFF'
                      : colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
                    borderColor: (config.historyLimit || 50) === limit
                      ? '#007AFF'
                      : colorScheme === 'dark' ? '#3a3a3c' : '#d1d1d6',
                  },
                ]}
                onPress={() => setConfig({ ...config, historyLimit: limit })}
              >
                <ThemedText
                  style={[
                    styles.sizeButtonText,
                    { color: (config.historyLimit || 50) === limit ? '#fff' : colorScheme === 'dark' ? '#fff' : '#000' },
                  ]}
                >
                  {limit}
                </ThemedText>
              </TouchableOpacity>
            ))}
          </View>
        </View>

      </>
    );
  };

  const renderDeviceActionConfig = () => {
    const selectedAction = deviceActions.find(a => a.name === config.actionName);
    let actionParameters: ActionParameter[] = [];
    
    if (selectedAction?.parameters) {
      try {
        const parsed = JSON.parse(selectedAction.parameters);
        actionParameters = Array.isArray(parsed) ? parsed : [];
      } catch (error) {
        console.error('Failed to parse action parameters:', error);
      }
    }

    console.log('WidgetConfigModal: renderDeviceActionConfig', {
      deviceId: config.deviceId,
      deviceActionsLength: deviceActions.length,
      actionName: config.actionName,
      actionParametersLength: actionParameters.length,
    });

    return (
      <>
        <View style={styles.formGroup}>
          <ThemedText style={styles.formLabel}>Step 1: Select Device *</ThemedText>
          {loading ? (
            <ActivityIndicator size="small" color="#007AFF" />
          ) : (
            <ScrollView style={styles.pickerContainer} nestedScrollEnabled>
              {devices.map((device) => (
                <TouchableOpacity
                  key={device.id}
                  style={[
                    styles.pickerItem,
                    {
                      backgroundColor: config.deviceId === device.id
                        ? (colorScheme === 'dark' ? '#007AFF40' : '#007AFF20')
                        : (colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5'),
                    },
                  ]}
                  onPress={() => {
                    console.log('WidgetConfigModal: Device selected', device.id, device.name);
                    setConfig({ ...config, deviceId: device.id, actionName: '', actionParameters: {} });
                    loadDeviceActions(device.id);
                  }}
                >
                  <ThemedText style={styles.pickerItemText}>{device.name}</ThemedText>
                  <ThemedText style={styles.pickerItemSubtext}>{device.type}</ThemedText>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </View>

        {config.deviceId && deviceActions.length > 0 && (
          <View style={styles.formGroup}>
            <ThemedText style={styles.formLabel}>Step 2: Select Action *</ThemedText>
            <ScrollView style={styles.pickerContainer} nestedScrollEnabled>
              {deviceActions.map((action, index) => (
                <TouchableOpacity
                  key={`${action.name}-${index}`}
                  style={[
                    styles.pickerItem,
                    {
                      backgroundColor: config.actionName === action.name
                        ? (colorScheme === 'dark' ? '#007AFF40' : '#007AFF20')
                        : (colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5'),
                    },
                  ]}
                  onPress={() => setConfig({ ...config, actionName: action.name, actionParameters: {} })}
                >
                  <ThemedText style={styles.pickerItemText}>{action.name}</ThemedText>
                  {action.description && (
                    <ThemedText style={styles.pickerItemSubtext}>{action.description}</ThemedText>
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {config.actionName && actionParameters.length > 0 && (
          <View style={styles.formGroup}>
            <ThemedText style={styles.formLabel}>Step 3: Configure Parameters</ThemedText>
            <View style={styles.parametersContainer}>
              <ActionParametersForm
                parameters={actionParameters}
                initialValues={(typeof config.actionParameters === 'object' && config.actionParameters !== null) ? config.actionParameters : {}}
                onChange={(params) => setConfig({ ...config, actionParameters: params })}
              />
            </View>
          </View>
        )}

        <View style={styles.formGroup}>
          <ThemedText style={styles.formLabel}>Display Icon</ThemedText>
          <TouchableOpacity
            style={[
              styles.iconPickerButton,
              {
                backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
              },
            ]}
            onPress={() => {
              console.log('Icon picker button pressed (device-action)!');
              console.log('onOpenIconPicker exists?', !!onOpenIconPicker);
              if (onOpenIconPicker) {
                console.log('Calling onOpenIconPicker...');
                onOpenIconPicker();
                console.log('onOpenIconPicker called!');
              } else {
                console.log('onOpenIconPicker is undefined!');
              }
            }}
          >
            {config.displayIcon && config.useIoniconsIcon ? (
              <Ionicons 
                name={config.displayIcon as any} 
                size={32} 
                color={colorScheme === 'dark' ? '#fff' : '#000'} 
              />
            ) : (
              <ThemedText style={styles.iconPickerPlaceholder}>
                {config.displayIcon || '⚡ Tap to select'}
              </ThemedText>
            )}
          </TouchableOpacity>
        </View>
      </>
    );
  };

  const renderSceneTriggerConfig = () => (
    <>
      <View style={styles.formGroup}>
        <ThemedText style={styles.formLabel}>Select Scene *</ThemedText>
        {loading ? (
          <ActivityIndicator size="small" color="#007AFF" />
        ) : (
          <ScrollView style={styles.pickerContainer} nestedScrollEnabled>
            {scenes.map((scene) => (
              <TouchableOpacity
                key={scene.id}
                style={[
                  styles.pickerItem,
                  {
                    backgroundColor: config.sceneId === scene.id
                      ? (colorScheme === 'dark' ? '#007AFF40' : '#007AFF20')
                      : (colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5'),
                  },
                ]}
                onPress={() => setConfig({ ...config, sceneId: scene.id })}
              >
                <View style={styles.sceneRow}>
                  {scene.icon && <ThemedText style={styles.sceneIcon}>{scene.icon}</ThemedText>}
                  <View style={{ flex: 1 }}>
                    <ThemedText style={styles.pickerItemText}>{scene.name}</ThemedText>
                    <ThemedText style={styles.pickerItemSubtext}>
                      {scene.enabled ? 'Enabled' : 'Disabled'}
                    </ThemedText>
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}
      </View>
    </>
  );

  const renderMultiDeviceActionConfig = () => {
    console.log('renderMultiDeviceActionConfig - current actions:', config.groupActions?.length || 0);
    console.log('showMultiActionConfig state:', showMultiActionConfig);
    
    return (
      <>
        <View style={styles.noConfigContainer}>
          <Ionicons name="git-network-outline" size={48} color="#007AFF" />
          <ThemedText style={styles.noConfigText}>
            Configure multiple device actions
          </ThemedText>
          <ThemedText style={styles.noConfigSubtext}>
            Click the button below to add and configure device actions that will execute in sequence
          </ThemedText>
          <TouchableOpacity
            style={styles.configureButton}
            onPress={() => {
              console.log('Configure button pressed!');
              if (onOpenMultiActionConfig) {
                onOpenMultiActionConfig();
              } else {
                console.warn('onOpenMultiActionConfig callback not provided');
              }
            }}
            activeOpacity={0.7}
          >
            <Ionicons name="settings-outline" size={20} color="#fff" />
            <ThemedText style={styles.configureButtonText}>
              Configure Actions ({config.groupActions?.length || 0})
            </ThemedText>
          </TouchableOpacity>
        </View>

        {/* Display Icon */}
        <View style={styles.formGroup}>
          <ThemedText style={styles.formLabel}>Display Icon</ThemedText>
          <TouchableOpacity
            style={[
              styles.iconPickerButton,
              {
                backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
              },
            ]}
            onPress={() => {
              console.log('Icon picker button pressed (multi-device-action)!');
              if (onOpenIconPicker) {
                onOpenIconPicker();
              }
            }}
          >
            {config.displayIcon && config.useIoniconsIcon ? (
              <Ionicons 
                name={config.displayIcon as any} 
                size={32} 
                color={colorScheme === 'dark' ? '#fff' : '#000'} 
              />
            ) : (
              <ThemedText style={styles.iconPickerPlaceholder}>
                {config.displayIcon || 'Tap to select icon'}
              </ThemedText>
            )}
          </TouchableOpacity>
        </View>

        {/* Options */}
        <View style={styles.formGroup}>
          <ThemedText style={styles.formLabel}>Options</ThemedText>
          
          <View style={styles.toggleRow}>
            <ThemedText style={styles.formLabel}>Execute Sequentially</ThemedText>
            <TouchableOpacity
              style={[
                styles.toggleSwitch,
                {
                  backgroundColor: config.executeSequentially ? '#34C759' : '#8E8E93',
                },
              ]}
              onPress={() => setConfig({ ...config, executeSequentially: !config.executeSequentially })}
            >
              <View
                style={[
                  styles.toggleThumb,
                  {
                    transform: [{ translateX: config.executeSequentially ? 20 : 0 }],
                  },
                ]}
              />
            </TouchableOpacity>
          </View>

          <View style={styles.toggleRow}>
            <ThemedText style={styles.formLabel}>Show Progress</ThemedText>
            <TouchableOpacity
              style={[
                styles.toggleSwitch,
                {
                  backgroundColor: config.showProgress !== false ? '#34C759' : '#8E8E93',
                },
              ]}
              onPress={() => setConfig({ ...config, showProgress: config.showProgress === false ? true : false })}
            >
              <View
                style={[
                  styles.toggleThumb,
                  {
                    transform: [{ translateX: config.showProgress !== false ? 20 : 0 }],
                  },
                ]}
              />
            </TouchableOpacity>
          </View>

          <View style={styles.toggleRow}>
            <ThemedText style={styles.formLabel}>Show Action Count</ThemedText>
            <TouchableOpacity
              style={[
                styles.toggleSwitch,
                {
                  backgroundColor: config.showActionCount !== false ? '#34C759' : '#8E8E93',
                },
              ]}
              onPress={() => setConfig({ ...config, showActionCount: config.showActionCount === false ? true : false })}
            >
              <View
                style={[
                  styles.toggleThumb,
                  {
                    transform: [{ translateX: config.showActionCount !== false ? 20 : 0 }],
                  },
                ]}
              />
            </TouchableOpacity>
          </View>
        </View>
      </>
    );
  };

  const renderTextConfig = () => (
    <>
      <View style={styles.formGroup}>
        <ThemedText style={styles.formLabel}>Text Content *</ThemedText>
        <TextInput
          style={[
            styles.formInput,
            styles.formTextArea,
            {
              backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
              color: colorScheme === 'dark' ? '#fff' : '#000',
            },
          ]}
          value={config.text || ''}
          onChangeText={(text) => setConfig({ ...config, text })}
          placeholder="Enter text content"
          placeholderTextColor="#999"
          multiline
          numberOfLines={4}
        />
      </View>

      <View style={styles.formGroup}>
        <ThemedText style={styles.formLabel}>Font Size</ThemedText>
        <TextInput
          style={[
            styles.formInput,
            {
              backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
              color: colorScheme === 'dark' ? '#fff' : '#000',
            },
          ]}
          value={String(config.fontSize || 14)}
          onChangeText={(text) => setConfig({ ...config, fontSize: parseInt(text) || 14 })}
          keyboardType="number-pad"
        />
      </View>
    </>
  );

  const renderSliderControlConfig = () => {
    return (
      <>
        {/* Configure Devices/Actions Button */}
        <View style={styles.noConfigContainer}>
          <Ionicons name="hardware-chip-outline" size={48} color="#007AFF" />
          <ThemedText style={styles.noConfigText}>
            Configure Device Actions
          </ThemedText>
          <ThemedText style={styles.noConfigSubtext}>
            Select which devices and actions this slider will control. You can control multiple devices simultaneously.
          </ThemedText>
          <TouchableOpacity
            style={styles.configureButton}
            onPress={() => {
              if (onOpenSliderConfig) {
                onOpenSliderConfig();
              }
            }}
          >
            <Ionicons name="settings-outline" size={20} color="#fff" />
            <ThemedText style={styles.configureButtonText}>
              Configure Devices ({config.sliderDeviceActions?.length || 0})
            </ThemedText>
          </TouchableOpacity>
        </View>

        {/* Slider Configuration */}
        <View style={styles.formGroup}>
          <ThemedText style={styles.formLabel}>Slider Range</ThemedText>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <ThemedText style={[styles.formLabel, { fontSize: 12, marginBottom: 4 }]}>Min</ThemedText>
              <TextInput
                style={[
                  styles.formInput,
                  {
                    backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
                    color: colorScheme === 'dark' ? '#fff' : '#000',
                  },
                ]}
                value={String(config.sliderMin ?? 0)}
                onChangeText={(text) => setConfig({ ...config, sliderMin: parseInt(text) || 0 })}
                keyboardType="number-pad"
                placeholder="0"
                placeholderTextColor="#999"
              />
            </View>
            <View style={{ flex: 1 }}>
              <ThemedText style={[styles.formLabel, { fontSize: 12, marginBottom: 4 }]}>Max</ThemedText>
              <TextInput
                style={[
                  styles.formInput,
                  {
                    backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
                    color: colorScheme === 'dark' ? '#fff' : '#000',
                  },
                ]}
                value={String(config.sliderMax ?? 100)}
                onChangeText={(text) => setConfig({ ...config, sliderMax: parseInt(text) || 100 })}
                keyboardType="number-pad"
                placeholder="100"
                placeholderTextColor="#999"
              />
            </View>
          </View>
        </View>

        <View style={styles.formGroup}>
          <ThemedText style={styles.formLabel}>Step</ThemedText>
          <TextInput
            style={[
              styles.formInput,
              {
                backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
                color: colorScheme === 'dark' ? '#fff' : '#000',
              },
            ]}
            value={String(config.sliderStep ?? 1)}
            onChangeText={(text) => setConfig({ ...config, sliderStep: parseInt(text) || 1 })}
            keyboardType="number-pad"
            placeholder="1"
            placeholderTextColor="#999"
          />
        </View>

        {/* Slider Orientation */}
        <View style={styles.formGroup}>
          <ThemedText style={styles.formLabel}>Slider Orientation</ThemedText>
          <View style={styles.sizeButtons}>
            <TouchableOpacity
              style={[
                styles.sizeButton,
                {
                  backgroundColor: (config.sliderOrientation || 'horizontal') === 'horizontal'
                    ? '#007AFF'
                    : colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
                  borderColor: (config.sliderOrientation || 'horizontal') === 'horizontal' ? '#007AFF' : '#8E8E9350',
                },
              ]}
              onPress={() => setConfig({ ...config, sliderOrientation: 'horizontal' })}
            >
              <Ionicons
                name="swap-horizontal"
                size={20}
                color={(config.sliderOrientation || 'horizontal') === 'horizontal' ? '#fff' : '#007AFF'}
              />
              <ThemedText
                style={[
                  styles.sizeButtonText,
                  { color: (config.sliderOrientation || 'horizontal') === 'horizontal' ? '#fff' : undefined },
                ]}
              >
                Horizontal
              </ThemedText>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.sizeButton,
                {
                  backgroundColor: config.sliderOrientation === 'vertical'
                    ? '#007AFF'
                    : colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
                  borderColor: config.sliderOrientation === 'vertical' ? '#007AFF' : '#8E8E9350',
                },
              ]}
              onPress={() => setConfig({ ...config, sliderOrientation: 'vertical' })}
            >
              <Ionicons
                name="swap-vertical"
                size={20}
                color={config.sliderOrientation === 'vertical' ? '#fff' : '#007AFF'}
              />
              <ThemedText
                style={[
                  styles.sizeButtonText,
                  { color: config.sliderOrientation === 'vertical' ? '#fff' : undefined },
                ]}
              >
                Vertical
              </ThemedText>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.formGroup}>
          <ThemedText style={styles.formLabel}>Unit (Optional)</ThemedText>
          <TextInput
            style={[
              styles.formInput,
              {
                backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
                color: colorScheme === 'dark' ? '#fff' : '#000',
              },
            ]}
            value={config.sliderUnit || ''}
            onChangeText={(text) => setConfig({ ...config, sliderUnit: text })}
            placeholder="%"
            placeholderTextColor="#999"
          />
        </View>

        {/* Optional Sensor for current value */}
        <View style={styles.formGroup}>
          <ThemedText style={styles.formLabel}>Sensor (Optional - for current value display)</ThemedText>
          
          {/* Search Bar */}
          <TextInput
            style={[
              styles.searchInput,
              {
                backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
                color: colorScheme === 'dark' ? '#fff' : '#000',
              },
            ]}
            value={sensorSearchQuery}
            onChangeText={setSensorSearchQuery}
            placeholder="Search sensors..."
            placeholderTextColor="#999"
          />

          {/* Plugin Filter */}
          <View style={styles.filterGroup}>
            <ThemedText style={styles.filterLabel}>Filter by Plugin:</ThemedText>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
              <TouchableOpacity
                style={[
                  styles.filterChip,
                  !selectedPlugin && styles.filterChipActive,
                  { backgroundColor: !selectedPlugin ? '#007AFF' : (colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5') },
                ]}
                onPress={() => setSelectedPlugin('')}
              >
                <ThemedText style={[styles.filterChipText, !selectedPlugin && styles.filterChipTextActive]}>
                  All
                </ThemedText>
              </TouchableOpacity>
              {plugins.map((plugin: any) => {
                const pluginId = plugin.manifest?.id || plugin.id || '';
                return (
                <TouchableOpacity
                  key={pluginId}
                  style={[
                    styles.filterChip,
                    selectedPlugin === pluginId && styles.filterChipActive,
                    { backgroundColor: selectedPlugin === pluginId ? '#007AFF' : (colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5') },
                  ]}
                  onPress={() => {
                    setSelectedPlugin(pluginId);
                    setSelectedDevice('');
                  }}
                >
                  <ThemedText style={[styles.filterChipText, selectedPlugin === pluginId && styles.filterChipTextActive]}>
                    {plugin.manifest?.name || pluginId}
                  </ThemedText>
                </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {/* Device Filter */}
          {selectedPlugin && (
            <View style={styles.filterGroup}>
              <ThemedText style={styles.filterLabel}>Filter by Device:</ThemedText>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
                <TouchableOpacity
                  style={[
                    styles.filterChip,
                    !selectedDevice && styles.filterChipActive,
                    { backgroundColor: !selectedDevice ? '#007AFF' : (colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5') },
                  ]}
                  onPress={() => setSelectedDevice('')}
                >
                  <ThemedText style={[styles.filterChipText, !selectedDevice && styles.filterChipTextActive]}>
                    All
                  </ThemedText>
                </TouchableOpacity>
                {getDevicesForPlugin().map((device: any) => (
                  <TouchableOpacity
                    key={device.id}
                    style={[
                      styles.filterChip,
                      selectedDevice === device.id.toString() && styles.filterChipActive,
                      { backgroundColor: selectedDevice === device.id.toString() ? '#007AFF' : (colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5') },
                    ]}
                    onPress={() => setSelectedDevice(device.id.toString())}
                  >
                    <ThemedText style={[styles.filterChipText, selectedDevice === device.id.toString() && styles.filterChipTextActive]}>
                      {device.name}
                    </ThemedText>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          {loading ? (
            <ActivityIndicator size="small" color="#007AFF" />
          ) : getFilteredSensors().length === 0 ? (
            <ThemedText style={styles.noDataText}>No sensors match your filters</ThemedText>
          ) : (
            <ScrollView style={styles.sensorList} nestedScrollEnabled>
              <TouchableOpacity
                style={[
                  styles.sensorItem,
                  {
                    backgroundColor: !config.sliderSensorId
                      ? '#007AFF20'
                      : colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
                    borderColor: !config.sliderSensorId ? '#007AFF' : 'transparent',
                  },
                ]}
                onPress={() => setConfig({ ...config, sliderSensorId: undefined })}
              >
                <ThemedText style={styles.sensorName}>None (use default value)</ThemedText>
                {!config.sliderSensorId && (
                  <Ionicons name="checkmark-circle" size={24} color="#007AFF" />
                )}
              </TouchableOpacity>
              {getFilteredSensors().map((sensor: any) => (
                <TouchableOpacity
                  key={sensor.id}
                  style={[
                    styles.sensorItem,
                    {
                      backgroundColor: config.sliderSensorId === sensor.id
                        ? '#007AFF20'
                        : colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
                      borderColor: config.sliderSensorId === sensor.id ? '#007AFF' : 'transparent',
                    },
                  ]}
                  onPress={() => setConfig({ ...config, sliderSensorId: sensor.id })}
                >
                  <View style={styles.sensorInfo}>
                    <ThemedText style={styles.sensorName}>{sensor.name}</ThemedText>
                    {sensor.device && (
                      <ThemedText style={styles.sensorDevice}>
                        <Ionicons name="cube-outline" size={12} color="#666" /> {sensor.device.name}
                      </ThemedText>
                    )}
                  </View>
                  {config.sliderSensorId === sensor.id && (
                    <Ionicons name="checkmark-circle" size={24} color="#007AFF" />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </View>

        <View style={styles.formGroup}>
          <ThemedText style={styles.formLabel}>Default Value</ThemedText>
          <TextInput
            style={[
              styles.formInput,
              {
                backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
                color: colorScheme === 'dark' ? '#fff' : '#000',
              },
            ]}
            value={String(config.sliderDefaultValue ?? 0)}
            onChangeText={(text) => setConfig({ ...config, sliderDefaultValue: parseInt(text) || 0 })}
            keyboardType="number-pad"
            placeholder="0"
            placeholderTextColor="#999"
          />
        </View>

        <View style={styles.formGroup}>
          <ThemedText style={styles.formLabel}>Display Icon (Optional)</ThemedText>
          <TouchableOpacity
            style={[
              styles.iconPickerButton,
              {
                backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
              },
            ]}
            onPress={() => {
              console.log('Icon picker button pressed (slider)!');
              if (onOpenIconPicker) {
                onOpenIconPicker();
              }
            }}
          >
            {config.displayIcon && config.useIoniconsIcon ? (
              <Ionicons 
                name={config.displayIcon as any} 
                size={32} 
                color={colorScheme === 'dark' ? '#fff' : '#000'} 
              />
            ) : (
              <ThemedText style={styles.iconPickerPlaceholder}>
                {config.displayIcon || '🎚️ Tap to select'}
              </ThemedText>
            )}
          </TouchableOpacity>
        </View>

        {/* Display Options */}
        <View style={styles.formGroup}>
          <ThemedText style={styles.formLabel}>Display Options</ThemedText>
          
          {/* Show Title */}
          <View style={styles.toggleRow}>
            <ThemedText style={styles.formLabel}>Show Widget Title</ThemedText>
            <TouchableOpacity
              style={[
                styles.toggleSwitch,
                {
                  backgroundColor: config.showTitle !== false ? '#007AFF' : '#8E8E93',
                },
              ]}
              onPress={() => setConfig({ ...config, showTitle: config.showTitle === false ? true : false })}
            >
              <View
                style={[
                  styles.toggleThumb,
                  {
                    alignSelf: config.showTitle !== false ? 'flex-end' : 'flex-start',
                  },
                ]}
              />
            </TouchableOpacity>
          </View>

          {/* Show Value */}
          <View style={styles.toggleRow}>
            <ThemedText style={styles.formLabel}>Show Current Value</ThemedText>
            <TouchableOpacity
              style={[
                styles.toggleSwitch,
                {
                  backgroundColor: config.sliderShowValue !== false ? '#007AFF' : '#8E8E93',
                },
              ]}
              onPress={() => setConfig({ ...config, sliderShowValue: config.sliderShowValue === false ? true : false })}
            >
              <View
                style={[
                  styles.toggleThumb,
                  {
                    alignSelf: config.sliderShowValue !== false ? 'flex-end' : 'flex-start',
                  },
                ]}
              />
            </TouchableOpacity>
          </View>

          {/* Show Device Info */}
          <View style={styles.toggleRow}>
            <ThemedText style={styles.formLabel}>Show Device Info</ThemedText>
            <TouchableOpacity
              style={[
                styles.toggleSwitch,
                {
                  backgroundColor: config.sliderShowDeviceInfo ? '#007AFF' : '#8E8E93',
                },
              ]}
              onPress={() => setConfig({ ...config, sliderShowDeviceInfo: !config.sliderShowDeviceInfo })}
            >
              <View
                style={[
                  styles.toggleThumb,
                  {
                    alignSelf: config.sliderShowDeviceInfo ? 'flex-end' : 'flex-start',
                  },
                ]}
              />
            </TouchableOpacity>
          </View>
        </View>
      </>
    );
  };

  const renderConfigFields = () => {
    switch (widgetType) {
      case 'sensor-value':
        return renderSensorConfig();
      case 'sensor-chart':
        return renderSensorChartConfig();
      case 'device-action':
        return renderDeviceActionConfig();
      case 'multi-device-action':
        return renderMultiDeviceActionConfig();
      case 'slider-control':
        return renderSliderControlConfig();
      case 'scene-trigger':
        return renderSceneTriggerConfig();
      case 'text':
        return renderTextConfig();
      case 'clock':
      case 'system-info':
        return (
          <View style={styles.noConfigContainer}>
            <Ionicons name="checkmark-circle-outline" size={48} color="#34C759" />
            <ThemedText style={styles.noConfigText}>
              This widget type does not require additional configuration
            </ThemedText>
          </View>
        );
      default:
        return null;
    }
  };

  return (
    <>
      <Modal
        visible={visible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={onClose}
      >
        <ThemedView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <ThemedText type="subtitle" style={styles.modalTitle}>
              Configure Widget
            </ThemedText>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={28} color={colorScheme === 'dark' ? '#fff' : '#000'} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            {/* Widget Title Input */}
            <View style={styles.formGroup}>
              <ThemedText style={styles.formLabel}>Widget Title</ThemedText>
              <TextInput
                style={[
                  styles.formInput,
                  {
                    backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
                    color: colorScheme === 'dark' ? '#fff' : '#000',
                  },
                ]}
                value={title}
                onChangeText={setTitle}
                placeholder="Enter widget title"
                placeholderTextColor="#999"
              />
            </View>

            {/* Widget Size Selector */}
            <View style={styles.formGroup}>
              <ThemedText style={styles.formLabel}>Widget Size</ThemedText>
              
              {/* Width Selector */}
              <View style={styles.sizeSection}>
                <View style={styles.sizeLabelRow}>
                  <ThemedText style={styles.sizeLabel}>Width</ThemedText>
                  <ThemedText style={styles.sizeValue}>{size.width} {size.width === 1 ? 'column' : 'columns'}</ThemedText>
                </View>
                <View style={styles.sizeButtons}>
                  {[1, 2, 3, 4].map((width) => (
                    <TouchableOpacity
                      key={`width-${width}`}
                      style={[
                        styles.sizeButton,
                        {
                          backgroundColor: size.width === width
                            ? '#007AFF'
                            : colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
                          borderColor: size.width === width
                            ? '#007AFF'
                            : colorScheme === 'dark' ? '#3a3a3c' : '#d1d1d6',
                        },
                      ]}
                      onPress={() => setSize({ ...size, width })}
                    >
                      <ThemedText
                        style={[
                          styles.sizeButtonText,
                          { color: size.width === width ? '#fff' : colorScheme === 'dark' ? '#fff' : '#000' },
                        ]}
                      >
                        {width}
                      </ThemedText>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Height Selector */}
              <View style={styles.sizeSection}>
                <View style={styles.sizeLabelRow}>
                  <ThemedText style={styles.sizeLabel}>Height</ThemedText>
                  <ThemedText style={styles.sizeValue}>{size.height} {size.height === 1 ? 'row' : 'rows'}</ThemedText>
                </View>
                <View style={styles.sizeButtons}>
                  {[1, 2, 3, 4].map((height) => (
                    <TouchableOpacity
                      key={`height-${height}`}
                      style={[
                        styles.sizeButton,
                        {
                          backgroundColor: size.height === height
                            ? '#007AFF'
                            : colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
                          borderColor: size.height === height
                            ? '#007AFF'
                            : colorScheme === 'dark' ? '#3a3a3c' : '#d1d1d6',
                        },
                      ]}
                      onPress={() => setSize({ ...size, height })}
                    >
                      <ThemedText
                        style={[
                          styles.sizeButtonText,
                          { color: size.height === height ? '#fff' : colorScheme === 'dark' ? '#fff' : '#000' },
                        ]}
                      >
                        {height}
                      </ThemedText>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Visual Preview */}
              <View style={styles.sizePreview}>
                <ThemedText style={styles.sizePreviewLabel}>Preview</ThemedText>
                <View style={styles.sizePreviewGrid}>
                  {Array.from({ length: 4 }).map((_, row) => (
                    <View key={row} style={styles.sizePreviewRow}>
                      {Array.from({ length: 4 }).map((_, col) => (
                        <View
                          key={col}
                          style={[
                            styles.sizePreviewCell,
                            {
                              backgroundColor:
                                row < size.height && col < size.width
                                  ? '#007AFF'
                                  : colorScheme === 'dark' ? '#2c2c2e' : '#e5e5e5',
                            },
                          ]}
                        />
                      ))}
                    </View>
                  ))}
                </View>
              </View>
            </View>

            {renderConfigFields()}
          </ScrollView>

          <View style={styles.modalActions}>
            <TouchableOpacity style={[styles.modalButton, styles.modalButtonCancel]} onPress={onClose}>
              <ThemedText style={styles.modalButtonText}>Cancel</ThemedText>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.modalButton, styles.modalButtonPrimary]}
              onPress={handleSave}
            >
              <ThemedText style={styles.modalButtonTextPrimary}>Save Configuration</ThemedText>
            </TouchableOpacity>
          </View>
        </ThemedView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    paddingTop: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#8E8E9320',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '600',
  },
  modalContent: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  formGroup: {
    marginBottom: 20,
  },
  formLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  formInput: {
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
  },
  formTextArea: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  filterChipsContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  filterChipActive: {
    backgroundColor: '#007AFF',
  },
  filterChipTextActive: {
    color: '#fff',
  },
  filterGroup: {
    marginTop: 12,
    marginBottom: 12,
  },
  filterLabel: {
    fontSize: 13,
    fontWeight: '500',
    marginBottom: 8,
    opacity: 0.7,
  },
  filterScroll: {
    flexGrow: 0,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  searchInput: {
    padding: 14,
    borderRadius: 10,
    fontSize: 15,
    marginBottom: 12,
  },
  pickerContainer: {
    maxHeight: 250,
    borderRadius: 12,
  },
  pickerItem: {
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  sensorItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 10,
    marginBottom: 8,
    borderWidth: 2,
  },
  sensorInfo: {
    flex: 1,
  },
  sensorName: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  sensorDevice: {
    fontSize: 11,
    opacity: 0.5,
    marginBottom: 4,
  },
  sensorList: {
    maxHeight: 300,
  },
  noDataText: {
    fontSize: 14,
    opacity: 0.6,
    textAlign: 'center',
    paddingVertical: 20,
  },
  sensorMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
    gap: 8,
  },
  sensorMetaText: {
    fontSize: 11,
    opacity: 0.6,
    flex: 1,
  },
  sensorValue: {
    fontSize: 12,
    fontWeight: '600',
    opacity: 0.8,
  },
  pickerItemText: {
    fontSize: 14,
    fontWeight: '600',
  },
  pickerItemSubtext: {
    fontSize: 12,
    opacity: 0.6,
    marginTop: 2,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
  },
  emptyStateText: {
    fontSize: 13,
    opacity: 0.6,
    marginTop: 8,
  },
  instructionContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    paddingHorizontal: 24,
  },
  instructionText: {
    fontSize: 14,
    opacity: 0.7,
    marginTop: 12,
    textAlign: 'center',
  },
  parametersContainer: {
    backgroundColor: '#8E8E9310',
    borderRadius: 12,
    padding: 12,
  },
  sceneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sceneIcon: {
    fontSize: 20,
  },
  noConfigContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
  },
  noConfigText: {
    fontSize: 14,
    opacity: 0.7,
    marginTop: 16,
    textAlign: 'center',
  },
  noConfigSubtext: {
    fontSize: 12,
    opacity: 0.5,
    marginTop: 8,
    textAlign: 'center',
    paddingHorizontal: 24,
  },
  configureButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#007AFF',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 24,
    shadowColor: '#007AFF',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  configureButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
    marginLeft: 8,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#8E8E9320',
  },
  modalButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalButtonCancel: {
    backgroundColor: '#8E8E9320',
  },
  modalButtonPrimary: {
    backgroundColor: '#007AFF',
  },
  modalButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  modalButtonTextPrimary: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  sizeSection: {
    marginBottom: 16,
  },
  sizeLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  sizeLabel: {
    fontSize: 13,
    fontWeight: '500',
    opacity: 0.7,
  },
  sizeValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#007AFF',
  },
  sizeButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  sizeButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  sizeButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  sizePreview: {
    marginTop: 16,
    padding: 16,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.02)',
  },
  sizePreviewLabel: {
    fontSize: 13,
    fontWeight: '500',
    opacity: 0.7,
    marginBottom: 12,
  },
  sizePreviewGrid: {
    gap: 4,
  },
  sizePreviewRow: {
    flexDirection: 'row',
    gap: 4,
  },
  sizePreviewCell: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 6,
  },
  colorOptions: {
    flexDirection: 'row',
    gap: 12,
    flexWrap: 'wrap',
  },
  colorOption: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 3,
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  toggleSwitch: {
    width: 48,
    height: 28,
    borderRadius: 14,
    padding: 4,
    justifyContent: 'center',
  },
  toggleThumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  iconPickerButton: {
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 80,
  },
  iconPickerPlaceholder: {
    fontSize: 28,
    opacity: 0.5,
  },
  iconPickerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  iconPickerContainer: {
    height: '80%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 5,
  },
  iconPickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#8E8E9320',
  },
  iconPickerTitle: {
    fontSize: 20,
    fontWeight: '600',
  },
  categoryTabs: {
    flexGrow: 0,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#8E8E9320',
  },
  categoryTab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
  },
  categoryTabActive: {
    backgroundColor: '#007AFF',
  },
  categoryTabText: {
    fontSize: 14,
    fontWeight: '500',
  },
  categoryTabTextActive: {
    color: '#fff',
    fontWeight: '600',
  },
  iconsGrid: {
    flex: 1,
    paddingHorizontal: 16,
  },
  iconsGridContent: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingVertical: 16,
  },
  iconButton: {
    width: '18%',
    aspectRatio: 1,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
});

