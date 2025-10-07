import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { WebSocketStatus } from '@/components/WebSocketStatus';
import { useAuth } from '@/contexts/AuthContext';
import { useWebSocket } from '@/contexts/WebSocketContext';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { BroadcastService } from '@/services/broadcastService';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Switch, TouchableOpacity, View } from 'react-native';

export default function SettingsScreen() {
  const { logout, apiUrl, apiKey } = useAuth();
  const colorScheme = useColorScheme();
  const { events, clearEvents, isConnected, connectionStatus, publish } = useWebSocket();
  const [showEvents, setShowEvents] = useState(false);

  const handleTestNotification = () => {
    if (!isConnected) {
      Alert.alert('WebSocket Not Connected', 'Please wait for the WebSocket connection to establish.');
      return;
    }

    Alert.alert(
      'Test Notification',
      'Choose notification type:',
      [
        {
          text: 'Info',
          onPress: () => BroadcastService.sendNotification(
            publish,
            'Information',
            'This is an informational notification',
            'Octohome Mobile'
          ),
        },
        {
          text: 'Warning',
          onPress: () => BroadcastService.sendAlert(
            publish,
            'Warning',
            'This is a warning message',
            'warning'
          ),
        },
        {
          text: 'Error',
          onPress: () => BroadcastService.sendAlert(
            publish,
            'Error Occurred',
            'This is an error notification',
            'error'
          ),
        },
        {
          text: 'Dashboard Share',
          onPress: () => BroadcastService.shareDashboard(
            publish,
            {
              name: 'Test Dashboard',
              description: 'A shared dashboard from mobile',
              icon: 'grid',
              layout: { columns: 4, rows: 3 },
              widgets: [
                { id: 1, type: 'device', config: { device_id: 1 } },
                { id: 2, type: 'sensor', config: { sensor_id: 1 } },
              ],
            },
            'Mobile User',
            'Check out this dashboard!'
          ),
        },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: () => logout(),
        },
      ]
    );
  };

  return (
    <ScrollView style={styles.container}>
      <ThemedView style={styles.content}>
        <View style={styles.header}>
          <ThemedText type="title">Settings</ThemedText>
          <ThemedText style={styles.subtitle}>App configuration</ThemedText>
        </View>

        {/* Connection Info */}
        <View style={styles.section}>
          <ThemedText type="subtitle" style={styles.sectionTitle}>Connection</ThemedText>
          
          <View style={[styles.settingCard, { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5' }]}>
            <View style={[styles.settingIcon, { backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#fff' }]}>
              <Ionicons name="server-outline" size={24} color="#007AFF" />
            </View>
            <View style={styles.settingInfo}>
              <ThemedText type="defaultSemiBold">Server URL</ThemedText>
              <ThemedText style={styles.settingValue}>{apiUrl}</ThemedText>
            </View>
          </View>

          <View style={[styles.settingCard, { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5' }]}>
            <View style={[styles.settingIcon, { backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#fff' }]}>
              <Ionicons name="key-outline" size={24} color="#34C759" />
            </View>
            <View style={styles.settingInfo}>
              <ThemedText type="defaultSemiBold">API Key</ThemedText>
              <ThemedText style={styles.settingValue}>
                {apiKey ? '••••••••••••' : 'Not set'}
              </ThemedText>
            </View>
          </View>
        </View>

        {/* App Info */}
        <View style={styles.section}>
          <ThemedText type="subtitle" style={styles.sectionTitle}>Application</ThemedText>
          
          <View style={[styles.settingCard, { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5' }]}>
            <View style={[styles.settingIcon, { backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#fff' }]}>
              <Ionicons name="information-circle-outline" size={24} color="#AF52DE" />
            </View>
            <View style={styles.settingInfo}>
              <ThemedText type="defaultSemiBold">Version</ThemedText>
              <ThemedText style={styles.settingValue}>1.0.0</ThemedText>
            </View>
          </View>

          <View style={[styles.settingCard, { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5' }]}>
            <View style={[styles.settingIcon, { backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#fff' }]}>
              <Ionicons name="code-outline" size={24} color="#FF9500" />
            </View>
            <View style={styles.settingInfo}>
              <ThemedText type="defaultSemiBold">Build</ThemedText>
              <ThemedText style={styles.settingValue}>Development</ThemedText>
            </View>
          </View>
        </View>

        {/* WebSocket Section */}
        <View style={styles.section}>
          <ThemedText type="subtitle" style={styles.sectionTitle}>WebSocket</ThemedText>
          
          <View style={[styles.settingCard, { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5' }]}>
            <View style={styles.settingInfo}>
              <View style={styles.wsRow}>
                <ThemedText type="defaultSemiBold">Status</ThemedText>
                <WebSocketStatus />
              </View>
              <View style={styles.wsRow}>
                <ThemedText style={styles.settingValue}>Events Received</ThemedText>
                <ThemedText style={styles.settingValue}>{events.length}</ThemedText>
              </View>
              <View style={styles.wsRow}>
                <ThemedText style={styles.settingValue}>Show Events</ThemedText>
                <Switch
                  value={showEvents}
                  onValueChange={setShowEvents}
                  trackColor={{ false: '#767577', true: '#81b0ff' }}
                  thumbColor={showEvents ? '#007AFF' : '#f4f3f4'}
                />
              </View>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.testButton, { backgroundColor: '#007AFF' }]}
            onPress={handleTestNotification}
            disabled={!isConnected}
          >
            <Ionicons name="notifications-outline" size={20} color="#fff" />
            <ThemedText style={styles.testButtonText}>Test Notification</ThemedText>
          </TouchableOpacity>

          {showEvents && events.length > 0 && (
            <View style={[styles.eventsContainer, { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5' }]}>
              <View style={styles.eventsHeader}>
                <ThemedText type="defaultSemiBold" style={styles.eventsTitle}>
                  Recent Events ({events.length})
                </ThemedText>
                <TouchableOpacity onPress={clearEvents}>
                  <ThemedText style={styles.clearButton}>Clear</ThemedText>
                </TouchableOpacity>
              </View>
              <ScrollView style={styles.eventsList} nestedScrollEnabled>
                {events.map((event, index) => (
                  <View
                    key={event.event_id || index}
                    style={[styles.eventItem, { backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#fff' }]}
                  >
                    <View style={styles.eventHeader}>
                      <ThemedText style={styles.eventType}>{event.type}</ThemedText>
                      <ThemedText style={styles.eventTime}>
                        {new Date(event.timestamp).toLocaleTimeString()}
                      </ThemedText>
                    </View>
                    <ThemedText style={styles.eventTopic} numberOfLines={1}>
                      {event.topic}
                    </ThemedText>
                    {event.plugin_id && (
                      <ThemedText style={styles.eventPlugin} numberOfLines={1}>
                        {event.plugin_id}
                      </ThemedText>
                    )}
                  </View>
                ))}
              </ScrollView>
            </View>
          )}
        </View>

        {/* Actions */}
        <View style={styles.section}>
          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={24} color="#fff" />
            <ThemedText style={styles.logoutButtonText}>Logout</ThemedText>
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <ThemedText style={styles.footerText}>Octohome Mobile</ThemedText>
          <ThemedText style={styles.footerSubtext}>
            Smart home automation
          </ThemedText>
        </View>
      </ThemedView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  header: {
    marginBottom: 24,
  },
  subtitle: {
    fontSize: 14,
    opacity: 0.7,
    marginTop: 4,
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 12,
  },
  settingCard: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    gap: 16,
    marginBottom: 12,
  },
  settingIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingInfo: {
    flex: 1,
  },
  settingValue: {
    fontSize: 14,
    opacity: 0.6,
    marginTop: 4,
  },
  logoutButton: {
    backgroundColor: '#ff3b30',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  logoutButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  footer: {
    marginTop: 32,
    alignItems: 'center',
    paddingBottom: 32,
  },
  footerText: {
    fontSize: 16,
    fontWeight: '600',
    opacity: 0.5,
  },
  footerSubtext: {
    fontSize: 14,
    opacity: 0.4,
    marginTop: 4,
  },
  wsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 8,
  },
  eventsContainer: {
    borderRadius: 12,
    padding: 12,
    marginTop: 12,
    maxHeight: 400,
  },
  eventsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  eventsTitle: {
    fontSize: 16,
  },
  clearButton: {
    color: '#007AFF',
    fontSize: 14,
    fontWeight: '600',
  },
  eventsList: {
    maxHeight: 350,
  },
  eventItem: {
    padding: 10,
    borderRadius: 8,
    marginBottom: 8,
  },
  eventHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  eventType: {
    fontSize: 13,
    fontWeight: '600',
    color: '#007AFF',
  },
  eventTime: {
    fontSize: 11,
    opacity: 0.6,
  },
  eventTopic: {
    fontSize: 12,
    opacity: 0.8,
    marginBottom: 2,
  },
  eventPlugin: {
    fontSize: 11,
    opacity: 0.6,
  },
  testButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginTop: 12,
  },
  testButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#fff',
  },
});

