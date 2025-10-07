import { ThemedText } from '@/components/themed-text';
import { useWebSocket } from '@/contexts/WebSocketContext';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

export function WebSocketStatus() {
  const { isConnected, connectionStatus, reconnectAttempts } = useWebSocket();
  const colorScheme = useColorScheme();

  const getStatusColor = () => {
    switch (connectionStatus) {
      case 'connected':
        return '#34C759';
      case 'connecting':
        return '#FF9500';
      case 'error':
        return '#FF453A';
      default:
        return '#999';
    }
  };

  const getStatusText = () => {
    switch (connectionStatus) {
      case 'connected':
        return 'Connected';
      case 'connecting':
        return reconnectAttempts > 0 ? `Reconnecting (${reconnectAttempts})...` : 'Connecting...';
      case 'error':
        return 'Error';
      default:
        return 'Disconnected';
    }
  };

  const getStatusIcon = () => {
    switch (connectionStatus) {
      case 'connected':
        return 'cloud-done';
      case 'connecting':
        return 'cloud-outline';
      case 'error':
        return 'cloud-offline';
      default:
        return 'cloud-offline-outline';
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5' }]}>
      <View style={[styles.statusDot, { backgroundColor: getStatusColor() }]} />
      <Ionicons name={getStatusIcon() as any} size={16} color={getStatusColor()} />
      <ThemedText style={[styles.statusText, { color: getStatusColor() }]}>
        {getStatusText()}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 6,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
});

