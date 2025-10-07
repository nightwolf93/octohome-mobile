import type { PluginInstance } from '@/api/types';
import { PluginFileEditorModal } from '@/components/PluginFileEditorModal';
import { PluginLogsModal } from '@/components/PluginLogsModal';
import { PluginReadmeModal } from '@/components/PluginReadmeModal';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/contexts/AuthContext';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Modal, RefreshControl, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';

export default function PluginsScreen() {
  const { api } = useAuth();
  const colorScheme = useColorScheme();
  const [plugins, setPlugins] = useState<PluginInstance[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [expandedPlugin, setExpandedPlugin] = useState<string | null>(null);
  const [logsModalVisible, setLogsModalVisible] = useState(false);
  const [selectedPluginForLogs, setSelectedPluginForLogs] = useState<{ id: string; name: string } | null>(null);
  const [readmeModalVisible, setReadmeModalVisible] = useState(false);
  const [selectedPluginForReadme, setSelectedPluginForReadme] = useState<PluginInstance | null>(null);
  const [fileEditorModalVisible, setFileEditorModalVisible] = useState(false);
  const [selectedPluginForEditor, setSelectedPluginForEditor] = useState<PluginInstance | null>(null);
  const [actionMenuVisible, setActionMenuVisible] = useState(false);
  const [selectedPluginForMenu, setSelectedPluginForMenu] = useState<PluginInstance | null>(null);

  const getPluginState = (state: any): string => {
    switch (state) {
      case 0: return 'unloaded';
      case 1: return 'loaded';
      case 2: return 'started';
      case 3: return 'stopped';
      case 4: return 'error';
      default: return typeof state === 'string' ? state : 'unknown';
    }
  };

  const getStateColor = (state: string) => {
    switch (state) {
      case 'started': return '#34C759';
      case 'stopped': return '#999';
      case 'error': return '#FF453A';
      case 'loaded': return '#007AFF';
      case 'unloaded': return '#666';
      default: return '#999';
    }
  };

  const fetchPlugins = async () => {
    if (!api) return;

    try {
      const response = await api.plugins.getAll();
      if (response.success && response.data?.plugins) {
        const sortedPlugins = [...response.data.plugins].sort((a, b) =>
          a.manifest.name.toLowerCase().localeCompare(b.manifest.name.toLowerCase())
        );
        setPlugins(sortedPlugins);
      }
    } catch (error) {
      console.error('Error fetching plugins:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handlePluginAction = async (pluginId: string, action: 'start' | 'stop' | 'restart' | 'reload') => {
    if (!api) return;

    try {
      setActionLoading(`${pluginId}-${action}`);
      
      let response;
      switch (action) {
        case 'start':
          response = await api.plugins.start(pluginId);
          break;
        case 'stop':
          response = await api.plugins.stop(pluginId);
          break;
        case 'restart':
          response = await api.plugins.restart(pluginId);
          break;
        case 'reload':
          response = await api.plugins.reload(pluginId);
          break;
      }

      if (response.success) {
        await fetchPlugins();
      } else {
        Alert.alert('Error', response.error || `Failed to ${action} plugin`);
      }
    } catch (error) {
      Alert.alert('Error', `Failed to ${action} plugin`);
    } finally {
      setActionLoading(null);
    }
  };

  useEffect(() => {
    fetchPlugins();
  }, [api]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchPlugins();
  };

  const toggleExpanded = (pluginId: string) => {
    setExpandedPlugin(expandedPlugin === pluginId ? null : pluginId);
  };

  const openLogsModal = (pluginId: string, pluginName: string) => {
    setSelectedPluginForLogs({ id: pluginId, name: pluginName });
    setLogsModalVisible(true);
  };

  const closeLogsModal = () => {
    setLogsModalVisible(false);
    setSelectedPluginForLogs(null);
  };

  const openReadmeModal = (plugin: PluginInstance) => {
    setSelectedPluginForReadme(plugin);
    setReadmeModalVisible(true);
  };

  const closeReadmeModal = () => {
    setReadmeModalVisible(false);
    setSelectedPluginForReadme(null);
  };

  const openFileEditorModal = (plugin: PluginInstance) => {
    setSelectedPluginForEditor(plugin);
    setFileEditorModalVisible(true);
  };

  const closeFileEditorModal = () => {
    setFileEditorModalVisible(false);
    setSelectedPluginForEditor(null);
  };

  const openActionMenu = (plugin: PluginInstance) => {
    setSelectedPluginForMenu(plugin);
    setActionMenuVisible(true);
  };

  const closeActionMenu = () => {
    setActionMenuVisible(false);
    setSelectedPluginForMenu(null);
  };

  const handleMenuAction = async (action: string) => {
    if (!selectedPluginForMenu) return;

    closeActionMenu();

    // Small delay to ensure menu closes before executing action
    await new Promise(resolve => setTimeout(resolve, 100));

    const plugin = selectedPluginForMenu;

    switch (action) {
      case 'start':
      case 'stop':
      case 'restart':
      case 'reload':
        await handlePluginAction(plugin.manifest.id, action as any);
        break;
      case 'logs':
        openLogsModal(plugin.manifest.id, plugin.manifest.name);
        break;
      case 'readme':
        openReadmeModal(plugin);
        break;
      case 'edit':
        openFileEditorModal(plugin);
        break;
    }
  };

  if (loading) {
    return (
      <ThemedView style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <ThemedText style={styles.loadingText}>Loading plugins...</ThemedText>
      </ThemedView>
    );
  }

  const runningCount = plugins.filter(p => getPluginState(p.state) === 'started').length;
  const stoppedCount = plugins.filter(p => getPluginState(p.state) === 'stopped').length;
  const errorCount = plugins.filter(p => getPluginState(p.state) === 'error').length;

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <ThemedView style={styles.content}>
        <View style={styles.header}>
          <ThemedText type="title">Plugins</ThemedText>
          <ThemedText style={styles.subtitle}>Manage your installed plugins</ThemedText>
        </View>

        {/* Statistics */}
        <View style={styles.statsContainer}>
          <View style={[styles.statCard, { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5' }]}>
            <Ionicons name="extension-puzzle-outline" size={24} color="#007AFF" />
            <ThemedText style={styles.statNumber}>{plugins.length}</ThemedText>
            <ThemedText style={styles.statLabel}>Total</ThemedText>
          </View>

          <View style={[styles.statCard, { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5' }]}>
            <Ionicons name="play-circle" size={24} color="#34C759" />
            <ThemedText style={[styles.statNumber, { color: '#34C759' }]}>{runningCount}</ThemedText>
            <ThemedText style={styles.statLabel}>Running</ThemedText>
          </View>

          <View style={[styles.statCard, { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5' }]}>
            <Ionicons name="stop-circle" size={24} color="#999" />
            <ThemedText style={[styles.statNumber, { opacity: 0.6 }]}>{stoppedCount}</ThemedText>
            <ThemedText style={styles.statLabel}>Stopped</ThemedText>
          </View>

          <View style={[styles.statCard, { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5' }]}>
            <Ionicons name="alert-circle" size={24} color="#FF453A" />
            <ThemedText style={[styles.statNumber, { color: '#FF453A' }]}>{errorCount}</ThemedText>
            <ThemedText style={styles.statLabel}>Errors</ThemedText>
          </View>
        </View>

        {/* Plugins List */}
        {plugins.length > 0 ? (
          <View style={styles.pluginsList}>
            {plugins.map((plugin) => {
              const state = getPluginState(plugin.state);
              const isExpanded = expandedPlugin === plugin.manifest.id;
              const isLoading = actionLoading?.startsWith(plugin.manifest.id);

              return (
                <View
                  key={plugin.manifest.id}
                  style={[styles.pluginCard, { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5' }]}
                >
                  {/* Plugin Header */}
                  <TouchableOpacity
                    style={styles.pluginHeader}
                    onPress={() => toggleExpanded(plugin.manifest.id)}
                  >
                    <View style={styles.pluginMainInfo}>
                      <View style={styles.pluginTitleRow}>
                        <ThemedText type="defaultSemiBold" numberOfLines={1} style={styles.pluginName}>
                          {plugin.manifest.name}
                        </ThemedText>
                        <View style={[styles.stateBadge, { backgroundColor: `${getStateColor(state)}20` }]}>
                          <View style={[styles.stateDot, { backgroundColor: getStateColor(state) }]} />
                          <ThemedText style={[styles.stateText, { color: getStateColor(state) }]}>
                            {state}
                          </ThemedText>
                        </View>
                      </View>
                      <ThemedText style={styles.pluginDescription} numberOfLines={2}>
                        {plugin.manifest.description}
                      </ThemedText>
                      <View style={styles.pluginMeta}>
                        <ThemedText style={styles.pluginMetaText}>v{plugin.manifest.version}</ThemedText>
                        <ThemedText style={styles.pluginMetaText}> • </ThemedText>
                        <ThemedText style={styles.pluginMetaText}>{plugin.manifest.author}</ThemedText>
                        <ThemedText style={styles.pluginMetaText}> • </ThemedText>
                        <ThemedText style={styles.pluginMetaText}>{plugin.manifest.runtime}</ThemedText>
                      </View>
                    </View>
                    <Ionicons
                      name={isExpanded ? 'chevron-up' : 'chevron-down'}
                      size={20}
                      color={colorScheme === 'dark' ? '#fff' : '#000'}
                    />
                  </TouchableOpacity>

                  {/* Action Buttons */}
                  <View style={styles.actionsContainer}>
                    {/* Primary action based on state */}
                    {(state === 'stopped' || state === 'loaded') && (
                      <TouchableOpacity
                        style={[styles.primaryActionButton, { backgroundColor: '#34C75920', borderColor: '#34C759' }]}
                        onPress={() => handlePluginAction(plugin.manifest.id, 'start')}
                        disabled={isLoading}
                      >
                        {isLoading && actionLoading === `${plugin.manifest.id}-start` ? (
                          <ActivityIndicator size="small" color="#34C759" />
                        ) : (
                          <>
                            <Ionicons name="play" size={18} color="#34C759" />
                            <ThemedText style={[styles.primaryActionText, { color: '#34C759' }]}>
                              Start
                            </ThemedText>
                          </>
                        )}
                      </TouchableOpacity>
                    )}

                    {state === 'started' && (
                      <TouchableOpacity
                        style={[styles.primaryActionButton, { backgroundColor: '#FF453A20', borderColor: '#FF453A' }]}
                        onPress={() => handlePluginAction(plugin.manifest.id, 'stop')}
                        disabled={isLoading}
                      >
                        {isLoading && actionLoading === `${plugin.manifest.id}-stop` ? (
                          <ActivityIndicator size="small" color="#FF453A" />
                        ) : (
                          <>
                            <Ionicons name="stop" size={18} color="#FF453A" />
                            <ThemedText style={[styles.primaryActionText, { color: '#FF453A' }]}>
                              Stop
                            </ThemedText>
                          </>
                        )}
                      </TouchableOpacity>
                    )}

                    {/* Context menu button */}
                    <TouchableOpacity
                      style={[styles.menuButton, { backgroundColor: colorScheme === 'dark' ? '#3a3a3c' : '#e5e5e5' }]}
                      onPress={() => openActionMenu(plugin)}
                    >
                      <Ionicons name="ellipsis-horizontal" size={20} color={colorScheme === 'dark' ? '#fff' : '#000'} />
                    </TouchableOpacity>
                  </View>

                  {/* Expanded Details */}
                  {isExpanded && (
                    <View style={[styles.expandedSection, { borderTopColor: colorScheme === 'dark' ? '#2c2c2e' : '#e5e5e5' }]}>
                      <View style={styles.detailRow}>
                        <ThemedText style={styles.detailLabel}>ID:</ThemedText>
                        <ThemedText style={styles.detailValue} numberOfLines={1}>{plugin.manifest.id}</ThemedText>
                      </View>
                      <View style={styles.detailRow}>
                        <ThemedText style={styles.detailLabel}>License:</ThemedText>
                        <ThemedText style={styles.detailValue}>{plugin.manifest.license}</ThemedText>
                      </View>
                      {plugin.manifest.homepage && (
                        <View style={styles.detailRow}>
                          <ThemedText style={styles.detailLabel}>Homepage:</ThemedText>
                          <ThemedText style={styles.detailValue} numberOfLines={1}>{plugin.manifest.homepage}</ThemedText>
                        </View>
                      )}
                      {plugin.loaded_at && (
                        <View style={styles.detailRow}>
                          <ThemedText style={styles.detailLabel}>Loaded:</ThemedText>
                          <ThemedText style={styles.detailValue}>
                            {new Date(plugin.loaded_at).toLocaleString()}
                          </ThemedText>
                        </View>
                      )}
                      {plugin.manifest.tags && plugin.manifest.tags.length > 0 && (
                        <View style={styles.tagsContainer}>
                          <ThemedText style={styles.detailLabel}>Tags:</ThemedText>
                          <View style={styles.tags}>
                            {plugin.manifest.tags.map((tag, index) => (
                              <View key={index} style={[styles.tag, { backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#e5e5e5' }]}>
                                <ThemedText style={styles.tagText}>{tag}</ThemedText>
                              </View>
                            ))}
                          </View>
                        </View>
                      )}
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        ) : (
          <View style={[styles.emptyState, { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5' }]}>
            <Ionicons name="extension-puzzle-outline" size={64} color="#999" />
            <ThemedText style={styles.emptyText}>No plugins installed</ThemedText>
            <ThemedText style={styles.emptySubtext}>
              Install plugins through your Octohome server
            </ThemedText>
          </View>
        )}
      </ThemedView>

      {/* Plugin Logs Modal */}
      <PluginLogsModal
        visible={logsModalVisible}
        pluginId={selectedPluginForLogs?.id || null}
        pluginName={selectedPluginForLogs?.name}
        onClose={closeLogsModal}
      />

      {/* Plugin README Modal */}
      <PluginReadmeModal
        visible={readmeModalVisible}
        plugin={selectedPluginForReadme}
        onClose={closeReadmeModal}
      />

      {/* Plugin File Editor Modal */}
      <PluginFileEditorModal
        visible={fileEditorModalVisible}
        plugin={selectedPluginForEditor}
        onClose={closeFileEditorModal}
      />

      {/* Action Menu Modal */}
      {selectedPluginForMenu && (
        <Modal
          visible={actionMenuVisible}
          transparent={true}
          animationType="fade"
          onRequestClose={closeActionMenu}
        >
          <TouchableOpacity 
            style={styles.menuOverlay} 
            activeOpacity={1} 
            onPress={closeActionMenu}
          >
            <View style={[styles.menuContainer, { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#fff' }]}>
              <View style={styles.menuHeader}>
                <ThemedText type="defaultSemiBold" style={styles.menuTitle}>
                  {selectedPluginForMenu.manifest.name}
                </ThemedText>
                <TouchableOpacity onPress={closeActionMenu} style={styles.menuCloseButton}>
                  <Ionicons name="close" size={20} color={colorScheme === 'dark' ? '#fff' : '#000'} />
                </TouchableOpacity>
              </View>

              <View style={[styles.menuDivider, { backgroundColor: colorScheme === 'dark' ? '#3a3a3c' : '#e5e5e5' }]} />

              {/* Control Actions */}
              {getPluginState(selectedPluginForMenu.state) === 'started' && (
                <>
                  <TouchableOpacity
                    style={styles.menuItem}
                    onPress={() => handleMenuAction('restart')}
                    disabled={!!actionLoading}
                  >
                    <Ionicons name="refresh" size={22} color="#007AFF" />
                    <ThemedText style={styles.menuItemText}>Restart</ThemedText>
                  </TouchableOpacity>
                </>
              )}

              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => handleMenuAction('reload')}
                disabled={!!actionLoading}
              >
                <Ionicons name="reload" size={22} color="#FF9500" />
                <ThemedText style={styles.menuItemText}>Reload</ThemedText>
              </TouchableOpacity>

              <View style={[styles.menuDivider, { backgroundColor: colorScheme === 'dark' ? '#3a3a3c' : '#e5e5e5' }]} />

              {/* Information Actions */}
              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => handleMenuAction('readme')}
              >
                <Ionicons name="book-outline" size={22} color="#5AC8FA" />
                <ThemedText style={styles.menuItemText}>View README</ThemedText>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => handleMenuAction('logs')}
              >
                <Ionicons name="document-text-outline" size={22} color="#AF52DE" />
                <ThemedText style={styles.menuItemText}>View Logs</ThemedText>
              </TouchableOpacity>

              <View style={[styles.menuDivider, { backgroundColor: colorScheme === 'dark' ? '#3a3a3c' : '#e5e5e5' }]} />

              {/* Edit Actions */}
              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => handleMenuAction('edit')}
              >
                <Ionicons name="code-slash-outline" size={22} color="#FF9F0A" />
                <ThemedText style={styles.menuItemText}>Edit Files</ThemedText>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </Modal>
      )}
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
    marginBottom: 24,
  },
  subtitle: {
    fontSize: 14,
    opacity: 0.7,
    marginTop: 4,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
  },
  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 24,
    gap: 12,
  },
  statCard: {
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    width: '48%',
    minHeight: 100,
    justifyContent: 'center',
  },
  statNumber: {
    fontSize: 28,
    fontWeight: 'bold',
    marginTop: 8,
  },
  statLabel: {
    fontSize: 12,
    opacity: 0.7,
    marginTop: 4,
  },
  pluginsList: {
    gap: 12,
  },
  pluginCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  pluginHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  pluginMainInfo: {
    flex: 1,
    marginRight: 12,
  },
  pluginTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  pluginName: {
    flex: 1,
    marginRight: 8,
  },
  stateBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  stateDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  stateText: {
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  pluginDescription: {
    fontSize: 13,
    opacity: 0.7,
    marginBottom: 6,
  },
  pluginMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pluginMetaText: {
    fontSize: 11,
    opacity: 0.5,
  },
  actionsContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  primaryActionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 10,
    gap: 8,
    borderWidth: 1,
  },
  primaryActionText: {
    fontSize: 14,
    fontWeight: '600',
  },
  menuButton: {
    width: 44,
    height: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  menuContainer: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 34,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: -2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 10,
  },
  menuHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  menuTitle: {
    fontSize: 18,
    flex: 1,
  },
  menuCloseButton: {
    padding: 4,
  },
  menuDivider: {
    height: 1,
    marginVertical: 8,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    gap: 16,
  },
  menuItemText: {
    fontSize: 16,
  },
  expandedSection: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    gap: 8,
  },
  detailRow: {
    flexDirection: 'row',
    gap: 8,
  },
  detailLabel: {
    fontSize: 12,
    fontWeight: '600',
    opacity: 0.7,
    minWidth: 80,
  },
  detailValue: {
    fontSize: 12,
    opacity: 0.8,
    flex: 1,
  },
  tagsContainer: {
    gap: 8,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tag: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  tagText: {
    fontSize: 10,
    opacity: 0.8,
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
  },
});

