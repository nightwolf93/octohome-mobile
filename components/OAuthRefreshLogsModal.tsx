import type { OAuthAccount, OAuthRefreshLog } from '@/api/types';
import { ThemedText } from '@/components/themed-text';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Modal, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';

interface OAuthRefreshLogsModalProps {
  visible: boolean;
  account: OAuthAccount | null;
  logs: OAuthRefreshLog[];
  onClose: () => void;
}

export function OAuthRefreshLogsModal({
  visible,
  account,
  logs,
  onClose,
}: OAuthRefreshLogsModalProps) {
  const colorScheme = useColorScheme();

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={[styles.container, { backgroundColor: colorScheme === 'dark' ? '#000' : '#fff' }]}>
        {/* Header */}
        <View style={[styles.header, { borderBottomColor: colorScheme === 'dark' ? '#2c2c2e' : '#e5e5e5' }]}>
          <View style={styles.headerContent}>
            <Ionicons name="time" size={24} color={colorScheme === 'dark' ? '#fff' : '#000'} />
            <View style={styles.headerText}>
              <ThemedText type="subtitle">Refresh Logs</ThemedText>
              {account && (
                <ThemedText style={styles.accountInfo}>
                  {account.plugin_id} / {account.provider_id}
                </ThemedText>
              )}
            </View>
          </View>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={28} color={colorScheme === 'dark' ? '#fff' : '#000'} />
          </TouchableOpacity>
        </View>

        {/* Content */}
        <ScrollView style={styles.content}>
          {logs.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="time-outline" size={64} color="#999" />
              <ThemedText style={styles.emptyTitle}>No refresh logs</ThemedText>
              <ThemedText style={styles.emptyDescription}>
                This account has no token refresh history
              </ThemedText>
            </View>
          ) : (
            <View style={styles.logsList}>
              {logs.map((log) => (
                <View
                  key={log.id}
                  style={[
                    styles.logCard,
                    { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5' },
                  ]}
                >
                  <View style={styles.logHeader}>
                    <View style={styles.logStatus}>
                      <Ionicons
                        name={log.success ? 'checkmark-circle' : 'close-circle'}
                        size={20}
                        color={log.success ? '#34C759' : '#FF453A'}
                      />
                      <ThemedText
                        style={[
                          styles.logStatusText,
                          { color: log.success ? '#34C759' : '#FF453A' },
                        ]}
                      >
                        {log.success ? 'Successful' : 'Failed'}
                      </ThemedText>
                    </View>
                    <View style={[styles.durationBadge, { backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#e5e5e5' }]}>
                      <ThemedText style={styles.durationText}>{log.refresh_duration_ms}ms</ThemedText>
                    </View>
                  </View>
                  <View style={styles.logDetails}>
                    <Ionicons name="calendar-outline" size={14} color="#999" />
                    <ThemedText style={styles.logDate}>{formatDate(log.created_at)}</ThemedText>
                  </View>
                  {!log.success && log.error_message && (
                    <View style={[styles.errorBadge, { backgroundColor: '#FF453A20' }]}>
                      <ThemedText style={styles.errorText}>{log.error_message}</ThemedText>
                    </View>
                  )}
                </View>
              ))}
            </View>
          )}
        </ScrollView>
      </View>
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerText: {
    flex: 1,
  },
  accountInfo: {
    fontSize: 12,
    opacity: 0.6,
    marginTop: 2,
  },
  closeButton: {
    padding: 4,
  },
  content: {
    flex: 1,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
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
  logsList: {
    padding: 16,
    gap: 12,
  },
  logCard: {
    borderRadius: 12,
    padding: 16,
  },
  logHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  logStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  logStatusText: {
    fontSize: 15,
    fontWeight: '600',
  },
  durationBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  durationText: {
    fontSize: 12,
    fontWeight: '600',
  },
  logDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  logDate: {
    fontSize: 12,
    opacity: 0.6,
  },
  errorBadge: {
    marginTop: 12,
    padding: 8,
    borderRadius: 8,
  },
  errorText: {
    fontSize: 12,
    color: '#FF453A',
  },
});

