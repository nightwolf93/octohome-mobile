import type { PluginLog } from '@/api/types';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/contexts/AuthContext';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';

interface PluginLogsModalProps {
  visible: boolean;
  pluginId: string | null;
  pluginName?: string;
  onClose: () => void;
}

export function PluginLogsModal({ visible, pluginId, pluginName, onClose }: PluginLogsModalProps) {
  const { api } = useAuth();
  const colorScheme = useColorScheme();
  const [logs, setLogs] = useState<PluginLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<'all' | 'error' | 'warn' | 'info' | 'debug'>('all');

  const fetchLogs = async () => {
    if (!api || !pluginId) return;

    try {
      setLoading(true);
      const response = filter === 'all'
        ? await api.pluginLogs.getRecentLogs(pluginId, 100)
        : await api.pluginLogs.getLogsByPlugin(pluginId, { level: filter as any, limit: 100 });

      if (response.success && response.data?.logs) {
        setLogs(response.data.logs);
      }
    } catch (error) {
      console.error('Error fetching logs:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (visible && pluginId) {
      fetchLogs();
    }
  }, [visible, pluginId, filter]);

  const getLevelColor = (level: string) => {
    switch (level) {
      case 'error': return '#FF453A';
      case 'warn': return '#FF9500';
      case 'info': return '#007AFF';
      case 'debug': return '#999';
      default: return '#666';
    }
  };

  const getLevelIcon = (level: string) => {
    switch (level) {
      case 'error': return 'alert-circle';
      case 'warn': return 'warning';
      case 'info': return 'information-circle';
      case 'debug': return 'bug';
      default: return 'document-text';
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <ThemedView style={styles.container}>
        {/* Header */}
        <View style={[styles.header, { borderBottomColor: colorScheme === 'dark' ? '#2c2c2e' : '#e5e5e5' }]}>
          <View style={styles.headerContent}>
            <ThemedText type="title" style={styles.headerTitle}>Plugin Logs</ThemedText>
            {pluginName && <ThemedText style={styles.headerSubtitle}>{pluginName}</ThemedText>}
          </View>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={28} color={colorScheme === 'dark' ? '#fff' : '#000'} />
          </TouchableOpacity>
        </View>

        {/* Filter Buttons */}
        <View style={[styles.filterContainer, { borderBottomColor: colorScheme === 'dark' ? '#2c2c2e' : '#e5e5e5' }]}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
            {(['all', 'error', 'warn', 'info', 'debug'] as const).map((level) => (
              <TouchableOpacity
                key={level}
                style={[
                  styles.filterButton,
                  {
                    backgroundColor: filter === level
                      ? (level === 'all' ? '#007AFF' : getLevelColor(level))
                      : (colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5')
                  }
                ]}
                onPress={() => setFilter(level)}
              >
                <ThemedText
                  style={[
                    styles.filterButtonText,
                    { color: filter === level ? '#fff' : (colorScheme === 'dark' ? '#fff' : '#000') }
                  ]}
                >
                  {level.charAt(0).toUpperCase() + level.slice(1)}
                </ThemedText>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <TouchableOpacity onPress={fetchLogs} style={styles.refreshButton}>
            <Ionicons name="refresh" size={20} color="#007AFF" />
          </TouchableOpacity>
        </View>

        {/* Logs Content */}
        {loading ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color="#007AFF" />
            <ThemedText style={styles.loadingText}>Loading logs...</ThemedText>
          </View>
        ) : (
          <ScrollView style={styles.logsContainer}>
            {logs.length > 0 ? (
              logs.map((log) => (
                <View
                  key={log.id}
                  style={[
                    styles.logEntry,
                    { 
                      backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5',
                      borderLeftColor: getLevelColor(log.level)
                    }
                  ]}
                >
                  <View style={styles.logHeader}>
                    <View style={styles.logLevel}>
                      <Ionicons
                        name={getLevelIcon(log.level) as any}
                        size={16}
                        color={getLevelColor(log.level)}
                      />
                      <ThemedText
                        style={[styles.logLevelText, { color: getLevelColor(log.level) }]}
                      >
                        {log.level.toUpperCase()}
                      </ThemedText>
                    </View>
                    <ThemedText style={styles.logTime}>
                      {new Date(log.timestamp).toLocaleString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit'
                      })}
                    </ThemedText>
                  </View>
                  <ThemedText style={styles.logMessage}>{log.message}</ThemedText>
                  {log.data && (
                    <View style={[styles.logData, { backgroundColor: colorScheme === 'dark' ? '#0c0c0c' : '#e5e5e5' }]}>
                      <ThemedText style={styles.logDataText}>{log.data}</ThemedText>
                    </View>
                  )}
                </View>
              ))
            ) : (
              <View style={styles.emptyState}>
                <Ionicons name="document-text-outline" size={64} color="#999" />
                <ThemedText style={styles.emptyText}>No logs found</ThemedText>
                <ThemedText style={styles.emptySubtext}>
                  Logs will appear here when the plugin generates them
                </ThemedText>
              </View>
            )}
          </ScrollView>
        )}

        {/* Footer */}
        <View style={[styles.footer, { borderTopColor: colorScheme === 'dark' ? '#2c2c2e' : '#e5e5e5' }]}>
          <ThemedText style={styles.footerText}>
            {logs.length} {logs.length === 1 ? 'log entry' : 'log entries'}
          </ThemedText>
        </View>
      </ThemedView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  headerSubtitle: {
    fontSize: 14,
    opacity: 0.7,
    marginTop: 4,
  },
  closeButton: {
    padding: 8,
  },
  filterContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingLeft: 16,
    borderBottomWidth: 1,
  },
  filterScroll: {
    paddingRight: 16,
    gap: 8,
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  filterButtonText: {
    fontSize: 13,
    fontWeight: '600',
  },
  refreshButton: {
    padding: 8,
    marginRight: 8,
  },
  logsContainer: {
    flex: 1,
    padding: 16,
  },
  logEntry: {
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    borderLeftWidth: 4,
  },
  logHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  logLevel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  logLevelText: {
    fontSize: 11,
    fontWeight: '700',
  },
  logTime: {
    fontSize: 10,
    opacity: 0.6,
  },
  logMessage: {
    fontSize: 13,
    lineHeight: 18,
  },
  logData: {
    marginTop: 8,
    padding: 8,
    borderRadius: 4,
  },
  logDataText: {
    fontSize: 11,
    fontFamily: 'monospace',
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
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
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
  footer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  footerText: {
    fontSize: 13,
    opacity: 0.7,
    textAlign: 'center',
  },
});

