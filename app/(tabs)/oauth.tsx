import type { OAuthAccount, OAuthRefreshLog, OAuthStats } from '@/api/types';
import { OAuthRefreshLogsModal } from '@/components/OAuthRefreshLogsModal';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/contexts/AuthContext';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    RefreshControl,
    ScrollView,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';

type StatusType = 'valid' | 'expired' | 'expiring';

export default function OAuthScreen() {
  const { api } = useAuth();
  const colorScheme = useColorScheme();
  const [accounts, setAccounts] = useState<OAuthAccount[]>([]);
  const [stats, setStats] = useState<OAuthStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | StatusType>('all');
  const [selectedAccount, setSelectedAccount] = useState<OAuthAccount | null>(null);
  const [refreshLogs, setRefreshLogs] = useState<OAuthRefreshLog[]>([]);
  const [logsModalVisible, setLogsModalVisible] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const loadData = async (isRefreshing = false) => {
    try {
      if (!isRefreshing) setLoading(true);
      setError(null);

      const [accountsResponse, statsResponse] = await Promise.all([
        api.oauth.getAllAccounts({ limit: 200 }),
        api.oauth.getStats(),
      ]);

      if (accountsResponse.success && accountsResponse.data) {
        setAccounts(accountsResponse.data.accounts);
      } else {
        setError(accountsResponse.error || 'Failed to fetch OAuth accounts');
      }

      if (statsResponse.success && statsResponse.data) {
        setStats(statsResponse.data);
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
    loadData(true);
  }, []);

  const loadRefreshLogs = async (account: OAuthAccount) => {
    try {
      const response = await api.oauth.getUserRefreshLogs(
        account.plugin_id,
        account.provider_id,
        account.user_id,
        50
      );

      if (response.success && response.data) {
        setRefreshLogs(response.data.logs);
      }
    } catch (err) {
      console.error('Failed to load refresh logs:', err);
    }
  };

  const openLogsModal = async (account: OAuthAccount) => {
    setSelectedAccount(account);
    await loadRefreshLogs(account);
    setLogsModalVisible(true);
  };

  const handleRefreshToken = async (account: OAuthAccount) => {
    const actionKey = `refresh-${account.id}`;
    Alert.alert(
      'Refresh Token',
      `Refresh OAuth token for ${account.provider_id}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Refresh',
          onPress: async () => {
            try {
              setActionLoading(actionKey);
              const response = await api.oauth.refreshTokens(
                account.plugin_id,
                account.provider_id,
                account.user_id
              );

              if (response.success) {
                Alert.alert('Success', 'Token refreshed successfully');
                await loadData();
              } else {
                Alert.alert('Error', response.error || 'Failed to refresh token');
              }
            } catch (err) {
              Alert.alert('Error', err instanceof Error ? err.message : 'Failed to refresh token');
            } finally {
              setActionLoading(null);
            }
          },
        },
      ]
    );
  };

  const handleInvalidateToken = async (account: OAuthAccount) => {
    const actionKey = `invalidate-${account.id}`;
    Alert.alert(
      'Invalidate Token',
      `Invalidate OAuth token for ${account.provider_id}? This will require re-authentication.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Invalidate',
          style: 'destructive',
          onPress: async () => {
            try {
              setActionLoading(actionKey);
              const response = await api.oauth.invalidateTokens(
                account.plugin_id,
                account.provider_id,
                account.user_id,
                'Manual invalidation from mobile app'
              );

              if (response.success) {
                Alert.alert('Success', 'Token invalidated successfully');
                await loadData();
              } else {
                Alert.alert('Error', response.error || 'Failed to invalidate token');
              }
            } catch (err) {
              Alert.alert('Error', err instanceof Error ? err.message : 'Failed to invalidate token');
            } finally {
              setActionLoading(null);
            }
          },
        },
      ]
    );
  };

  const handleDeleteAccount = async (account: OAuthAccount) => {
    const actionKey = `delete-${account.id}`;
    Alert.alert(
      'Delete Account',
      `Delete OAuth account for ${account.provider_id}? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              setActionLoading(actionKey);
              const response = await api.oauth.deleteAccount(
                account.plugin_id,
                account.provider_id,
                account.user_id
              );

              if (response.success) {
                Alert.alert('Success', 'Account deleted successfully');
                await loadData();
              } else {
                Alert.alert('Error', response.error || 'Failed to delete account');
              }
            } catch (err) {
              Alert.alert('Error', err instanceof Error ? err.message : 'Failed to delete account');
            } finally {
              setActionLoading(null);
            }
          },
        },
      ]
    );
  };

  const getAccountStatus = (account: OAuthAccount): StatusType => {
    if (account.is_expired || !account.is_valid) return 'expired';

    if (account.expires_at) {
      const expiresAt = new Date(account.expires_at);
      const now = new Date();
      const hoursUntilExpiry = (expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60);

      if (hoursUntilExpiry <= 24) return 'expiring';
    }

    return 'valid';
  };

  const getStatusColor = (status: StatusType) => {
    switch (status) {
      case 'valid':
        return '#34C759';
      case 'expiring':
        return '#FF9500';
      case 'expired':
        return '#FF453A';
    }
  };

  const getStatusIcon = (status: StatusType) => {
    switch (status) {
      case 'valid':
        return 'checkmark-circle';
      case 'expiring':
        return 'warning';
      case 'expired':
        return 'close-circle';
    }
  };

  const getExpiryInfo = (account: OAuthAccount) => {
    if (!account.expires_at) return 'Never';

    const expiresAt = new Date(account.expires_at);
    const now = new Date();
    const hoursUntilExpiry = (expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60);

    if (hoursUntilExpiry <= 0) return 'Expired';
    if (hoursUntilExpiry <= 24) return `${Math.round(hoursUntilExpiry)}h`;

    return expiresAt.toLocaleDateString();
  };

  const filteredAccounts = accounts.filter((account) => {
    const matchesSearch =
      searchTerm === '' ||
      account.plugin_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      account.provider_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      account.user_id.toLowerCase().includes(searchTerm.toLowerCase());

    const status = getAccountStatus(account);
    const matchesStatus = statusFilter === 'all' || status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  useEffect(() => {
    loadData();
  }, []);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <ThemedText style={styles.loadingText}>Loading OAuth accounts...</ThemedText>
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
        {stats && (
          <View style={styles.statsSection}>
            <View style={[styles.statsCard, { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5' }]}>
              <View style={styles.statsHeader}>
                <Ionicons name="analytics" size={20} color={colorScheme === 'dark' ? '#fff' : '#000'} />
                <ThemedText type="defaultSemiBold" style={styles.statsTitle}>Statistics</ThemedText>
              </View>
              <View style={styles.statsGrid}>
                <View style={styles.statItem}>
                  <View style={[styles.statIconContainer, { backgroundColor: '#007AFF20' }]}>
                    <Ionicons name="people" size={24} color="#007AFF" />
                  </View>
                  <ThemedText style={styles.statValue}>{stats.total_accounts}</ThemedText>
                  <ThemedText style={styles.statLabel}>Total Accounts</ThemedText>
                </View>
                <View style={styles.statItem}>
                  <View style={[styles.statIconContainer, { backgroundColor: '#34C75920' }]}>
                    <Ionicons name="checkmark-circle" size={24} color="#34C759" />
                  </View>
                  <ThemedText style={[styles.statValue, { color: '#34C759' }]}>{stats.valid_accounts}</ThemedText>
                  <ThemedText style={styles.statLabel}>Valid</ThemedText>
                </View>
                <View style={styles.statItem}>
                  <View style={[styles.statIconContainer, { backgroundColor: '#FF453A20' }]}>
                    <Ionicons name="close-circle" size={24} color="#FF453A" />
                  </View>
                  <ThemedText style={[styles.statValue, { color: '#FF453A' }]}>{stats.expired_accounts}</ThemedText>
                  <ThemedText style={styles.statLabel}>Expired</ThemedText>
                </View>
                <View style={styles.statItem}>
                  <View style={[styles.statIconContainer, { backgroundColor: '#AF52DE20' }]}>
                    <Ionicons name="shield-checkmark" size={24} color="#AF52DE" />
                  </View>
                  <ThemedText style={[styles.statValue, { color: '#AF52DE' }]}>{stats.active_providers}</ThemedText>
                  <ThemedText style={styles.statLabel}>Providers</ThemedText>
                </View>
              </View>
            </View>
          </View>
        )}

        {/* Search and Filter */}
        <View style={styles.filtersSection}>
          <View style={[styles.searchBar, { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5' }]}>
            <Ionicons name="search" size={20} color="#999" />
            <TextInput
              style={[styles.searchInput, { color: colorScheme === 'dark' ? '#fff' : '#000' }]}
              placeholder="Search accounts..."
              placeholderTextColor="#999"
              value={searchTerm}
              onChangeText={setSearchTerm}
            />
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterTabs}>
            {(['all', 'valid', 'expiring', 'expired'] as const).map((filter) => (
              <TouchableOpacity
                key={filter}
                style={[
                  styles.filterTab,
                  statusFilter === filter && styles.filterTabActive,
                  {
                    backgroundColor:
                      statusFilter === filter
                        ? '#007AFF'
                        : colorScheme === 'dark'
                        ? '#1c1c1e'
                        : '#f5f5f5',
                  },
                ]}
                onPress={() => setStatusFilter(filter)}
              >
                <ThemedText
                  style={[
                    styles.filterTabText,
                    statusFilter === filter && styles.filterTabTextActive,
                  ]}
                >
                  {filter.charAt(0).toUpperCase() + filter.slice(1)}
                </ThemedText>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Error Display */}
        {error && (
          <View style={[styles.errorCard, { backgroundColor: '#FF453A20' }]}>
            <Ionicons name="alert-circle" size={20} color="#FF453A" />
            <ThemedText style={styles.errorText}>{error}</ThemedText>
          </View>
        )}

        {/* Accounts List */}
        <View style={styles.accountsSection}>
          <View style={styles.sectionHeader}>
            <ThemedText type="subtitle">OAuth Accounts</ThemedText>
            <View style={[styles.countBadge, { backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#e5e5e5' }]}>
              <ThemedText style={styles.countText}>{filteredAccounts.length}</ThemedText>
            </View>
          </View>

          {filteredAccounts.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="person-outline" size={64} color="#999" />
              <ThemedText style={styles.emptyTitle}>No accounts found</ThemedText>
              <ThemedText style={styles.emptyDescription}>
                {searchTerm || statusFilter !== 'all'
                  ? 'No accounts match your filters'
                  : 'No OAuth accounts configured yet'}
              </ThemedText>
            </View>
          ) : (
            filteredAccounts.map((account) => {
              const status = getAccountStatus(account);
              const statusColor = getStatusColor(status);
              const statusIcon = getStatusIcon(status);

              return (
                <View
                  key={account.id}
                  style={[
                    styles.accountCard,
                    { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5' },
                  ]}
                >
                  {/* Header */}
                  <View style={styles.accountHeader}>
                    <View style={styles.accountInfo}>
                      <View style={[styles.pluginBadge, { backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#e5e5e5' }]}>
                        <ThemedText style={styles.pluginText}>{account.plugin_id}</ThemedText>
                      </View>
                      <View style={[styles.statusBadge, { backgroundColor: `${statusColor}20` }]}>
                        <Ionicons name={statusIcon as any} size={12} color={statusColor} />
                        <ThemedText style={[styles.statusText, { color: statusColor }]}>
                          {status.charAt(0).toUpperCase() + status.slice(1)}
                        </ThemedText>
                      </View>
                    </View>
                  </View>

                  {/* Provider & User */}
                  <View style={styles.accountDetails}>
                    <View style={styles.detailRow}>
                      <Ionicons name="key" size={16} color="#999" />
                      <ThemedText style={styles.detailLabel}>Provider:</ThemedText>
                      <ThemedText style={styles.detailValue}>{account.provider_id}</ThemedText>
                    </View>
                    <View style={styles.detailRow}>
                      <Ionicons name="person" size={16} color="#999" />
                      <ThemedText style={styles.detailLabel}>User:</ThemedText>
                      <ThemedText style={styles.detailValue}>{account.user_id}</ThemedText>
                    </View>
                    <View style={styles.detailRow}>
                      <Ionicons name="time" size={16} color="#999" />
                      <ThemedText style={styles.detailLabel}>Expires:</ThemedText>
                      <ThemedText style={styles.detailValue}>{getExpiryInfo(account)}</ThemedText>
                    </View>
                  </View>

                  {/* Stats */}
                  <View style={styles.accountStats}>
                    <View style={styles.statItem}>
                      <Ionicons name="refresh" size={16} color="#999" />
                      <ThemedText style={styles.statItemValue}>{account.refresh_count}</ThemedText>
                      <ThemedText style={styles.statItemLabel}>Refreshes</ThemedText>
                    </View>
                    <View style={styles.statItem}>
                      <Ionicons name="alert-circle" size={16} color={account.failure_count > 0 ? '#FF453A' : '#999'} />
                      <ThemedText
                        style={[styles.statItemValue, account.failure_count > 0 && { color: '#FF453A' }]}
                      >
                        {account.failure_count}
                      </ThemedText>
                      <ThemedText style={styles.statItemLabel}>Failures</ThemedText>
                    </View>
                  </View>

                  {/* Actions */}
                  <View style={styles.accountActions}>
                    <TouchableOpacity
                      style={[styles.actionButton, { backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#e5e5e5' }]}
                      onPress={() => openLogsModal(account)}
                    >
                      <Ionicons name="list" size={18} color={colorScheme === 'dark' ? '#fff' : '#000'} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.actionButton, { backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#e5e5e5' }]}
                      onPress={() => handleRefreshToken(account)}
                      disabled={actionLoading === `refresh-${account.id}`}
                    >
                      {actionLoading === `refresh-${account.id}` ? (
                        <ActivityIndicator size="small" color="#007AFF" />
                      ) : (
                        <Ionicons name="refresh" size={18} color="#007AFF" />
                      )}
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.actionButton, { backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#e5e5e5' }]}
                      onPress={() => handleInvalidateToken(account)}
                      disabled={actionLoading === `invalidate-${account.id}`}
                    >
                      {actionLoading === `invalidate-${account.id}` ? (
                        <ActivityIndicator size="small" color="#FF9500" />
                      ) : (
                        <Ionicons name="ban" size={18} color="#FF9500" />
                      )}
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.actionButton, { backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#e5e5e5' }]}
                      onPress={() => handleDeleteAccount(account)}
                      disabled={actionLoading === `delete-${account.id}`}
                    >
                      {actionLoading === `delete-${account.id}` ? (
                        <ActivityIndicator size="small" color="#FF453A" />
                      ) : (
                        <Ionicons name="trash" size={18} color="#FF453A" />
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>

      {/* Logs Modal */}
      <OAuthRefreshLogsModal
        visible={logsModalVisible}
        account={selectedAccount}
        logs={refreshLogs}
        onClose={() => setLogsModalVisible(false)}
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
  statsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  statsTitle: {
    fontSize: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  statItem: {
    flex: 1,
    minWidth: '47%',
    alignItems: 'center',
    paddingVertical: 12,
  },
  statIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    opacity: 0.6,
    textAlign: 'center',
  },
  filtersSection: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 12,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
  },
  filterTabs: {
    flexDirection: 'row',
    gap: 8,
  },
  filterTab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
  },
  filterTabActive: {
    backgroundColor: '#007AFF',
  },
  filterTabText: {
    fontSize: 14,
    fontWeight: '500',
    opacity: 0.6,
  },
  filterTabTextActive: {
    color: '#fff',
    opacity: 1,
  },
  errorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 16,
    borderRadius: 12,
  },
  errorText: {
    flex: 1,
    fontSize: 14,
    color: '#FF453A',
  },
  accountsSection: {
    padding: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  countBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  countText: {
    fontSize: 14,
    fontWeight: '600',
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
  accountCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  accountHeader: {
    marginBottom: 12,
  },
  accountInfo: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  pluginBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  pluginText: {
    fontSize: 13,
    fontWeight: '600',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  accountDetails: {
    gap: 8,
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailLabel: {
    fontSize: 13,
    opacity: 0.6,
  },
  detailValue: {
    fontSize: 13,
    fontWeight: '500',
    flex: 1,
  },
  accountStats: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 12,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(128, 128, 128, 0.2)',
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statItemValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  statItemLabel: {
    fontSize: 12,
    opacity: 0.6,
  },
  accountActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 10,
  },
});

