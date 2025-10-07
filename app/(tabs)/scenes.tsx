import type { Scene } from '@/api/types';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/contexts/AuthContext';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    RefreshControl,
    ScrollView,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';

const getStateColor = (state: Scene['state']) => {
  switch (state) {
    case 'active': return '#34C759';
    case 'inactive': return '#8E8E93';
    case 'running': return '#007AFF';
    case 'paused': return '#FF9500';
    case 'error': return '#FF453A';
    default: return '#8E8E93';
  }
};

const getStateLabel = (state: Scene['state']) => {
  switch (state) {
    case 'active': return 'Active';
    case 'inactive': return 'Inactive';
    case 'running': return 'Running';
    case 'paused': return 'Paused';
    case 'error': return 'Error';
    default: return 'Unknown';
  }
};

const formatCooldown = (seconds: number): string => {
  if (seconds === 0) return 'None';
  if (seconds >= 3600 && seconds % 3600 === 0) return `${seconds / 3600}h`;
  if (seconds >= 60 && seconds % 60 === 0) return `${seconds / 60}min`;
  return `${seconds}s`;
};

export default function ScenesScreen() {
  const { api } = useAuth();
  const colorScheme = useColorScheme();
  const [scenes, setScenes] = useState<Scene[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [stateFilter, setStateFilter] = useState<string>('all');
  const [showFilters, setShowFilters] = useState(false);

  const fetchScenes = async (isRefreshing = false) => {
    if (!api) return;

    try {
      if (!isRefreshing) setLoading(true);
      setError(null);

      const response = await api.scenes.getScenes();
      if (response.success && response.data?.scenes) {
        setScenes(response.data.scenes);
      } else {
        setError(response.error || 'Failed to fetch scenes');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error occurred');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchScenes();
  }, [api]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchScenes(true);
  };

  // Get unique categories
  const uniqueCategories = useMemo(() => {
    const categories = [...new Set(scenes.map(s => s.category).filter(Boolean))];
    return categories.sort();
  }, [scenes]);

  // Filter scenes
  const filteredScenes = useMemo(() => {
    return scenes.filter(scene => {
      const matchesSearch = searchTerm === '' ||
        scene.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        scene.description.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesCategory = categoryFilter === 'all' || scene.category === categoryFilter;
      const matchesState = stateFilter === 'all' || scene.state === stateFilter;
      
      return matchesSearch && matchesCategory && matchesState;
    });
  }, [scenes, searchTerm, categoryFilter, stateFilter]);

  const clearFilters = () => {
    setSearchTerm('');
    setCategoryFilter('all');
    setStateFilter('all');
  };

  const activeFiltersCount = [
    categoryFilter !== 'all',
    stateFilter !== 'all',
  ].filter(Boolean).length;

  const executeScene = async (scene: Scene) => {
    if (!api) return;

    if (!scene.enabled) {
      Alert.alert('Scene Disabled', 'This scene is disabled. Enable it first to execute.');
      return;
    }

    Alert.alert(
      'Execute Scene',
      `Are you sure you want to execute "${scene.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Execute',
          onPress: async () => {
            try {
              const response = await api.scenes.executeScene(scene.id);
              if (response.success) {
                Alert.alert('Success', 'Scene executed successfully');
                fetchScenes(true);
              } else {
                Alert.alert('Error', response.error || 'Failed to execute scene');
              }
            } catch (err) {
              Alert.alert('Error', err instanceof Error ? err.message : 'Unknown error occurred');
            }
          },
        },
      ]
    );
  };

  const toggleSceneEnabled = async (scene: Scene) => {
    if (!api) return;

    try {
      let response;
      if (scene.enabled) {
        response = await api.scenes.disableScene(scene.id);
      } else {
        response = await api.scenes.enableScene(scene.id);
      }

      if (response.success) {
        fetchScenes(true);
      } else {
        Alert.alert('Error', response.error || 'Failed to toggle scene');
      }
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Unknown error occurred');
    }
  };

  if (loading) {
    return (
      <ThemedView style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <ThemedText style={styles.loadingText}>Loading scenes...</ThemedText>
      </ThemedView>
    );
  }

  if (error) {
    return (
      <ThemedView style={styles.centerContainer}>
        <Ionicons name="alert-circle-outline" size={48} color="#FF453A" />
        <ThemedText style={styles.errorText}>{error}</ThemedText>
        <TouchableOpacity onPress={() => fetchScenes()} style={styles.retryButton}>
          <ThemedText style={styles.retryButtonText}>Retry</ThemedText>
        </TouchableOpacity>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <ThemedText type="title" style={styles.headerTitle}>Scenes</ThemedText>
          <TouchableOpacity onPress={onRefresh} style={styles.refreshButton}>
            <Ionicons name="refresh-outline" size={28} color="#007AFF" />
          </TouchableOpacity>
        </View>

        {/* Stats */}
        <View style={styles.statsSection}>
          <View style={[styles.statsCard, { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5' }]}>
            <View style={styles.statsGrid}>
              <View style={styles.statItem}>
                <View style={[styles.statIconContainer, { backgroundColor: '#007AFF20' }]}>
                  <Ionicons name="albums" size={24} color="#007AFF" />
                </View>
                <ThemedText style={styles.statValue}>{scenes.length}</ThemedText>
                <ThemedText style={styles.statLabel}>Total</ThemedText>
              </View>
              <View style={styles.statItem}>
                <View style={[styles.statIconContainer, { backgroundColor: '#34C75920' }]}>
                  <Ionicons name="checkmark-circle" size={24} color="#34C759" />
                </View>
                <ThemedText style={[styles.statValue, { color: '#34C759' }]}>
                  {scenes.filter(s => s.enabled).length}
                </ThemedText>
                <ThemedText style={styles.statLabel}>Enabled</ThemedText>
              </View>
              <View style={styles.statItem}>
                <View style={[styles.statIconContainer, { backgroundColor: '#007AFF20' }]}>
                  <Ionicons name="play-circle" size={24} color="#007AFF" />
                </View>
                <ThemedText style={[styles.statValue, { color: '#007AFF' }]}>
                  {scenes.filter(s => s.state === 'active' || s.state === 'running').length}
                </ThemedText>
                <ThemedText style={styles.statLabel}>Active</ThemedText>
              </View>
            </View>
          </View>
        </View>

        {/* Search and Filters */}
        <View style={styles.filtersSection}>
          <View style={styles.searchRow}>
            <View style={[styles.searchBar, { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5' }]}>
              <Ionicons name="search" size={18} color="#999" />
              <TextInput
                style={[styles.searchInput, { color: colorScheme === 'dark' ? '#fff' : '#000' }]}
                placeholder="Search scenes..."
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
              style={[styles.filterButton, { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5' }]}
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
              {uniqueCategories.length > 0 && (
                <View style={styles.filterGroup}>
                  <ThemedText style={styles.filterLabel}>Category</ThemedText>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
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
                    {uniqueCategories.map(category => (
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
              )}

              {/* State Filter */}
              <View style={styles.filterGroup}>
                <ThemedText style={styles.filterLabel}>State</ThemedText>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {['all', 'active', 'inactive', 'running', 'paused', 'error'].map(state => (
                    <TouchableOpacity
                      key={state}
                      style={[
                        styles.filterChip,
                        stateFilter === state && styles.filterChipActive,
                        { backgroundColor: stateFilter === state ? '#007AFF' : colorScheme === 'dark' ? '#2c2c2e' : '#e5e5e5' },
                      ]}
                      onPress={() => setStateFilter(state)}
                    >
                      <ThemedText style={[styles.filterChipText, stateFilter === state && { color: '#fff' }]}>
                        {state.charAt(0).toUpperCase() + state.slice(1)}
                      </ThemedText>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>

              {/* Clear Filters */}
              {activeFiltersCount > 0 && (
                <TouchableOpacity
                  style={[styles.clearFiltersButton, { backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#e5e5e5' }]}
                  onPress={clearFilters}
                >
                  <Ionicons name="close-circle" size={16} color="#FF453A" />
                  <ThemedText style={styles.clearFiltersText}>Clear Filters</ThemedText>
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>

        {/* Scenes List */}
        <View style={styles.scenesSection}>
          <ThemedText type="subtitle" style={styles.sectionTitle}>
            Scenes ({filteredScenes.length})
          </ThemedText>

          {filteredScenes.length === 0 ? (
            <View style={[styles.emptyState, { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5' }]}>
              <Ionicons name="play-circle-outline" size={64} color="#999" />
              <ThemedText style={styles.emptyText}>No scenes found</ThemedText>
              <ThemedText style={styles.emptySubtext}>
                {searchTerm || categoryFilter !== 'all' || stateFilter !== 'all'
                  ? 'Try adjusting your filters'
                  : 'No scenes have been created yet'}
              </ThemedText>
            </View>
          ) : (
            filteredScenes.map(scene => (
              <View
                key={scene.id}
                style={[styles.sceneCard, { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5' }]}
              >
                <View style={styles.sceneHeader}>
                  <View style={styles.sceneNameRow}>
                    {scene.icon && <ThemedText style={styles.sceneEmoji}>{scene.icon}</ThemedText>}
                    <ThemedText type="defaultSemiBold" numberOfLines={1} style={styles.sceneName}>
                      {scene.name}
                    </ThemedText>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: `${getStateColor(scene.state)}20` }]}>
                    <View style={[styles.statusDot, { backgroundColor: getStateColor(scene.state) }]} />
                    <ThemedText style={[styles.statusText, { color: getStateColor(scene.state) }]}>
                      {getStateLabel(scene.state)}
                    </ThemedText>
                  </View>
                </View>

                {scene.description && (
                  <ThemedText style={styles.sceneDescription} numberOfLines={2}>
                    {scene.description}
                  </ThemedText>
                )}

                {scene.category && (
                  <View style={[styles.categoryBadge, { backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#e5e5e5' }]}>
                    <Ionicons name="pricetag-outline" size={12} color="#007AFF" />
                    <ThemedText style={styles.categoryText}>{scene.category}</ThemedText>
                  </View>
                )}

                <View style={styles.sceneStats}>
                  <View style={styles.statBadge}>
                    <Ionicons name="flash-outline" size={14} color="#FF9500" />
                    <ThemedText style={styles.statBadgeText}>{scene.triggers.length} triggers</ThemedText>
                  </View>
                  <View style={styles.statBadge}>
                    <Ionicons name="checkmark-done-outline" size={14} color="#34C759" />
                    <ThemedText style={styles.statBadgeText}>{scene.conditions.length} conditions</ThemedText>
                  </View>
                  <View style={styles.statBadge}>
                    <Ionicons name="play-skip-forward-outline" size={14} color="#007AFF" />
                    <ThemedText style={styles.statBadgeText}>{scene.actions.length} actions</ThemedText>
                  </View>
                </View>

                <View style={styles.sceneFooter}>
                  <View style={styles.sceneInfo}>
                    <View style={styles.infoItem}>
                      <ThemedText style={styles.infoLabel}>Runs:</ThemedText>
                      <ThemedText style={styles.infoValue}>{scene.run_count}</ThemedText>
                    </View>
                    {scene.cooldown_seconds > 0 && (
                      <View style={styles.infoItem}>
                        <Ionicons name="time-outline" size={12} color="#999" />
                        <ThemedText style={styles.infoValue}>{formatCooldown(scene.cooldown_seconds)}</ThemedText>
                      </View>
                    )}
                  </View>

                  <View style={styles.sceneActions}>
                    <TouchableOpacity
                      style={[
                        styles.actionButton,
                        { backgroundColor: scene.enabled ? '#34C75920' : '#8E8E9320' },
                      ]}
                      onPress={() => toggleSceneEnabled(scene)}
                    >
                      <Ionicons
                        name={scene.enabled ? 'checkmark-circle' : 'close-circle'}
                        size={20}
                        color={scene.enabled ? '#34C759' : '#8E8E93'}
                      />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.actionButton,
                        { backgroundColor: '#007AFF20' },
                        !scene.enabled && { opacity: 0.5 },
                      ]}
                      onPress={() => executeScene(scene)}
                      disabled={!scene.enabled}
                    >
                      <Ionicons name="play" size={20} color="#007AFF" />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>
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
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
  },
  errorText: {
    marginTop: 12,
    fontSize: 16,
    color: '#FF453A',
    textAlign: 'center',
    marginHorizontal: 20,
  },
  retryButton: {
    marginTop: 20,
    backgroundColor: '#007AFF',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    paddingBottom: 24,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
  },
  refreshButton: {
    padding: 4,
  },
  statsSection: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  statsCard: {
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'space-around',
  },
  statItem: {
    flex: 1,
    minWidth: '30%',
    maxWidth: '30%',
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
  scenesSection: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 16,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
    borderRadius: 12,
    marginTop: 12,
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
  sceneCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    gap: 12,
  },
  sceneHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sceneNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    minWidth: 0,
  },
  sceneEmoji: {
    fontSize: 20,
  },
  sceneName: {
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  sceneDescription: {
    fontSize: 13,
    opacity: 0.7,
    lineHeight: 18,
  },
  categoryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  categoryText: {
    fontSize: 11,
    opacity: 0.8,
  },
  sceneStats: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  statBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statBadgeText: {
    fontSize: 11,
    opacity: 0.7,
  },
  sceneFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.05)',
  },
  sceneInfo: {
    flexDirection: 'row',
    gap: 12,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  infoLabel: {
    fontSize: 11,
    opacity: 0.6,
  },
  infoValue: {
    fontSize: 11,
    fontWeight: '600',
  },
  sceneActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
