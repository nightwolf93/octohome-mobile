import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { dashboardStorage } from '@/services/dashboardStorage';
import type { Dashboard, DashboardCreateRequest } from '@/types/dashboard';
import { Ionicons } from '@expo/vector-icons';
import { Href, useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Modal,
    RefreshControl,
    ScrollView,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';

const ICON_OPTIONS = [
  { value: 'home', label: 'Home', icon: 'home-outline' },
  { value: 'shield', label: 'Shield', icon: 'shield-outline' },
  { value: 'activity', label: 'Activity', icon: 'pulse-outline' },
  { value: 'zap', label: 'Zap', icon: 'flash-outline' },
  { value: 'settings', label: 'Settings', icon: 'settings-outline' },
  { value: 'monitor', label: 'Monitor', icon: 'desktop-outline' },
];

export default function DashboardsScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const [dashboards, setDashboards] = useState<Dashboard[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({ totalDashboards: 0, totalWidgets: 0, lastUpdated: null as string | null });

  // Modal state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedDashboard, setSelectedDashboard] = useState<Dashboard | null>(null);
  const [formData, setFormData] = useState<DashboardCreateRequest>({
    name: '',
    description: '',
    icon: 'home',
    layout: { columns: 2, rows: 4, gap: 12 },
  });

  useFocusEffect(
    useCallback(() => {
      loadDashboards();
    }, [])
  );

  const loadDashboards = async (isRefreshing = false) => {
    try {
      if (!isRefreshing) setLoading(true);
      const [dashboards, stats] = await Promise.all([
        dashboardStorage.getDashboards(),
        dashboardStorage.getStats(),
      ]);
      setDashboards(dashboards);
      setStats(stats);
    } catch (error) {
      Alert.alert('Error', 'Failed to load dashboards');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadDashboards(true);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      icon: 'home',
      layout: { columns: 2, rows: 4, gap: 12 },
    });
  };

  const handleCreateDashboard = async () => {
    if (!formData.name.trim()) {
      Alert.alert('Error', 'Please enter a dashboard name');
      return;
    }

    try {
      await dashboardStorage.createDashboard(formData);
      setIsCreateModalOpen(false);
      resetForm();
      await loadDashboards();
      Alert.alert('Success', 'Dashboard created successfully');
    } catch (error) {
      Alert.alert('Error', 'Failed to create dashboard');
    }
  };

  const handleEditDashboard = async () => {
    if (!selectedDashboard || !formData.name.trim()) {
      Alert.alert('Error', 'Please enter a dashboard name');
      return;
    }

    try {
      await dashboardStorage.updateDashboard(selectedDashboard.id, formData);
      setIsEditModalOpen(false);
      setSelectedDashboard(null);
      resetForm();
      await loadDashboards();
      Alert.alert('Success', 'Dashboard updated successfully');
    } catch (error) {
      Alert.alert('Error', 'Failed to update dashboard');
    }
  };

  const handleDeleteDashboard = async (dashboard: Dashboard) => {
    Alert.alert(
      'Delete Dashboard',
      `Are you sure you want to delete "${dashboard.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await dashboardStorage.deleteDashboard(dashboard.id);
              await loadDashboards();
              Alert.alert('Success', 'Dashboard deleted successfully');
            } catch (error) {
              Alert.alert('Error', 'Failed to delete dashboard');
            }
          },
        },
      ]
    );
  };

  const handleDuplicateDashboard = async (dashboard: Dashboard) => {
    try {
      await dashboardStorage.duplicateDashboard(dashboard.id);
      await loadDashboards();
      Alert.alert('Success', 'Dashboard duplicated successfully');
    } catch (error) {
      Alert.alert('Error', 'Failed to duplicate dashboard');
    }
  };

  const openEditDialog = (dashboard: Dashboard) => {
    setSelectedDashboard(dashboard);
    setFormData({
      name: dashboard.name,
      description: dashboard.description || '',
      icon: dashboard.icon || 'home',
      layout: dashboard.layout,
    });
    setIsEditModalOpen(true);
  };

  const getIconName = (iconValue?: string): any => {
    const icon = ICON_OPTIONS.find(opt => opt.value === iconValue);
    return icon?.icon || 'home-outline';
  };

  if (loading) {
    return (
      <ThemedView style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <ThemedText style={styles.loadingText}>Loading dashboards...</ThemedText>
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
          <View>
            <ThemedText type="title" style={styles.headerTitle}>Dashboards</ThemedText>
            <ThemedText style={styles.headerSubtitle}>
              Create and manage custom dashboards with widgets
            </ThemedText>
            {stats.totalDashboards > 0 && (
              <View style={styles.statsContainer}>
                <ThemedText style={styles.statsText}>
                  {stats.totalDashboards} dashboard{stats.totalDashboards !== 1 ? 's' : ''}
                </ThemedText>
                <ThemedText style={styles.statsText}> • </ThemedText>
                <ThemedText style={styles.statsText}>
                  {stats.totalWidgets} widget{stats.totalWidgets !== 1 ? 's' : ''}
                </ThemedText>
              </View>
            )}
          </View>
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => {
              resetForm();
              setIsCreateModalOpen(true);
            }}
          >
            <Ionicons name="add" size={28} color="#fff" />
          </TouchableOpacity>
        </View>

        {/* Dashboard List */}
        {dashboards.length === 0 ? (
          <View style={[styles.emptyStateCard, { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5' }]}>
            <Ionicons name="albums-outline" size={64} color="#999" />
            <ThemedText style={styles.emptyText}>No Dashboards Yet</ThemedText>
            <ThemedText style={styles.emptySubtext}>
              Create your first dashboard to start organizing your home automation widgets
            </ThemedText>
            <TouchableOpacity
              style={styles.createFirstButton}
              onPress={() => {
                resetForm();
                setIsCreateModalOpen(true);
              }}
            >
              <Ionicons name="add-circle-outline" size={20} color="#fff" />
              <ThemedText style={styles.createFirstButtonText}>Create Your First Dashboard</ThemedText>
            </TouchableOpacity>
          </View>
         ) : (
           <View style={styles.dashboardGrid}>
             {dashboards.map((dashboard) => (
               <TouchableOpacity
                 key={dashboard.id}
                 style={[styles.dashboardCard, { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5' }]}
                 activeOpacity={0.7}
                 onPress={() => {
                   console.log('Navigating to dashboard:', dashboard.id);
                   router.push(`/dashboard/${dashboard.id}` as Href);
                 }}
               >
                   <View style={styles.cardHeader}>
                  <View style={styles.cardIcon}>
                    <Ionicons name={getIconName(dashboard.icon)} size={24} color="#007AFF" />
                  </View>
                  <View style={styles.cardTitleContainer}>
                    <ThemedText type="defaultSemiBold" style={styles.cardTitle} numberOfLines={1}>
                      {dashboard.name}
                    </ThemedText>
                    <ThemedText style={styles.cardWidgetCount}>
                      {dashboard.widgets.length} widgets
                    </ThemedText>
                  </View>
                  <View style={styles.cardBadge}>
                    <ThemedText style={styles.cardBadgeText}>
                      {dashboard.layout.columns}×{dashboard.layout.rows}
                    </ThemedText>
                  </View>
                </View>

                {dashboard.description && (
                  <ThemedText style={styles.cardDescription} numberOfLines={2}>
                    {dashboard.description}
                  </ThemedText>
                )}

                <View style={styles.cardFooter}>
                  <ThemedText style={styles.cardDate}>
                    Updated: {new Date(dashboard.updated_at).toLocaleDateString()}
                  </ThemedText>
                  <View style={styles.cardActions}>
                    <TouchableOpacity
                      style={styles.cardActionButton}
                      onPress={(e) => {
                        e.stopPropagation();
                        openEditDialog(dashboard);
                      }}
                    >
                      <Ionicons name="create-outline" size={20} color="#007AFF" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.cardActionButton}
                      onPress={(e) => {
                        e.stopPropagation();
                        handleDuplicateDashboard(dashboard);
                      }}
                    >
                      <Ionicons name="copy-outline" size={20} color="#007AFF" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.cardActionButton}
                      onPress={(e) => {
                        e.stopPropagation();
                        handleDeleteDashboard(dashboard);
                      }}
                    >
                      <Ionicons name="trash-outline" size={20} color="#FF453A" />
                    </TouchableOpacity>
                   </View>
                 </View>
               </TouchableOpacity>
             ))}
           </View>
         )}
       </ScrollView>

      {/* Create Dashboard Modal */}
      <Modal
        visible={isCreateModalOpen}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setIsCreateModalOpen(false)}
      >
        <ThemedView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <ThemedText type="subtitle" style={styles.modalTitle}>Create New Dashboard</ThemedText>
            <TouchableOpacity onPress={() => setIsCreateModalOpen(false)}>
              <Ionicons name="close" size={28} color={colorScheme === 'dark' ? '#fff' : '#000'} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            <View style={styles.formGroup}>
              <ThemedText style={styles.formLabel}>Name *</ThemedText>
              <TextInput
                style={[
                  styles.formInput,
                  {
                    backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
                    color: colorScheme === 'dark' ? '#fff' : '#000',
                  },
                ]}
                value={formData.name}
                onChangeText={(text) => setFormData({ ...formData, name: text })}
                placeholder="Dashboard name"
                placeholderTextColor="#999"
              />
            </View>

            <View style={styles.formGroup}>
              <ThemedText style={styles.formLabel}>Description</ThemedText>
              <TextInput
                style={[
                  styles.formInput,
                  styles.formTextArea,
                  {
                    backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
                    color: colorScheme === 'dark' ? '#fff' : '#000',
                  },
                ]}
                value={formData.description}
                onChangeText={(text) => setFormData({ ...formData, description: text })}
                placeholder="Dashboard description (optional)"
                placeholderTextColor="#999"
                multiline
                numberOfLines={3}
              />
            </View>

            <View style={styles.formGroup}>
              <ThemedText style={styles.formLabel}>Icon</ThemedText>
              <View style={styles.iconGrid}>
                {ICON_OPTIONS.map((option) => (
                  <TouchableOpacity
                    key={option.value}
                    style={[
                      styles.iconOption,
                      {
                        backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
                        borderColor: formData.icon === option.value ? '#007AFF' : 'transparent',
                      },
                    ]}
                    onPress={() => setFormData({ ...formData, icon: option.value })}
                  >
                    <Ionicons name={option.icon as any} size={24} color={formData.icon === option.value ? '#007AFF' : '#999'} />
                    <ThemedText style={styles.iconOptionLabel}>{option.label}</ThemedText>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.layoutGroup}>
              <View style={styles.layoutInput}>
                <ThemedText style={styles.formLabel}>Columns</ThemedText>
                <TextInput
                  style={[
                    styles.formInput,
                    {
                      backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
                      color: colorScheme === 'dark' ? '#fff' : '#000',
                    },
                  ]}
                  value={String(formData.layout?.columns || 2)}
                  onChangeText={(text) =>
                    setFormData({ ...formData, layout: { ...formData.layout!, columns: parseInt(text) || 2 } })
                  }
                  keyboardType="number-pad"
                />
              </View>
              <View style={styles.layoutInput}>
                <ThemedText style={styles.formLabel}>Rows</ThemedText>
                <TextInput
                  style={[
                    styles.formInput,
                    {
                      backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
                      color: colorScheme === 'dark' ? '#fff' : '#000',
                    },
                  ]}
                  value={String(formData.layout?.rows || 4)}
                  onChangeText={(text) =>
                    setFormData({ ...formData, layout: { ...formData.layout!, rows: parseInt(text) || 4 } })
                  }
                  keyboardType="number-pad"
                />
              </View>
              <View style={styles.layoutInput}>
                <ThemedText style={styles.formLabel}>Gap (px)</ThemedText>
                <TextInput
                  style={[
                    styles.formInput,
                    {
                      backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
                      color: colorScheme === 'dark' ? '#fff' : '#000',
                    },
                  ]}
                  value={String(formData.layout?.gap || 12)}
                  onChangeText={(text) =>
                    setFormData({ ...formData, layout: { ...formData.layout!, gap: parseInt(text) || 12 } })
                  }
                  keyboardType="number-pad"
                />
              </View>
            </View>
          </ScrollView>

          <View style={styles.modalActions}>
            <TouchableOpacity
              style={[styles.modalButton, styles.modalButtonCancel]}
              onPress={() => setIsCreateModalOpen(false)}
            >
              <ThemedText style={styles.modalButtonText}>Cancel</ThemedText>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.modalButton, styles.modalButtonPrimary]}
              onPress={handleCreateDashboard}
              disabled={!formData.name.trim()}
            >
              <ThemedText style={styles.modalButtonTextPrimary}>Create Dashboard</ThemedText>
            </TouchableOpacity>
          </View>
        </ThemedView>
      </Modal>

      {/* Edit Dashboard Modal */}
      <Modal
        visible={isEditModalOpen}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setIsEditModalOpen(false)}
      >
        <ThemedView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <ThemedText type="subtitle" style={styles.modalTitle}>Edit Dashboard</ThemedText>
            <TouchableOpacity onPress={() => setIsEditModalOpen(false)}>
              <Ionicons name="close" size={28} color={colorScheme === 'dark' ? '#fff' : '#000'} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            <View style={styles.formGroup}>
              <ThemedText style={styles.formLabel}>Name *</ThemedText>
              <TextInput
                style={[
                  styles.formInput,
                  {
                    backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
                    color: colorScheme === 'dark' ? '#fff' : '#000',
                  },
                ]}
                value={formData.name}
                onChangeText={(text) => setFormData({ ...formData, name: text })}
                placeholder="Dashboard name"
                placeholderTextColor="#999"
              />
            </View>

            <View style={styles.formGroup}>
              <ThemedText style={styles.formLabel}>Description</ThemedText>
              <TextInput
                style={[
                  styles.formInput,
                  styles.formTextArea,
                  {
                    backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
                    color: colorScheme === 'dark' ? '#fff' : '#000',
                  },
                ]}
                value={formData.description}
                onChangeText={(text) => setFormData({ ...formData, description: text })}
                placeholder="Dashboard description (optional)"
                placeholderTextColor="#999"
                multiline
                numberOfLines={3}
              />
            </View>

            <View style={styles.formGroup}>
              <ThemedText style={styles.formLabel}>Icon</ThemedText>
              <View style={styles.iconGrid}>
                {ICON_OPTIONS.map((option) => (
                  <TouchableOpacity
                    key={option.value}
                    style={[
                      styles.iconOption,
                      {
                        backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
                        borderColor: formData.icon === option.value ? '#007AFF' : 'transparent',
                      },
                    ]}
                    onPress={() => setFormData({ ...formData, icon: option.value })}
                  >
                    <Ionicons name={option.icon as any} size={24} color={formData.icon === option.value ? '#007AFF' : '#999'} />
                    <ThemedText style={styles.iconOptionLabel}>{option.label}</ThemedText>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.layoutGroup}>
              <View style={styles.layoutInput}>
                <ThemedText style={styles.formLabel}>Columns</ThemedText>
                <TextInput
                  style={[
                    styles.formInput,
                    {
                      backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
                      color: colorScheme === 'dark' ? '#fff' : '#000',
                    },
                  ]}
                  value={String(formData.layout?.columns || 2)}
                  onChangeText={(text) =>
                    setFormData({ ...formData, layout: { ...formData.layout!, columns: parseInt(text) || 2 } })
                  }
                  keyboardType="number-pad"
                />
              </View>
              <View style={styles.layoutInput}>
                <ThemedText style={styles.formLabel}>Rows</ThemedText>
                <TextInput
                  style={[
                    styles.formInput,
                    {
                      backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
                      color: colorScheme === 'dark' ? '#fff' : '#000',
                    },
                  ]}
                  value={String(formData.layout?.rows || 4)}
                  onChangeText={(text) =>
                    setFormData({ ...formData, layout: { ...formData.layout!, rows: parseInt(text) || 4 } })
                  }
                  keyboardType="number-pad"
                />
              </View>
              <View style={styles.layoutInput}>
                <ThemedText style={styles.formLabel}>Gap (px)</ThemedText>
                <TextInput
                  style={[
                    styles.formInput,
                    {
                      backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
                      color: colorScheme === 'dark' ? '#fff' : '#000',
                    },
                  ]}
                  value={String(formData.layout?.gap || 12)}
                  onChangeText={(text) =>
                    setFormData({ ...formData, layout: { ...formData.layout!, gap: parseInt(text) || 12 } })
                  }
                  keyboardType="number-pad"
                />
              </View>
            </View>
          </ScrollView>

          <View style={styles.modalActions}>
            <TouchableOpacity
              style={[styles.modalButton, styles.modalButtonCancel]}
              onPress={() => setIsEditModalOpen(false)}
            >
              <ThemedText style={styles.modalButtonText}>Cancel</ThemedText>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.modalButton, styles.modalButtonPrimary]}
              onPress={handleEditDashboard}
              disabled={!formData.name.trim()}
            >
              <ThemedText style={styles.modalButtonTextPrimary}>Update Dashboard</ThemedText>
            </TouchableOpacity>
          </View>
        </ThemedView>
      </Modal>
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: 16,
    paddingBottom: 24,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
  },
  headerSubtitle: {
    fontSize: 14,
    opacity: 0.6,
    marginTop: 4,
  },
  statsContainer: {
    flexDirection: 'row',
    marginTop: 8,
  },
  statsText: {
    fontSize: 12,
    opacity: 0.6,
  },
  addButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#007AFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  emptyStateCard: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
    paddingHorizontal: 32,
    borderRadius: 16,
    marginHorizontal: 16,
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
  createFirstButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#007AFF',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 24,
  },
  createFirstButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  dashboardGrid: {
    paddingHorizontal: 16,
    paddingBottom: 24,
    gap: 12,
  },
  dashboardCard: {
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
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 12,
  },
  cardIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#007AFF20',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitleContainer: {
    flex: 1,
    minWidth: 0,
  },
  cardTitle: {
    fontSize: 16,
  },
  cardWidgetCount: {
    fontSize: 12,
    opacity: 0.6,
    marginTop: 2,
  },
  cardBadge: {
    backgroundColor: '#8E8E9320',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  cardBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    opacity: 0.8,
  },
  cardDescription: {
    fontSize: 14,
    opacity: 0.7,
    marginBottom: 12,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#8E8E9320',
  },
  cardDate: {
    fontSize: 11,
    opacity: 0.5,
  },
  cardActions: {
    flexDirection: 'row',
    gap: 12,
  },
  cardActionButton: {
    padding: 4,
  },
  // Modal styles
  modalContainer: {
    flex: 1,
    paddingTop: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#8E8E9320',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '600',
  },
  modalContent: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  formGroup: {
    marginBottom: 20,
  },
  formLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  formInput: {
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
  },
  formTextArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  iconGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  iconOption: {
    width: '30%',
    aspectRatio: 1,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    gap: 4,
  },
  iconOptionLabel: {
    fontSize: 10,
    opacity: 0.7,
  },
  layoutGroup: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  layoutInput: {
    flex: 1,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#8E8E9320',
  },
  modalButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalButtonCancel: {
    backgroundColor: '#8E8E9320',
  },
  modalButtonPrimary: {
    backgroundColor: '#007AFF',
  },
  modalButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  modalButtonTextPrimary: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
});

