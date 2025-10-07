import type { Device, SceneTriggerHistory, SystemStats } from '@/api/types';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { WebSocketStatus } from '@/components/WebSocketStatus';
import { useAuth } from '@/contexts/AuthContext';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

export default function HomeScreen() {
  const { api, apiUrl } = useAuth();
  const colorScheme = useColorScheme();
  const [systemInfo, setSystemInfo] = useState<any>(null);
  const [systemStats, setSystemStats] = useState<SystemStats | null>(null);
  const [stats, setStats] = useState({
    devices: 0,
    sensors: 0,
    scenes: 0,
    plugins: 0,
  });
  const [recentDevices, setRecentDevices] = useState<Device[]>([]);
  const [recentTriggers, setRecentTriggers] = useState<SceneTriggerHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async () => {
    if (!api) return;

    try {
      // Fetch all data in parallel
      const [
        infoResponse,
        statsResponse,
        devicesResponse,
        sensorsResponse,
        scenesResponse,
        pluginsResponse,
        triggersResponse,
      ] = await Promise.all([
        api.system.getInfo().catch(() => ({ success: false })),
        api.system.getStats().catch(() => ({ success: false })),
        api.devices.getDevices(1, 5).catch(() => ({ success: false })),
        api.sensors.getSensorCount().catch(() => 0),
        api.scenes.getSceneCount().catch(() => 0),
        api.plugins.getPluginCount().catch(() => 0),
        api.scenes.getTriggerHistory(undefined, 10, 0).catch(() => null),
      ]);

      // Update system info
      if (infoResponse.success) {
        setSystemInfo(infoResponse.data);
      }

      // Update system stats
      if (statsResponse.success && statsResponse.data) {
        setSystemStats(statsResponse.data);
      }

      // Update stats
      setStats({
        devices: devicesResponse.success ? (devicesResponse.data?.pagination?.total || 0) : 0,
        sensors: typeof sensorsResponse === 'number' ? sensorsResponse : 0,
        scenes: typeof scenesResponse === 'number' ? scenesResponse : 0,
        plugins: typeof pluginsResponse === 'number' ? pluginsResponse : 0,
      });

      // Update recent devices
      if (devicesResponse.success && devicesResponse.data?.devices) {
        setRecentDevices(devicesResponse.data.devices.slice(0, 3));
      }

      // Update recent triggers
      if (triggersResponse && triggersResponse.history) {
        console.log('Recent triggers loaded:', triggersResponse.history.length);
        setRecentTriggers(triggersResponse.history);
      } else {
        console.log('No recent triggers data:', triggersResponse);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [api]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  if (loading) {
    return (
      <ThemedView style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <ThemedText style={styles.loadingText}>Loading...</ThemedText>
      </ThemedView>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <ThemedView style={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <ThemedText style={styles.greeting}>Welcome to</ThemedText>
            <ThemedText type="title" style={styles.title}>Octohome</ThemedText>
          </View>
          <WebSocketStatus />
        </View>

        {/* Quick Stats Grid - More Compact */}
        <View style={styles.statsGrid}>
          <View style={[styles.statItem, { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5' }]}>
            <View style={[styles.statIconContainer, { backgroundColor: '#007AFF20' }]}>
              <Ionicons name="hardware-chip" size={20} color="#007AFF" />
            </View>
            <ThemedText style={styles.statValue}>{stats.devices}</ThemedText>
            <ThemedText style={styles.statLabel}>Devices</ThemedText>
          </View>

          <View style={[styles.statItem, { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5' }]}>
            <View style={[styles.statIconContainer, { backgroundColor: '#34C75920' }]}>
              <Ionicons name="analytics" size={20} color="#34C759" />
            </View>
            <ThemedText style={styles.statValue}>{stats.sensors}</ThemedText>
            <ThemedText style={styles.statLabel}>Sensors</ThemedText>
          </View>

          <View style={[styles.statItem, { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5' }]}>
            <View style={[styles.statIconContainer, { backgroundColor: '#FF950020' }]}>
              <Ionicons name="play-circle" size={20} color="#FF9500" />
            </View>
            <ThemedText style={styles.statValue}>{stats.scenes}</ThemedText>
            <ThemedText style={styles.statLabel}>Scenes</ThemedText>
          </View>

          <View style={[styles.statItem, { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5' }]}>
            <View style={[styles.statIconContainer, { backgroundColor: '#AF52DE20' }]}>
              <Ionicons name="extension-puzzle" size={20} color="#AF52DE" />
            </View>
            <ThemedText style={styles.statValue}>{stats.plugins}</ThemedText>
            <ThemedText style={styles.statLabel}>Plugins</ThemedText>
          </View>
        </View>

        {/* Recent Devices - Compact */}
        {recentDevices.length > 0 && (
          <View style={styles.section}>
            <ThemedText type="subtitle" style={styles.sectionTitle}>Recent Devices</ThemedText>
            {recentDevices.map((device) => (
              <View 
                key={device.id} 
                style={[styles.deviceCompactCard, { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5' }]}
              >
                <View style={[styles.deviceCompactIcon, { backgroundColor: '#007AFF20' }]}>
                  <Ionicons name="hardware-chip" size={28} color="#007AFF" />
                </View>
                <View style={styles.deviceCompactInfo}>
                  <ThemedText numberOfLines={1} style={styles.deviceCompactName}>{device.name}</ThemedText>
                  <ThemedText numberOfLines={1} style={styles.deviceCompactType}>{device.type}</ThemedText>
                </View>
                <View style={[
                  styles.deviceStatusBadge,
                  { backgroundColor: device.status === 'online' ? '#34C75920' : '#FF453A20' }
                ]}>
                  <View style={[
                    styles.deviceStatusDot,
                    { backgroundColor: device.status === 'online' ? '#34C759' : '#FF453A' }
                  ]} />
                </View>
              </View>
            ))}
          </View>
        )}

        {/* System Status - Compact */}
        {(systemInfo || systemStats) && (
          <View style={styles.section}>
            <ThemedText type="subtitle" style={styles.sectionTitle}>System Status</ThemedText>
            <View style={[styles.statusCard, { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5' }]}>
              <View style={styles.statusRow}>
                <View style={styles.statusItem}>
                  <Ionicons name="checkmark-circle" size={24} color="#34C759" />
                  <View style={styles.statusItemInfo}>
                    <ThemedText style={styles.statusLabel}>Status</ThemedText>
                    <ThemedText style={styles.statusValue}>Online</ThemedText>
                  </View>
                </View>
                {systemStats && (
                  <View style={styles.statusItem}>
                    <Ionicons name="server" size={24} color="#007AFF" />
                    <View style={styles.statusItemInfo}>
                      <ThemedText style={styles.statusLabel}>Plugins</ThemedText>
                      <ThemedText style={styles.statusValue}>
                        {systemStats.plugins?.started || 0}/{systemStats.plugins?.total || 0}
                      </ThemedText>
                    </View>
                  </View>
                )}
              </View>
            </View>
          </View>
        )}

        {/* Recent Scene Triggers - Compact */}
        <View style={styles.section}>
          <ThemedText type="subtitle" style={styles.sectionTitle}>Recent Activity</ThemedText>
          {recentTriggers.length > 0 ? (
            recentTriggers.slice(0, 5).map((trigger) => (
              <View
                key={trigger.id}
                style={[styles.activityCard, { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5' }]}
              >
                <View style={[
                  styles.activityIcon,
                  { backgroundColor: trigger.success ? '#34C75920' : '#FF453A20' }
                ]}>
                  <Ionicons
                    name={trigger.success ? "checkmark-circle" : "alert-circle"}
                    size={20}
                    color={trigger.success ? "#34C759" : "#FF453A"}
                  />
                </View>
                <View style={styles.activityInfo}>
                  <ThemedText numberOfLines={1} style={styles.activityTitle}>
                    {trigger.scene_name}
                  </ThemedText>
                  <ThemedText numberOfLines={1} style={styles.activitySubtitle}>
                    {trigger.trigger_type.replace('_', ' ')} • {new Date(trigger.fired_at).toLocaleString('en-US', {
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </ThemedText>
                </View>
              </View>
            ))
          ) : (
            <View style={[styles.emptyCard, { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5' }]}>
              <Ionicons name="play-circle-outline" size={32} color="#999" />
              <ThemedText style={styles.emptyText}>No recent activity</ThemedText>
            </View>
          )}
        </View>
      </ThemedView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    opacity: 0.7,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
  },
  greeting: {
    fontSize: 14,
    opacity: 0.6,
    marginBottom: 2,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  statItem: {
    flex: 1,
    padding: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  statIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 10,
    opacity: 0.6,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 12,
  },
  infoCard: {
    borderRadius: 12,
    padding: 16,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 12,
  },
  infoText: {
    fontSize: 16,
  },
  emptyText: {
    fontSize: 14,
    opacity: 0.5,
    textAlign: 'center',
  },
  deviceCard: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    marginBottom: 8,
    gap: 12,
  },
  deviceIconSmall: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deviceInfo: {
    flex: 1,
  },
  deviceMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  deviceMetaText: {
    fontSize: 12,
    opacity: 0.6,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  triggerCard: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 12,
    alignItems: 'flex-start',
    marginBottom: 8,
    gap: 10,
  },
  triggerIconSmall: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  triggerInfo: {
    flex: 1,
    minWidth: 0,
  },
  triggerTitle: {
    marginBottom: 2,
  },
  triggerMetaText: {
    fontSize: 11,
    opacity: 0.6,
    marginTop: 2,
    textTransform: 'capitalize',
  },
  triggerReason: {
    fontSize: 11,
    opacity: 0.5,
    marginTop: 2,
    fontStyle: 'italic',
  },
  triggerTime: {
    fontSize: 10,
    opacity: 0.5,
    marginTop: 4,
  },
  emptyStateSmall: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  emptySubtext: {
    fontSize: 13,
    opacity: 0.6,
    marginTop: 8,
    textAlign: 'center',
  },
  deviceCompactCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    padding: 14,
    gap: 12,
    marginBottom: 10,
  },
  deviceCompactIcon: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deviceCompactInfo: {
    flex: 1,
    minWidth: 0,
  },
  deviceCompactName: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 2,
  },
  deviceCompactType: {
    fontSize: 12,
    opacity: 0.6,
  },
  deviceStatusBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deviceStatusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  statusCard: {
    borderRadius: 16,
    padding: 16,
  },
  statusRow: {
    flexDirection: 'row',
    gap: 12,
  },
  statusItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  statusItemInfo: {
    flex: 1,
  },
  statusLabel: {
    fontSize: 11,
    opacity: 0.6,
  },
  statusValue: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 2,
  },
  emptyCard: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
    borderRadius: 16,
  },
  activityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
  },
  activityIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activityInfo: {
    flex: 1,
    minWidth: 0,
  },
  activityTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  activitySubtitle: {
    fontSize: 11,
    opacity: 0.6,
  },
});
