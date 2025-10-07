import type { DeviceSensor } from '@/api/types';
import { SensorHistoryModal } from '@/components/SensorHistoryModal';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/contexts/AuthContext';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    RefreshControl,
    ScrollView,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';

export default function SensorsScreen() {
  const { api } = useAuth();
  const colorScheme = useColorScheme();
  const [sensors, setSensors] = useState<DeviceSensor[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [pluginFilter, setPluginFilter] = useState<string>('all');
  const [deviceFilter, setDeviceFilter] = useState<string>('all');
  const [visibilityFilter, setVisibilityFilter] = useState<string>('all');
  const [showFilters, setShowFilters] = useState(false);
  const [selectedSensor, setSelectedSensor] = useState<DeviceSensor | null>(null);
  const [historyModalVisible, setHistoryModalVisible] = useState(false);

  const loadSensors = async (isRefreshing = false) => {
    try {
      if (!isRefreshing) setLoading(true);
      setError(null);

      const response = await api.sensors.getAll();

      if (response.success) {
        setSensors(response.data?.sensors || []);
      } else {
        setError(response.error || 'Failed to fetch sensors');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error occurred');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadSensors(true);
  }, []);

  const getSensorIcon = (type: string, category?: string): keyof typeof Ionicons.glyphMap => {
    const lowerType = type.toLowerCase();
    const lowerCategory = category?.toLowerCase() || '';

    if (lowerType.includes('temperature') || lowerCategory.includes('temperature')) {
      return 'thermometer';
    }
    if (lowerType.includes('humidity') || lowerCategory.includes('humidity')) {
      return 'water';
    }
    if (lowerType.includes('light') || lowerCategory.includes('light')) {
      return 'sunny';
    }
    if (lowerType.includes('motion') || lowerType.includes('presence')) {
      return 'walk';
    }
    if (lowerType.includes('energy') || lowerType.includes('power')) {
      return 'flash';
    }
    if (lowerType.includes('wind') || lowerType.includes('air')) {
      return 'cloudy';
    }
    return 'speedometer';
  };

  const getSensorIconColor = (type: string, category?: string): string => {
    const lowerType = type.toLowerCase();
    const lowerCategory = category?.toLowerCase() || '';

    if (lowerType.includes('temperature') || lowerCategory.includes('temperature')) {
      return '#FF453A';
    }
    if (lowerType.includes('humidity') || lowerCategory.includes('humidity')) {
      return '#007AFF';
    }
    if (lowerType.includes('light') || lowerCategory.includes('light')) {
      return '#FFCC00';
    }
    if (lowerType.includes('motion') || lowerType.includes('presence')) {
      return '#34C759';
    }
    if (lowerType.includes('energy') || lowerType.includes('power')) {
      return '#AF52DE';
    }
    return '#999';
  };

  const formatSensorValue = (sensor: DeviceSensor): string => {
    if (sensor.numeric_value !== null && sensor.numeric_value !== undefined) {
      const numValue = sensor.numeric_value;

      if (sensor.unit) {
        if (sensor.unit === '°C' || sensor.unit === '°F') {
          return `${numValue.toFixed(1)}${sensor.unit}`;
        }
        if (sensor.unit === '%') {
          return `${Math.round(numValue)}%`;
        }
        if (sensor.unit === 'lux') {
          return `${Math.round(numValue)} lux`;
        }
        return `${numValue} ${sensor.unit}`;
      }

      if (sensor.type.toLowerCase().includes('temperature')) {
        return `${(numValue / 100).toFixed(1)}°C`;
      }

      return numValue.toString();
    }

    if (sensor.unit) {
      return `${sensor.value} ${sensor.unit}`;
    }

    return sensor.value;
  };

  const formatLastUpdate = (updatedAt?: string): string => {
    if (!updatedAt) return 'Never';

    const date = new Date(updatedAt);
    const now = new Date();
    const diff = now.getTime() - date.getTime();

    const minutes = Math.floor(diff / (1000 * 60));
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;

    return date.toLocaleDateString();
  };

  const uniqueCategories = useMemo(() => {
    const categories = [...new Set(sensors.map((sensor) => sensor.category).filter(Boolean))];
    return categories.sort();
  }, [sensors]);

  const uniqueTypes = useMemo(() => {
    const types = [...new Set(sensors.map((sensor) => sensor.type))];
    return types.sort();
  }, [sensors]);

  const uniquePlugins = useMemo(() => {
    const plugins = [...new Set(sensors.map((sensor) => sensor.plugin_id))];
    return plugins.sort();
  }, [sensors]);

  // Get devices filtered by plugin if a plugin is selected
  const availableDevices = useMemo(() => {
    const filteredBySensor = pluginFilter === 'all' 
      ? sensors 
      : sensors.filter(s => s.plugin_id === pluginFilter);
    
    const devicesMap = new Map<number, { id: number; name: string; plugin_id: string }>();
    
    filteredBySensor.forEach(sensor => {
      if (sensor.device && !devicesMap.has(sensor.device.id)) {
        devicesMap.set(sensor.device.id, {
          id: sensor.device.id,
          name: sensor.device.name,
          plugin_id: sensor.device.plugin_id,
        });
      }
    });
    
    return Array.from(devicesMap.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [sensors, pluginFilter]);

  // Reset device filter when plugin filter changes
  useEffect(() => {
    if (pluginFilter !== 'all') {
      // Check if current device filter is still valid
      const deviceStillValid = availableDevices.some(d => d.id.toString() === deviceFilter);
      if (!deviceStillValid && deviceFilter !== 'all') {
        setDeviceFilter('all');
      }
    }
  }, [pluginFilter, availableDevices, deviceFilter]);

  const filteredSensors = useMemo(() => {
    return sensors.filter((sensor) => {
      const matchesSearch =
        searchTerm === '' ||
        sensor.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        sensor.type.toLowerCase().includes(searchTerm.toLowerCase()) ||
        sensor.category?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        sensor.plugin_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        sensor.device?.name.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesCategory = categoryFilter === 'all' || sensor.category === categoryFilter;
      const matchesType = typeFilter === 'all' || sensor.type === typeFilter;
      const matchesPlugin = pluginFilter === 'all' || sensor.plugin_id === pluginFilter;
      const matchesDevice = deviceFilter === 'all' || sensor.device?.id.toString() === deviceFilter;
      const matchesVisibility =
        visibilityFilter === 'all' ||
        (visibilityFilter === 'visible' && sensor.is_visible) ||
        (visibilityFilter === 'hidden' && !sensor.is_visible);

      return matchesSearch && matchesCategory && matchesType && matchesPlugin && matchesDevice && matchesVisibility;
    });
  }, [sensors, searchTerm, categoryFilter, typeFilter, pluginFilter, deviceFilter, visibilityFilter]);

  const clearFilters = () => {
    setSearchTerm('');
    setCategoryFilter('all');
    setTypeFilter('all');
    setPluginFilter('all');
    setDeviceFilter('all');
    setVisibilityFilter('all');
  };

  const activeFiltersCount = [
    categoryFilter !== 'all',
    typeFilter !== 'all',
    pluginFilter !== 'all',
    deviceFilter !== 'all',
    visibilityFilter !== 'all',
  ].filter(Boolean).length;

  const handleViewHistory = (sensor: DeviceSensor) => {
    setSelectedSensor(sensor);
    setHistoryModalVisible(true);
  };

  const visibleSensors = sensors.filter((s) => s.is_visible);
  const recentSensors = sensors.filter((s) => {
    if (!s.updated_at) return false;
    const updateTime = new Date(s.updated_at).getTime();
    const oneHourAgo = Date.now() - 60 * 60 * 1000;
    return updateTime > oneHourAgo;
  });

  useEffect(() => {
    loadSensors();
  }, []);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <ThemedText style={styles.loadingText}>Loading sensors...</ThemedText>
      </View>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Stats */}
        <View style={styles.statsSection}>
          <View style={[styles.statsCard, { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5' }]}>
            <View style={styles.statsGrid}>
              <View style={styles.statItem}>
                <View style={[styles.statIconContainer, { backgroundColor: '#007AFF20' }]}>
                  <Ionicons name="pulse" size={20} color="#007AFF" />
                </View>
                <ThemedText style={styles.statValue}>{sensors.length}</ThemedText>
                <ThemedText style={styles.statLabel}>Total</ThemedText>
              </View>
              <View style={styles.statItem}>
                <View style={[styles.statIconContainer, { backgroundColor: '#34C75920' }]}>
                  <Ionicons name="eye" size={20} color="#34C759" />
                </View>
                <ThemedText style={[styles.statValue, { color: '#34C759' }]}>{visibleSensors.length}</ThemedText>
                <ThemedText style={styles.statLabel}>Visible</ThemedText>
              </View>
              <View style={styles.statItem}>
                <View style={[styles.statIconContainer, { backgroundColor: '#FF950020' }]}>
                  <Ionicons name="time" size={20} color="#FF9500" />
                </View>
                <ThemedText style={[styles.statValue, { color: '#FF9500' }]}>{recentSensors.length}</ThemedText>
                <ThemedText style={styles.statLabel}>Active</ThemedText>
              </View>
            </View>
          </View>
        </View>

        {/* Search and Filter */}
        <View style={styles.filtersSection}>
          <View style={styles.searchRow}>
            <View style={[styles.searchBar, { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5' }]}>
              <Ionicons name="search" size={18} color="#999" />
              <TextInput
                style={[styles.searchInput, { color: colorScheme === 'dark' ? '#fff' : '#000' }]}
                placeholder="Search sensors..."
                placeholderTextColor="#999"
                value={searchTerm}
                onChangeText={setSearchTerm}
              />
              {searchTerm.length > 0 && (
                <TouchableOpacity onPress={() => setSearchTerm('')}>
                  <Ionicons name="close-circle" size={18} color="#999" />
                </TouchableOpacity>
              )}
            </View>
            <TouchableOpacity
              style={[
                styles.filterButton,
                { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5' },
              ]}
              onPress={() => setShowFilters(!showFilters)}
            >
              <Ionicons name="options" size={20} color={activeFiltersCount > 0 ? '#007AFF' : '#999'} />
              {activeFiltersCount > 0 && (
                <View style={styles.filterBadge}>
                  <ThemedText style={styles.filterBadgeText}>{activeFiltersCount}</ThemedText>
                </View>
              )}
            </TouchableOpacity>
          </View>

          {showFilters && (
            <View style={[styles.filterPanel, { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5' }]}>
              {/* Category Filter */}
              <View style={styles.filterGroup}>
                <ThemedText style={styles.filterLabel}>Category</ThemedText>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterOptions}>
                  <TouchableOpacity
                    style={[
                      styles.filterChip,
                      categoryFilter === 'all' && styles.filterChipActive,
                      { backgroundColor: categoryFilter === 'all' ? '#007AFF' : colorScheme === 'dark' ? '#2c2c2e' : '#e5e5e5' },
                    ]}
                    onPress={() => setCategoryFilter('all')}
                  >
                    <ThemedText style={[styles.filterChipText, categoryFilter === 'all' && { color: '#fff' }]}>
                      All
                    </ThemedText>
                  </TouchableOpacity>
                  {uniqueCategories.map((category) => (
                    <TouchableOpacity
                      key={category}
                      style={[
                        styles.filterChip,
                        categoryFilter === category && styles.filterChipActive,
                        { backgroundColor: categoryFilter === category ? '#007AFF' : colorScheme === 'dark' ? '#2c2c2e' : '#e5e5e5' },
                      ]}
                      onPress={() => setCategoryFilter(category)}
                    >
                      <ThemedText style={[styles.filterChipText, categoryFilter === category && { color: '#fff' }]}>
                        {category}
                      </ThemedText>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>

              {/* Type Filter */}
              <View style={styles.filterGroup}>
                <ThemedText style={styles.filterLabel}>Type</ThemedText>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterOptions}>
                  <TouchableOpacity
                    style={[
                      styles.filterChip,
                      typeFilter === 'all' && styles.filterChipActive,
                      { backgroundColor: typeFilter === 'all' ? '#007AFF' : colorScheme === 'dark' ? '#2c2c2e' : '#e5e5e5' },
                    ]}
                    onPress={() => setTypeFilter('all')}
                  >
                    <ThemedText style={[styles.filterChipText, typeFilter === 'all' && { color: '#fff' }]}>
                      All
                    </ThemedText>
                  </TouchableOpacity>
                  {uniqueTypes.map((type) => (
                    <TouchableOpacity
                      key={type}
                      style={[
                        styles.filterChip,
                        typeFilter === type && styles.filterChipActive,
                        { backgroundColor: typeFilter === type ? '#007AFF' : colorScheme === 'dark' ? '#2c2c2e' : '#e5e5e5' },
                      ]}
                      onPress={() => setTypeFilter(type)}
                    >
                      <ThemedText style={[styles.filterChipText, typeFilter === type && { color: '#fff' }]}>
                        {type}
                      </ThemedText>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>

              {/* Plugin Filter */}
              <View style={styles.filterGroup}>
                <ThemedText style={styles.filterLabel}>Plugin / Addon</ThemedText>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterOptions}>
                  <TouchableOpacity
                    style={[
                      styles.filterChip,
                      pluginFilter === 'all' && styles.filterChipActive,
                      { backgroundColor: pluginFilter === 'all' ? '#007AFF' : colorScheme === 'dark' ? '#2c2c2e' : '#e5e5e5' },
                    ]}
                    onPress={() => setPluginFilter('all')}
                  >
                    <ThemedText style={[styles.filterChipText, pluginFilter === 'all' && { color: '#fff' }]}>
                      All
                    </ThemedText>
                  </TouchableOpacity>
                  {uniquePlugins.map((plugin) => (
                    <TouchableOpacity
                      key={plugin}
                      style={[
                        styles.filterChip,
                        pluginFilter === plugin && styles.filterChipActive,
                        { backgroundColor: pluginFilter === plugin ? '#007AFF' : colorScheme === 'dark' ? '#2c2c2e' : '#e5e5e5' },
                      ]}
                      onPress={() => setPluginFilter(plugin)}
                    >
                      <ThemedText style={[styles.filterChipText, pluginFilter === plugin && { color: '#fff' }]}>
                        {plugin}
                      </ThemedText>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>

              {/* Device Filter - Only show if there are devices available */}
              {availableDevices.length > 0 && (
                <View style={styles.filterGroup}>
                  <ThemedText style={styles.filterLabel}>
                    Device {pluginFilter !== 'all' && `(${pluginFilter})`}
                  </ThemedText>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterOptions}>
                    <TouchableOpacity
                      style={[
                        styles.filterChip,
                        deviceFilter === 'all' && styles.filterChipActive,
                        { backgroundColor: deviceFilter === 'all' ? '#007AFF' : colorScheme === 'dark' ? '#2c2c2e' : '#e5e5e5' },
                      ]}
                      onPress={() => setDeviceFilter('all')}
                    >
                      <ThemedText style={[styles.filterChipText, deviceFilter === 'all' && { color: '#fff' }]}>
                        All Devices
                      </ThemedText>
                    </TouchableOpacity>
                    {availableDevices.map((device) => (
                      <TouchableOpacity
                        key={device.id}
                        style={[
                          styles.filterChip,
                          deviceFilter === device.id.toString() && styles.filterChipActive,
                          { backgroundColor: deviceFilter === device.id.toString() ? '#007AFF' : colorScheme === 'dark' ? '#2c2c2e' : '#e5e5e5' },
                        ]}
                        onPress={() => setDeviceFilter(device.id.toString())}
                      >
                        <ThemedText style={[styles.filterChipText, deviceFilter === device.id.toString() && { color: '#fff' }]}>
                          {device.name}
                        </ThemedText>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              )}

              {/* Visibility Filter */}
              <View style={styles.filterGroup}>
                <ThemedText style={styles.filterLabel}>Visibility</ThemedText>
                <View style={styles.filterOptions}>
                  {['all', 'visible', 'hidden'].map((visibility) => (
                    <TouchableOpacity
                      key={visibility}
                      style={[
                        styles.filterChip,
                        visibilityFilter === visibility && styles.filterChipActive,
                        { backgroundColor: visibilityFilter === visibility ? '#007AFF' : colorScheme === 'dark' ? '#2c2c2e' : '#e5e5e5' },
                      ]}
                      onPress={() => setVisibilityFilter(visibility)}
                    >
                      <ThemedText style={[styles.filterChipText, visibilityFilter === visibility && { color: '#fff' }]}>
                        {visibility.charAt(0).toUpperCase() + visibility.slice(1)}
                      </ThemedText>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Clear Filters */}
              {activeFiltersCount > 0 && (
                <TouchableOpacity
                  style={[styles.clearFiltersButton, { backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#e5e5e5' }]}
                  onPress={clearFilters}
                >
                  <Ionicons name="close-circle" size={16} color="#FF453A" />
                  <ThemedText style={styles.clearFiltersText}>Clear All Filters</ThemedText>
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>

        {/* Error */}
        {error && (
          <View style={[styles.errorCard, { backgroundColor: '#FF453A20' }]}>
            <Ionicons name="alert-circle" size={20} color="#FF453A" />
            <ThemedText style={styles.errorText}>{error}</ThemedText>
          </View>
        )}

        {/* Sensors List */}
        <View style={styles.sensorsSection}>
          {filteredSensors.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="pulse-outline" size={64} color="#999" />
              <ThemedText style={styles.emptyTitle}>No sensors found</ThemedText>
              <ThemedText style={styles.emptyDescription}>
                {searchTerm || categoryFilter !== 'all'
                  ? 'Try adjusting your filters'
                  : 'No sensors have been registered yet'}
              </ThemedText>
            </View>
          ) : (
            filteredSensors.map((sensor) => {
              const iconName = getSensorIcon(sensor.type, sensor.category);
              const iconColor = getSensorIconColor(sensor.type, sensor.category);

              return (
                <TouchableOpacity
                  key={sensor.id}
                  style={[
                    styles.sensorCard,
                    { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5' },
                  ]}
                  onPress={() => handleViewHistory(sensor)}
                  activeOpacity={0.7}
                >
                  <View style={styles.sensorContent}>
                    <View style={[styles.sensorIcon, { backgroundColor: `${iconColor}20` }]}>
                      <Ionicons name={iconName} size={24} color={iconColor} />
                    </View>
                    <View style={styles.sensorInfo}>
                      <ThemedText style={styles.sensorName} numberOfLines={1}>
                        {sensor.name}
                      </ThemedText>
                      <View style={styles.sensorMeta}>
                        <View style={[styles.typeBadge, { backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#e5e5e5' }]}>
                          <ThemedText style={styles.typeBadgeText}>{sensor.type}</ThemedText>
                        </View>
                        {!sensor.is_visible && (
                          <View style={[styles.hiddenBadge, { backgroundColor: '#99999920' }]}>
                            <Ionicons name="eye-off" size={10} color="#999" />
                            <ThemedText style={styles.hiddenBadgeText}>Hidden</ThemedText>
                          </View>
                        )}
                      </View>
                    </View>
                    <View style={styles.sensorValue}>
                      <ThemedText style={styles.valueText}>{formatSensorValue(sensor)}</ThemedText>
                      <ThemedText style={styles.updateText}>{formatLastUpdate(sensor.updated_at)}</ThemedText>
                    </View>
                  </View>
                  <TouchableOpacity
                    style={styles.historyButton}
                    onPress={() => handleViewHistory(sensor)}
                  >
                    <Ionicons name="trending-up" size={16} color="#007AFF" />
                  </TouchableOpacity>
                </TouchableOpacity>
              );
            })
          )}
        </View>
      </ScrollView>

      {/* History Modal */}
      <SensorHistoryModal
        visible={historyModalVisible}
        sensor={selectedSensor}
        onClose={() => setHistoryModalVisible(false)}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    opacity: 0.6,
  },
  statsSection: {
    padding: 16,
  },
  statsCard: {
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
    gap: 8,
  },
  statIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
  },
  statLabel: {
    fontSize: 11,
    opacity: 0.6,
  },
  filtersSection: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 10,
  },
  searchRow: {
    flexDirection: 'row',
    gap: 10,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
  },
  filterButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  filterBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: '#007AFF',
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#fff',
  },
  filterPanel: {
    borderRadius: 12,
    padding: 12,
    gap: 12,
  },
  filterGroup: {
    gap: 8,
  },
  filterLabel: {
    fontSize: 11,
    fontWeight: '600',
    opacity: 0.6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  filterOptions: {
    flexDirection: 'row',
    gap: 6,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    marginRight: 6,
  },
  filterChipActive: {
    backgroundColor: '#007AFF',
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '500',
  },
  clearFiltersButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 8,
    marginTop: 4,
  },
  clearFiltersText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FF453A',
  },
  errorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 12,
    borderRadius: 12,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    color: '#FF453A',
  },
  sensorsSection: {
    padding: 16,
    paddingTop: 0,
    gap: 10,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 48,
    paddingHorizontal: 32,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 14,
    opacity: 0.6,
    textAlign: 'center',
  },
  sensorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    padding: 12,
    gap: 10,
  },
  sensorContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  sensorIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sensorInfo: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  sensorName: {
    fontSize: 14,
    fontWeight: '600',
  },
  sensorMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  typeBadgeText: {
    fontSize: 10,
    fontWeight: '600',
  },
  hiddenBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
  },
  hiddenBadgeText: {
    fontSize: 10,
    color: '#999',
  },
  sensorValue: {
    alignItems: 'flex-end',
    gap: 2,
  },
  valueText: {
    fontSize: 16,
    fontWeight: '700',
  },
  updateText: {
    fontSize: 10,
    opacity: 0.5,
  },
  historyButton: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

