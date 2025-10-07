import { ThemedText } from '@/components/themed-text';
import { useAuth } from '@/contexts/AuthContext';
import type { WidgetConfig } from '@/types/dashboard';
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

interface SystemInfoWidgetProps {
  config: WidgetConfig;
  title: string;
}

export function SystemInfoWidget({ config, title }: SystemInfoWidgetProps) {
  const { api } = useAuth();
  const [systemInfo, setSystemInfo] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSystemInfo();
    const interval = setInterval(loadSystemInfo, 60000); // Refresh every minute
    return () => clearInterval(interval);
  }, []);

  const loadSystemInfo = async () => {
    if (!api) {
      setLoading(false);
      return;
    }

    try {
      const response = await api.system.getInfo();
      if (response.success && response.data) {
        setSystemInfo(response.data);
      }
    } catch (err) {
      console.error('Error loading system info:', err);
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

  if (!systemInfo) {
    return (
      <View style={styles.container}>
        <Ionicons name="warning-outline" size={24} color="#FF453A" />
        <ThemedText style={styles.errorText}>
          Failed to load system info
        </ThemedText>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.infoRow}>
        <Ionicons name="desktop-outline" size={16} color="#007AFF" />
        <ThemedText style={styles.label}>System:</ThemedText>
        <ThemedText style={styles.value} numberOfLines={1}>
          {systemInfo.system_version || 'N/A'}
        </ThemedText>
      </View>
      <View style={styles.infoRow}>
        <Ionicons name="server-outline" size={16} color="#34C759" />
        <ThemedText style={styles.label}>Uptime:</ThemedText>
        <ThemedText style={styles.value} numberOfLines={1}>
          {formatUptime(systemInfo.uptime)}
        </ThemedText>
      </View>
      <View style={styles.infoRow}>
        <Ionicons name="hardware-chip-outline" size={16} color="#FF9500" />
        <ThemedText style={styles.label}>CPU:</ThemedText>
        <ThemedText style={styles.value} numberOfLines={1}>
          {systemInfo.cpu_usage ? `${systemInfo.cpu_usage.toFixed(1)}%` : 'N/A'}
        </ThemedText>
      </View>
      <View style={styles.infoRow}>
        <Ionicons name="save-outline" size={16} color="#FF453A" />
        <ThemedText style={styles.label}>Memory:</ThemedText>
        <ThemedText style={styles.value} numberOfLines={1}>
          {systemInfo.memory_usage ? `${systemInfo.memory_usage.toFixed(1)}%` : 'N/A'}
        </ThemedText>
      </View>
    </View>
  );
}

function formatUptime(seconds?: number): string {
  if (!seconds) return 'N/A';
  
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  
  if (days > 0) {
    return `${days}d ${hours}h`;
  } else if (hours > 0) {
    return `${hours}h ${minutes}m`;
  } else {
    return `${minutes}m`;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 8,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
    gap: 5,
  },
  label: {
    fontSize: 10,
    fontWeight: '600',
    opacity: 0.7,
    minWidth: 55,
  },
  value: {
    fontSize: 10,
    flex: 1,
  },
  errorText: {
    fontSize: 11,
    color: '#FF453A',
    marginTop: 4,
    textAlign: 'center',
  },
});

