import type { Device } from '@/api/types';
import { DeviceActionsModal } from '@/components/DeviceActionsModal';
import { DeviceRenameModal } from '@/components/DeviceRenameModal';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/contexts/AuthContext';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, RefreshControl, ScrollView, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';

export default function DevicesScreen() {
  const { api } = useAuth();
  const colorScheme = useColorScheme();
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedPlugin, setSelectedPlugin] = useState<string>('');
  const [selectedDevice, setSelectedDevice] = useState<Device | null>(null);
  const [actionsModalVisible, setActionsModalVisible] = useState(false);
  const [renameModalVisible, setRenameModalVisible] = useState(false);
  const [deviceToRename, setDeviceToRename] = useState<Device | null>(null);

  const fetchDevices = async () => {
    if (!api) return;

    try {
      const response = await api.devices.getAll();
      
      if (response.success && response.data?.devices) {
        setDevices(response.data.devices);
      }
    } catch (error) {
      console.error('Error fetching devices:', error);
      Alert.alert('Error', 'Failed to load devices');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDevices();
  }, [api]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchDevices();
  };

  const handleViewActions = (device: Device) => {
    setSelectedDevice(device);
    setActionsModalVisible(true);
  };

  const handleRenameDevice = (device: Device) => {
    setDeviceToRename(device);
    setRenameModalVisible(true);
  };

  const handleRenameSuccess = (device: Device, newName: string) => {
    setDevices(prevDevices =>
      prevDevices.map(d =>
        d.id === device.id ? { ...d, name: newName } : d
      )
    );
  };

  const handleToggleEnable = async (device: Device) => {
    if (!api) return;

    try {
      const response = device.is_enabled
        ? await api.devices.disable(device.id)
        : await api.devices.enable(device.id);

      if (response.success) {
        setDevices(prevDevices =>
          prevDevices.map(d =>
            d.id === device.id ? { ...d, is_enabled: !d.is_enabled } : d
          )
        );
        Alert.alert('Success', `Device ${device.is_enabled ? 'disabled' : 'enabled'} successfully`);
      } else {
        Alert.alert('Error', response.error || 'Failed to update device');
      }
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Unknown error occurred');
    }
  };

  const handleDeleteDevice = async (device: Device) => {
    Alert.alert(
      'Delete Device',
      `Are you sure you want to delete "${device.name}"? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            if (!api) return;
            try {
              const response = await api.devices.delete(device.id);
              if (response.success) {
                setDevices(prevDevices => prevDevices.filter(d => d.id !== device.id));
                Alert.alert('Success', 'Device deleted successfully');
              } else {
                Alert.alert('Error', response.error || 'Failed to delete device');
              }
            } catch (error) {
              Alert.alert('Error', error instanceof Error ? error.message : 'Unknown error occurred');
            }
          }
        }
      ]
    );
  };

  const formatLastSeen = (lastSeen?: string): string => {
    if (!lastSeen) return 'Never';
    
    const date = new Date(lastSeen);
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

  const uniqueStatuses = useMemo(() => {
    const statuses = [...new Set(devices.map(device => device.status))];
    return statuses.sort();
  }, [devices]);

  const uniquePlugins = useMemo(() => {
    const plugins = [...new Set(devices.map(device => device.plugin_id))].filter(Boolean);
    return plugins.sort();
  }, [devices]);

  // Auto-select first plugin if none selected
  useEffect(() => {
    if (!selectedPlugin && uniquePlugins.length > 0) {
      setSelectedPlugin(uniquePlugins[0]);
    }
  }, [uniquePlugins, selectedPlugin]);

  const filteredDevices = useMemo(() => {
    if (!selectedPlugin) return [];
    
    return devices.filter(device => {
      const matchesSearch = searchTerm === '' || 
        device.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        device.type.toLowerCase().includes(searchTerm.toLowerCase()) ||
        device.brand?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        device.model?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        device.location?.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesStatus = statusFilter === 'all' || device.status === statusFilter;
      const matchesPlugin = device.plugin_id === selectedPlugin;
      
      return matchesSearch && matchesStatus && matchesPlugin;
    });
  }, [devices, searchTerm, statusFilter, selectedPlugin]);

  const onlineDevices = devices.filter(d => d.status.toLowerCase() === 'online');
  const offlineDevices = devices.filter(d => d.status.toLowerCase() === 'offline');
  const enabledDevices = devices.filter(d => d.is_enabled);

  if (loading) {
    return (
      <ThemedView style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <ThemedText style={styles.loadingText}>Loading devices...</ThemedText>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      {/* Header - Fixed */}
      <View style={styles.fixedHeader}>
        <View style={styles.pageHeader}>
          <ThemedText type="title" style={styles.pageTitle}>Devices</ThemedText>
          <ThemedText style={styles.pageSubtitle}>
            {devices.length} devices across {uniquePlugins.length} addons
          </ThemedText>
        </View>

        {/* Addon Tabs - Fixed */}
        {uniquePlugins.length > 0 && (
          <View style={[styles.tabsContainer, { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5' }]}>
            <ScrollView 
              horizontal 
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.tabsScrollContent}
            >
              {uniquePlugins.map((plugin) => {
                const pluginDevices = devices.filter(d => d.plugin_id === plugin);
                const onlineCount = pluginDevices.filter(d => d.status.toLowerCase() === 'online').length;
                
                return (
                  <TouchableOpacity
                    key={plugin}
                    style={[
                      styles.tab,
                      selectedPlugin === plugin && styles.tabActive,
                      {
                        backgroundColor: selectedPlugin === plugin 
                          ? '#007AFF' 
                          : (colorScheme === 'dark' ? '#2c2c2e' : '#fff'),
                        borderColor: selectedPlugin === plugin 
                          ? '#007AFF' 
                          : (colorScheme === 'dark' ? '#3a3a3c' : '#e5e5e5'),
                      }
                    ]}
                    onPress={() => {
                      setSelectedPlugin(plugin);
                      setSearchTerm('');
                      setStatusFilter('all');
                    }}
                  >
                    <View style={styles.tabContent}>
                      <ThemedText 
                        style={[
                          styles.tabTitle,
                          { color: selectedPlugin === plugin ? '#fff' : undefined }
                        ]}
                      >
                        {plugin}
                      </ThemedText>
                      <View style={styles.tabStats}>
                        <ThemedText 
                          style={[
                            styles.tabCount,
                            { color: selectedPlugin === plugin ? '#fff' : undefined }
                          ]}
                        >
                          {pluginDevices.length} devices
                        </ThemedText>
                        <View style={styles.tabDivider} />
                        <ThemedText 
                          style={[
                            styles.tabOnline,
                            { color: selectedPlugin === plugin ? '#34C759' : '#34C759' }
                          ]}
                        >
                          {onlineCount} online
                        </ThemedText>
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        )}
      </View>

      {/* Scrollable Content */}
      <ScrollView
        style={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View style={styles.content}>

        {/* Filters */}
        {selectedPlugin && (
          <View style={[styles.filtersCard, { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5' }]}>
            <ThemedText type="subtitle" style={styles.filtersTitle}>
              Filters for {selectedPlugin}
            </ThemedText>
          
          {/* Search */}
          <View style={styles.searchContainer}>
            <Ionicons name="search" size={20} color="#999" style={styles.searchIcon} />
            <TextInput
              style={[
                styles.searchInput,
                {
                  backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#fff',
                  color: colorScheme === 'dark' ? '#fff' : '#000'
                }
              ]}
              placeholder="Search devices..."
              placeholderTextColor="#999"
              value={searchTerm}
              onChangeText={setSearchTerm}
            />
          </View>

          {/* Status Filter */}
          <View style={styles.filterSection}>
            <View style={styles.statusFilters}>
              <TouchableOpacity
                style={[
                  styles.statusFilterButton,
                  {
                    backgroundColor: statusFilter === 'all' ? '#007AFF' : (colorScheme === 'dark' ? '#2c2c2e' : '#fff')
                  }
                ]}
                onPress={() => setStatusFilter('all')}
              >
                <ThemedText style={[styles.statusFilterText, { color: statusFilter === 'all' ? '#fff' : undefined }]}>
                  All
                </ThemedText>
              </TouchableOpacity>
              {uniqueStatuses.map(status => (
                <TouchableOpacity
                  key={status}
                  style={[
                    styles.statusFilterButton,
                    {
                      backgroundColor: statusFilter === status ? '#007AFF' : (colorScheme === 'dark' ? '#2c2c2e' : '#fff')
                    }
                  ]}
                  onPress={() => setStatusFilter(status)}
                >
                  <ThemedText style={[styles.statusFilterText, { color: statusFilter === status ? '#fff' : undefined }]}>
                    {status}
                  </ThemedText>
                </TouchableOpacity>
              ))}
            </View>
          </View>
          </View>
        )}

        {/* Devices List */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <ThemedText type="subtitle" style={styles.sectionTitle}>
              Devices ({filteredDevices.length})
            </ThemedText>
          </View>
          
          {filteredDevices.length > 0 ? (
            filteredDevices.map((device) => (
              <TouchableOpacity
                key={device.id}
                style={[styles.deviceCard, { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5' }]}
                onPress={() => handleViewActions(device)}
                activeOpacity={0.7}
              >
                <View style={styles.deviceRow}>
                  {/* Status Indicator */}
                  <View style={[
                    styles.statusIndicator,
                    { backgroundColor: device.status.toLowerCase() === 'online' ? '#34C759' : '#FF453A' }
                  ]} />
                  
                  {/* Main Content */}
                  <View style={styles.deviceContent}>
                    {/* First Row: Name and Type */}
                    <View style={styles.deviceFirstRow}>
                      <ThemedText type="defaultSemiBold" numberOfLines={1} style={styles.compactDeviceName}>
                        {device.name}
                      </ThemedText>
                      <View style={[styles.compactTypeBadge, { backgroundColor: '#007AFF20' }]}>
                        <ThemedText style={[styles.compactTypeBadgeText, { color: '#007AFF' }]}>
                          {device.type}
                        </ThemedText>
                      </View>
                    </View>
                    
                    {/* Second Row: Location/Brand and Plugin */}
                    <View style={styles.deviceSecondRow}>
                      <View style={styles.deviceMetaCompact}>
                        {device.location && (
                          <View style={styles.metaItem}>
                            <Ionicons name="location-outline" size={12} color="#999" />
                            <ThemedText numberOfLines={1} style={styles.metaItemText}>{device.location}</ThemedText>
                          </View>
                        )}
                        {device.brand && (
                          <View style={styles.metaItem}>
                            <Ionicons name="business-outline" size={12} color="#999" />
                            <ThemedText numberOfLines={1} style={styles.metaItemText}>{device.brand}</ThemedText>
                          </View>
                        )}
                      </View>
                      <View style={styles.deviceStatusCompact}>
                        <ThemedText style={styles.lastSeenCompact}>{formatLastSeen(device.last_seen)}</ThemedText>
                      </View>
                    </View>
                  </View>

                  {/* Quick Actions */}
                  <View style={styles.quickActions}>
                    <TouchableOpacity
                      style={styles.iconButton}
                      onPress={(e) => {
                        e.stopPropagation();
                        handleRenameDevice(device);
                      }}
                    >
                      <Ionicons name="pencil-outline" size={18} color="#007AFF" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.iconButton}
                      onPress={(e) => {
                        e.stopPropagation();
                        handleToggleEnable(device);
                      }}
                    >
                      <Ionicons 
                        name={device.is_enabled ? 'power' : 'power-outline'} 
                        size={18} 
                        color={device.is_enabled ? '#FF9500' : '#34C759'} 
                      />
                    </TouchableOpacity>
                  </View>
                </View>
              </TouchableOpacity>
            ))
          ) : (
            <View style={[styles.emptyState, { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5' }]}>
              <Ionicons name="hardware-chip-outline" size={64} color="#999" />
              <ThemedText style={styles.emptyText}>No devices found</ThemedText>
              <ThemedText style={styles.emptySubtext}>
                {searchTerm || statusFilter !== 'all'
                  ? 'Try adjusting your filters or search terms'
                  : `No devices found for ${selectedPlugin}`}
              </ThemedText>
            </View>
          )}
        </View>
        </View>
      </ScrollView>

      {/* Device Actions Modal */}
      <DeviceActionsModal
        visible={actionsModalVisible}
        device={selectedDevice}
        onClose={() => {
          setActionsModalVisible(false);
          setSelectedDevice(null);
        }}
      />

      {/* Device Rename Modal */}
      <DeviceRenameModal
        visible={renameModalVisible}
        device={deviceToRename}
        onClose={() => {
          setRenameModalVisible(false);
          setDeviceToRename(null);
        }}
        onSuccess={handleRenameSuccess}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  fixedHeader: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  scrollContent: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingTop: 0,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
  },
  pageHeader: {
    marginBottom: 20,
  },
  pageTitle: {
    fontSize: 32,
    fontWeight: 'bold',
  },
  pageSubtitle: {
    fontSize: 14,
    opacity: 0.7,
    marginTop: 4,
  },
  tabsContainer: {
    borderRadius: 12,
    padding: 12,
    marginTop: 12,
  },
  tabsScrollContent: {
    gap: 12,
    paddingRight: 12,
  },
  tab: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderRadius: 12,
    borderWidth: 2,
    minWidth: 180,
  },
  tabActive: {
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  tabContent: {
    gap: 8,
  },
  tabTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  tabStats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tabCount: {
    fontSize: 12,
    fontWeight: '600',
    opacity: 0.8,
  },
  tabDivider: {
    width: 1,
    height: 12,
    backgroundColor: '#999',
    opacity: 0.3,
  },
  tabOnline: {
    fontSize: 12,
    fontWeight: '700',
  },
  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    minWidth: '45%',
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 12,
  },
  statDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  statLabel: {
    fontSize: 12,
    opacity: 0.7,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  filtersCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  filtersTitle: {
    fontSize: 18,
    marginBottom: 12,
  },
  searchContainer: {
    position: 'relative',
    marginBottom: 12,
  },
  searchIcon: {
    position: 'absolute',
    left: 12,
    top: 12,
    zIndex: 1,
  },
  searchInput: {
    paddingLeft: 40,
    paddingRight: 12,
    paddingVertical: 12,
    borderRadius: 8,
    fontSize: 16,
  },
  statusFilters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  statusFilterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  statusFilterText: {
    fontSize: 14,
    fontWeight: '600',
  },
  filterSection: {
    marginBottom: 16,
  },
  filterLabel: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
    opacity: 0.8,
  },
  filterScroll: {
    flexGrow: 0,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
  },
  filterChipText: {
    fontSize: 14,
    fontWeight: '600',
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 20,
  },
  deviceCard: {
    borderRadius: 10,
    marginBottom: 8,
    overflow: 'hidden',
  },
  deviceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingRight: 12,
  },
  statusIndicator: {
    width: 4,
    alignSelf: 'stretch',
    marginRight: 12,
  },
  deviceContent: {
    flex: 1,
    minWidth: 0,
  },
  deviceFirstRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    gap: 8,
  },
  compactDeviceName: {
    fontSize: 15,
    flex: 1,
    minWidth: 0,
  },
  compactTypeBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  compactTypeBadgeText: {
    fontSize: 10,
    fontWeight: '600',
  },
  deviceSecondRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  deviceMetaCompact: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    minWidth: 0,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    maxWidth: '45%',
  },
  metaItemText: {
    fontSize: 11,
    opacity: 0.7,
  },
  deviceStatusCompact: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  lastSeenCompact: {
    fontSize: 10,
    opacity: 0.5,
  },
  quickActions: {
    flexDirection: 'row',
    gap: 8,
    marginLeft: 8,
  },
  iconButton: {
    width: 32,
    height: 32,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
    borderRadius: 12,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    opacity: 0.6,
    marginTop: 8,
    textAlign: 'center',
    paddingHorizontal: 32,
  },
});
