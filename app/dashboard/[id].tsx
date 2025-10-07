import { IconPickerModal } from '@/components/IconPickerModal';
import { MultiDeviceActionConfigModal } from '@/components/MultiDeviceActionConfigModal';
import { SliderDeviceConfigModal } from '@/components/SliderDeviceConfigModal';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { WidgetConfigModal } from '@/components/WidgetConfigModal';
import {
  ChartWidget,
  ClockWidget,
  DeviceActionWidget,
  MultiDeviceActionWidget,
  SceneTriggerWidget,
  SensorValueWidget,
  SliderControlWidget,
  SystemInfoWidget,
  TextWidget,
} from '@/components/widgets';
import { useAuth } from '@/contexts/AuthContext';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { dashboardStorage } from '@/services/dashboardStorage';
import type { Dashboard, Widget, WidgetConfig } from '@/types/dashboard';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { GestureHandlerRootView, LongPressGestureHandler, PanGestureHandler, State } from 'react-native-gesture-handler';

const WIDGET_TYPES = [
  { value: 'sensor-value', label: 'Sensor Value', icon: 'speedometer-outline' },
  { value: 'sensor-chart', label: 'Sensor Chart', icon: 'stats-chart-outline' },
  { value: 'device-action', label: 'Device Action', icon: 'flash-outline' },
  { value: 'multi-device-action', label: 'Multi Actions', icon: 'git-network-outline' },
  { value: 'slider-control', label: 'Slider Control', icon: 'options-outline' },
  { value: 'scene-trigger', label: 'Scene Trigger', icon: 'play-circle-outline' },
  { value: 'system-info', label: 'System Info', icon: 'information-circle-outline' },
  { value: 'clock', label: 'Clock', icon: 'time-outline' },
  { value: 'text', label: 'Text', icon: 'text-outline' },
];

export default function DashboardViewScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const colorScheme = useColorScheme();
  const { api } = useAuth();
  const [dashboards, setDashboards] = useState<Dashboard[]>([]);
  const [currentDashboardIndex, setCurrentDashboardIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isAddWidgetOpen, setIsAddWidgetOpen] = useState(false);
  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);
  const [isMultiActionConfigOpen, setIsMultiActionConfigOpen] = useState(false);
  const [isSliderConfigOpen, setIsSliderConfigOpen] = useState(false);
  const [editingWidgetId, setEditingWidgetId] = useState<string | null>(null);
  const [isDashboardSelectorOpen, setIsDashboardSelectorOpen] = useState(false);
  const [widgetActionsMenuOpen, setWidgetActionsMenuOpen] = useState(false);
  const [selectedWidgetForActions, setSelectedWidgetForActions] = useState<Widget | null>(null);
  const [isIconPickerOpen, setIsIconPickerOpen] = useState(false);
  const [iconPickerForActionId, setIconPickerForActionId] = useState<string | null>(null);
  const scrollViewRef = useRef<ScrollView>(null);

  // Widget form state
  const [widgetFormData, setWidgetFormData] = useState<Partial<Widget>>({
    type: 'text',
    title: '',
    config: {},
    size: { width: 1, height: 1 },
  });

  const dashboard = dashboards[currentDashboardIndex] || null;

  useEffect(() => {
    loadAllDashboards();
  }, []);

  useEffect(() => {
    // Update current index when ID changes
    if (id && dashboards.length > 0) {
      const index = dashboards.findIndex(d => d.id === id);
      if (index !== -1) {
        setCurrentDashboardIndex(index);
      }
    }
  }, [id, dashboards]);

  const loadAllDashboards = async (isRefreshing = false) => {
    try {
      if (!isRefreshing) setLoading(true);
      
      console.log('[Dashboard] Loading all dashboards, current ID:', id);
      const allDashboards = await dashboardStorage.getDashboards();
      console.log('[Dashboard] Loaded dashboards:', allDashboards.length, 'dashboards');
      
      if (allDashboards.length === 0) {
        console.warn('[Dashboard] No dashboards found in storage');
        setLoading(false);
        setRefreshing(false);
        Alert.alert('No Dashboards', 'No dashboards found. Please create one first.');
        router.back();
        return;
      }

      setDashboards(allDashboards);
      
      // Find and set current dashboard index
      if (id) {
        const index = allDashboards.findIndex((d: Dashboard) => d.id === id);
        console.log('[Dashboard] Looking for ID:', id, 'Found at index:', index);
        
        if (index !== -1) {
          setCurrentDashboardIndex(index);
        } else {
          console.warn('[Dashboard] Dashboard not found, showing first dashboard');
          setCurrentDashboardIndex(0);
          // Update URL to reflect the actual dashboard being shown
          router.setParams({ id: allDashboards[0].id });
        }
      } else {
        console.log('[Dashboard] No ID provided, showing first dashboard');
        setCurrentDashboardIndex(0);
        router.setParams({ id: allDashboards[0].id });
      }
    } catch (error) {
      console.error('[Dashboard] Error loading dashboards:', error);
      Alert.alert('Error', 'Failed to load dashboards');
      router.back();
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadAllDashboards(true);
  };

  const handleDashboardChange = (index: number) => {
    if (index >= 0 && index < dashboards.length) {
      setCurrentDashboardIndex(index);
      setIsDashboardSelectorOpen(false);
      // Update URL without navigation
      router.setParams({ id: dashboards[index].id });
    }
  };

  const handleDashboardSwipe = (event: any) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const screenWidth = Dimensions.get('window').width;
    const newIndex = Math.round(offsetX / screenWidth);
    if (newIndex !== currentDashboardIndex && newIndex >= 0 && newIndex < dashboards.length) {
      setCurrentDashboardIndex(newIndex);
      router.setParams({ id: dashboards[newIndex].id });
    }
  };

  const handleSwipeGesture = (event: any) => {
    if (event.nativeEvent.state === State.END) {
      const { translationX, velocityX } = event.nativeEvent;
      const swipeThreshold = 50;
      const velocityThreshold = 500;

      // Swipe left (next dashboard)
      if ((translationX < -swipeThreshold || velocityX < -velocityThreshold) && currentDashboardIndex < dashboards.length - 1) {
        handleDashboardChange(currentDashboardIndex + 1);
      }
      // Swipe right (previous dashboard)
      else if ((translationX > swipeThreshold || velocityX > velocityThreshold) && currentDashboardIndex > 0) {
        handleDashboardChange(currentDashboardIndex - 1);
      }
    }
  };

  const updateCurrentDashboard = (updatedDashboard: Dashboard) => {
    // Update the dashboard in the dashboards array
    const newDashboards = [...dashboards];
    newDashboards[currentDashboardIndex] = updatedDashboard;
    setDashboards(newDashboards);
  };

  const handleContinueToConfig = () => {
    if (!widgetFormData.title?.trim()) {
      Alert.alert('Error', 'Please enter a widget title');
      return;
    }

    // Close type selection modal and open config modal
    setIsAddWidgetOpen(false);
    setIsConfigModalOpen(true);
  };

  const handleSaveWidgetConfig = async (config: WidgetConfig, title?: string, size?: { width: number; height: number }) => {
    if (!dashboard) return;

    try {
      if (editingWidgetId) {
        // Edit existing widget
        const updatedWidgets = dashboard.widgets.map(w =>
          w.id === editingWidgetId
            ? {
                ...w,
                title: title || widgetFormData.title!,
                size: size || widgetFormData.size || w.size,
                config,
              }
            : w
        );

        const updatedDashboard = await dashboardStorage.updateDashboard(dashboard.id, {
          widgets: updatedWidgets,
        });

        if (updatedDashboard) {
          updateCurrentDashboard(updatedDashboard);
        }

        setIsConfigModalOpen(false);
        resetWidgetForm();
        setEditingWidgetId(null);
        Alert.alert('Success', 'Widget updated successfully');
      } else {
        // Add new widget
        const position = calculateNextPosition(dashboard.widgets, dashboard.layout);
        const newWidget: Widget = {
          id: generateId(),
          type: widgetFormData.type as any,
          title: widgetFormData.title!,
          position,
          size: widgetFormData.size || { width: 1, height: 1 },
          config,
        };

        const updatedDashboard = await dashboardStorage.updateDashboard(dashboard.id, {
          widgets: [...dashboard.widgets, newWidget],
        });

        if (updatedDashboard) {
          updateCurrentDashboard(updatedDashboard);
        }

        setIsConfigModalOpen(false);
        resetWidgetForm();
        Alert.alert('Success', 'Widget added successfully');
      }
    } catch (error) {
      Alert.alert('Error', editingWidgetId ? 'Failed to update widget' : 'Failed to add widget');
    }
  };

  const handleEditWidget = (widgetId: string) => {
    if (!dashboard) return;

    const widget = dashboard.widgets.find(w => w.id === widgetId);
    if (!widget) return;

    // Set form data with existing widget values
    setWidgetFormData({
      type: widget.type,
      title: widget.title,
      config: widget.config,
      size: widget.size,
    });
    setEditingWidgetId(widgetId);
    setIsConfigModalOpen(true);
  };

  const handleDeleteWidget = async (widgetId: string) => {
    if (!dashboard) return;

    Alert.alert('Delete Widget', 'Are you sure you want to delete this widget?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            const updatedWidgets = dashboard.widgets.filter(w => w.id !== widgetId);
            const updatedDashboard = await dashboardStorage.updateDashboard(dashboard.id, {
              widgets: updatedWidgets,
            });

            if (updatedDashboard) {
              updateCurrentDashboard(updatedDashboard);
            }

            Alert.alert('Success', 'Widget deleted successfully');
          } catch (error) {
            Alert.alert('Error', 'Failed to delete widget');
          }
        },
      },
    ]);
  };

  const handleMoveWidget = async (widgetId: string, direction: 'up' | 'down') => {
    if (!dashboard) return;

    const currentIndex = dashboard.widgets.findIndex((w) => w.id === widgetId);
    if (currentIndex === -1) return;

    // Check if move is possible
    if ((direction === 'up' && currentIndex === 0) || (direction === 'down' && currentIndex === dashboard.widgets.length - 1)) {
      return;
    }

    // Create a copy of widgets array
    const updatedWidgets = [...dashboard.widgets];
    
    // Swap widgets
    const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    [updatedWidgets[currentIndex], updatedWidgets[targetIndex]] = [updatedWidgets[targetIndex], updatedWidgets[currentIndex]];

    const updatedDashboard = await dashboardStorage.updateDashboard(dashboard.id, {
      widgets: updatedWidgets,
    });

    if (updatedDashboard) {
      updateCurrentDashboard(updatedDashboard);
    }
  };

  const handleDuplicateWidget = async (widgetId: string) => {
    if (!dashboard) return;

    const widgetToDuplicate = dashboard.widgets.find(w => w.id === widgetId);
    if (!widgetToDuplicate) return;

    try {
      // Create a duplicate with a new ID and modified title
      const duplicatedWidget: Widget = {
        ...widgetToDuplicate,
        id: generateId(),
        title: `${widgetToDuplicate.title} (Copy)`,
        // Deep copy the config to avoid reference issues
        config: JSON.parse(JSON.stringify(widgetToDuplicate.config)),
      };

      // Insert the duplicate right after the original
      const originalIndex = dashboard.widgets.findIndex(w => w.id === widgetId);
      const updatedWidgets = [...dashboard.widgets];
      updatedWidgets.splice(originalIndex + 1, 0, duplicatedWidget);

      const updatedDashboard = await dashboardStorage.updateDashboard(dashboard.id, {
        widgets: updatedWidgets,
      });

      if (updatedDashboard) {
        updateCurrentDashboard(updatedDashboard);
        Alert.alert('Success', 'Widget duplicated successfully');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to duplicate widget');
    }
  };

  const handleWidgetLongPress = (widget: Widget) => {
    setSelectedWidgetForActions(widget);
    setWidgetActionsMenuOpen(true);
  };

  const handleWidgetAction = async (action: 'edit' | 'duplicate' | 'moveUp' | 'moveDown' | 'delete') => {
    if (!selectedWidgetForActions) return;

    setWidgetActionsMenuOpen(false);

    switch (action) {
      case 'edit':
        handleEditWidget(selectedWidgetForActions.id);
        break;
      case 'duplicate':
        await handleDuplicateWidget(selectedWidgetForActions.id);
        break;
      case 'moveUp':
        await handleMoveWidget(selectedWidgetForActions.id, 'up');
        break;
      case 'moveDown':
        await handleMoveWidget(selectedWidgetForActions.id, 'down');
        break;
      case 'delete':
        await handleDeleteWidget(selectedWidgetForActions.id);
        break;
    }

    setSelectedWidgetForActions(null);
  };

  const calculateNextPosition = (widgets: Widget[], layout: { columns: number; rows: number }) => {
    if (widgets.length === 0) {
      return { x: 0, y: 0 };
    }

    // Find the next available position
    const maxY = Math.max(...widgets.map(w => w.position.y + w.size.height), 0);
    return { x: 0, y: maxY };
  };

  const resetWidgetForm = () => {
    setWidgetFormData({
      type: 'text',
      title: '',
      config: {},
      size: { width: 1, height: 1 },
    });
    setEditingWidgetId(null);
  };

  const generateId = (): string => {
    return `widget_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  };

  const renderWidgetContent = (widget: Widget) => {
    switch (widget.type) {
      case 'sensor-value':
        return <SensorValueWidget config={widget.config} title={widget.title} />;
      case 'sensor-chart':
        return <ChartWidget config={widget.config} title={widget.title} />;
      case 'device-action':
        return <DeviceActionWidget config={widget.config} title={widget.title} />;
      case 'multi-device-action':
        return <MultiDeviceActionWidget config={widget.config} title={widget.title} />;
      case 'scene-trigger':
        return <SceneTriggerWidget config={widget.config} title={widget.title} />;
      case 'slider-control':
        return <SliderControlWidget config={widget.config} title={widget.title} />;
      case 'system-info':
        return <SystemInfoWidget config={widget.config} title={widget.title} />;
      case 'clock':
        return <ClockWidget config={widget.config} title={widget.title} />;
      case 'text':
        return <TextWidget config={widget.config} title={widget.title} />;
      default:
        return (
          <View style={styles.widgetContent}>
            <Ionicons name="warning-outline" size={24} color="#FF453A" />
            <ThemedText style={styles.errorText}>Unknown widget type</ThemedText>
          </View>
        );
    }
  };

  const calculateWidgetDimensions = (widget: Widget) => {
    const screenWidth = Dimensions.get('window').width;
    const padding = 24; // 12px on each side
    const totalGapWidth = (dashboard!.layout.columns - 1) * dashboard!.layout.gap;
    const availableWidth = screenWidth - padding - totalGapWidth;
    const cellWidth = availableWidth / dashboard!.layout.columns;
    const cellHeight = 110; // Base height per cell (reduced for more compact look)

    return {
      width: widget.size.width * cellWidth + (widget.size.width - 1) * dashboard!.layout.gap,
      height: widget.size.height * cellHeight + (widget.size.height - 1) * dashboard!.layout.gap,
    };
  };

  const handleWidgetLongPressGesture = (widget: Widget) => (event: any) => {
    if (event.nativeEvent.state === State.ACTIVE) {
      handleWidgetLongPress(widget);
    }
  };

  const renderWidget = (widget: Widget, index: number) => {
    const dimensions = calculateWidgetDimensions(widget);
    
    return (
      <LongPressGestureHandler
        key={widget.id}
        onHandlerStateChange={handleWidgetLongPressGesture(widget)}
        minDurationMs={500}
        maxDist={10}
      >
        <View
          style={[
            styles.widgetCard,
            {
              backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5',
              width: dimensions.width,
              height: dimensions.height,
            },
          ]}
        >
          {renderWidgetContent(widget)}
        </View>
      </LongPressGestureHandler>
    );
  };

  if (loading) {
    return (
      <GestureHandlerRootView style={{ flex: 1 }}>
        <ThemedView style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <ThemedText style={styles.loadingText}>Loading dashboard...</ThemedText>
        </ThemedView>
      </GestureHandlerRootView>
    );
  }

  if (!dashboard && !loading && dashboards.length === 0) {
    return (
      <GestureHandlerRootView style={{ flex: 1 }}>
        <ThemedView style={styles.centerContainer}>
          <Ionicons name="alert-circle-outline" size={64} color="#999" />
          <ThemedText style={styles.notFoundText}>No dashboards found</ThemedText>
          <ThemedText style={{ marginTop: 8, fontSize: 14, opacity: 0.6, textAlign: 'center', paddingHorizontal: 32 }}>
            Create your first dashboard from the dashboards page
          </ThemedText>
          <TouchableOpacity style={styles.notFoundBackButton} onPress={() => router.back()}>
            <ThemedText style={styles.notFoundBackButtonText}>Go Back</ThemedText>
          </TouchableOpacity>
        </ThemedView>
      </GestureHandlerRootView>
    );
  }

  // Extra safety check
  if (!dashboard) {
    return (
      <GestureHandlerRootView style={{ flex: 1 }}>
        <ThemedView style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <ThemedText style={styles.loadingText}>Loading dashboard...</ThemedText>
        </ThemedView>
      </GestureHandlerRootView>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemedView style={styles.container}>
        {/* Compact Header */}
        <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="chevron-back" size={28} color="#007AFF" />
        </TouchableOpacity>
        <TouchableOpacity 
          style={styles.headerCenter}
          onPress={() => setIsDashboardSelectorOpen(true)}
          activeOpacity={0.7}
        >
          <ThemedText type="title" style={styles.headerTitle} numberOfLines={1}>
            {dashboard.name}
          </ThemedText>
          <Ionicons 
            name="chevron-down" 
            size={18} 
            color={colorScheme === 'dark' ? '#fff' : '#000'} 
            style={{ opacity: 0.6, marginLeft: 4 }} 
          />
        </TouchableOpacity>
        <TouchableOpacity onPress={onRefresh} style={styles.refreshButton}>
          <Ionicons name="refresh-outline" size={24} color="#007AFF" />
        </TouchableOpacity>
      </View>

      <PanGestureHandler
        onHandlerStateChange={handleSwipeGesture}
        activeOffsetX={[-20, 20]}
        failOffsetY={[-10, 10]}
        enabled={dashboards.length > 1}
      >
        <View style={{ flex: 1 }}>
          <ScrollView
            ref={scrollViewRef}
            style={styles.scrollView}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          >
            {/* Dashboard Content */}
            {dashboard.widgets.length === 0 ? (
          <View style={[styles.emptyStateCard, { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5' }]}>
            <Ionicons name="cube-outline" size={64} color="#999" />
            <ThemedText style={styles.emptyText}>No Widgets Yet</ThemedText>
            <ThemedText style={styles.emptySubtext}>
              Tap the + button to add widgets to your dashboard and start monitoring your devices
            </ThemedText>
            <TouchableOpacity
              style={styles.emptyButton}
              onPress={() => setIsAddWidgetOpen(true)}
            >
              <Ionicons name="add-circle-outline" size={20} color="#fff" />
              <ThemedText style={styles.emptyButtonText}>
                Add Your First Widget
              </ThemedText>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.widgetsContainer}>
            <View style={[styles.widgetsGrid, { gap: dashboard.layout.gap }]}>
              {dashboard.widgets.map((widget, index) => renderWidget(widget, index))}
            </View>
          </View>
        )}
          </ScrollView>
        </View>
      </PanGestureHandler>

      {/* Floating Add Widget Button */}
      <TouchableOpacity style={styles.floatingAddButton} onPress={() => setIsAddWidgetOpen(true)}>
        <Ionicons name="add" size={28} color="#fff" />
      </TouchableOpacity>

      {/* Add Widget Modal */}
      <Modal
        visible={isAddWidgetOpen}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setIsAddWidgetOpen(false)}
      >
        <ThemedView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <ThemedText type="subtitle" style={styles.modalTitle}>
              Add Widget
            </ThemedText>
            <TouchableOpacity onPress={() => setIsAddWidgetOpen(false)}>
              <Ionicons name="close" size={28} color={colorScheme === 'dark' ? '#fff' : '#000'} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            <View style={styles.formGroup}>
              <ThemedText style={styles.formLabel}>Title *</ThemedText>
              <TextInput
                style={[
                  styles.formInput,
                  {
                    backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
                    color: colorScheme === 'dark' ? '#fff' : '#000',
                  },
                ]}
                value={widgetFormData.title}
                onChangeText={(text) => setWidgetFormData({ ...widgetFormData, title: text })}
                placeholder="Widget title"
                placeholderTextColor="#999"
              />
            </View>

            <View style={styles.formGroup}>
              <ThemedText style={styles.formLabel}>Type</ThemedText>
              <View style={styles.typeGrid}>
                {WIDGET_TYPES.map((type) => (
                  <TouchableOpacity
                    key={type.value}
                    style={[
                      styles.typeOption,
                      {
                        backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
                        borderColor: widgetFormData.type === type.value ? '#007AFF' : 'transparent',
                      },
                    ]}
                    onPress={() => setWidgetFormData({ ...widgetFormData, type: type.value as any })}
                  >
                    <Ionicons name={type.icon as any} size={24} color={widgetFormData.type === type.value ? '#007AFF' : '#999'} />
                    <ThemedText style={styles.typeOptionLabel}>{type.label}</ThemedText>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {widgetFormData.type === 'text' && (
              <View style={styles.formGroup}>
                <ThemedText style={styles.formLabel}>Text Content</ThemedText>
                <TextInput
                  style={[
                    styles.formInput,
                    styles.formTextArea,
                    {
                      backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
                      color: colorScheme === 'dark' ? '#fff' : '#000',
                    },
                  ]}
                  value={widgetFormData.config?.text || ''}
                  onChangeText={(text) =>
                    setWidgetFormData({
                      ...widgetFormData,
                      config: { ...widgetFormData.config, text },
                    })
                  }
                  placeholder="Enter text content"
                  placeholderTextColor="#999"
                  multiline
                  numberOfLines={3}
                />
              </View>
            )}

            {/* Widget Size Selector */}
            <View style={styles.formGroup}>
              <ThemedText style={styles.formLabel}>Widget Size</ThemedText>
              
              {/* Width Selector */}
              <View style={styles.sizeSection}>
                <View style={styles.sizeLabelRow}>
                  <ThemedText style={styles.sizeLabel}>Width</ThemedText>
                  <ThemedText style={styles.sizeValue}>{widgetFormData.size?.width || 1} {(widgetFormData.size?.width || 1) === 1 ? 'column' : 'columns'}</ThemedText>
                </View>
                <View style={styles.sizeButtons}>
                  {[1, 2, 3, 4].map((width) => (
                    <TouchableOpacity
                      key={`width-${width}`}
                      style={[
                        styles.sizeButton,
                        {
                          backgroundColor: (widgetFormData.size?.width || 1) === width
                            ? '#007AFF'
                            : colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
                          borderColor: (widgetFormData.size?.width || 1) === width
                            ? '#007AFF'
                            : colorScheme === 'dark' ? '#3a3a3c' : '#d1d1d6',
                        },
                      ]}
                      onPress={() =>
                        setWidgetFormData({
                          ...widgetFormData,
                          size: { ...widgetFormData.size!, width },
                        })
                      }
                    >
                      <ThemedText
                        style={[
                          styles.sizeButtonText,
                          { color: (widgetFormData.size?.width || 1) === width ? '#fff' : colorScheme === 'dark' ? '#fff' : '#000' },
                        ]}
                      >
                        {width}
                      </ThemedText>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Height Selector */}
              <View style={styles.sizeSection}>
                <View style={styles.sizeLabelRow}>
                  <ThemedText style={styles.sizeLabel}>Height</ThemedText>
                  <ThemedText style={styles.sizeValue}>{widgetFormData.size?.height || 1} {(widgetFormData.size?.height || 1) === 1 ? 'row' : 'rows'}</ThemedText>
                </View>
                <View style={styles.sizeButtons}>
                  {[1, 2, 3, 4].map((height) => (
                    <TouchableOpacity
                      key={`height-${height}`}
                      style={[
                        styles.sizeButton,
                        {
                          backgroundColor: (widgetFormData.size?.height || 1) === height
                            ? '#007AFF'
                            : colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
                          borderColor: (widgetFormData.size?.height || 1) === height
                            ? '#007AFF'
                            : colorScheme === 'dark' ? '#3a3a3c' : '#d1d1d6',
                        },
                      ]}
                      onPress={() =>
                        setWidgetFormData({
                          ...widgetFormData,
                          size: { ...widgetFormData.size!, height },
                        })
                      }
                    >
                      <ThemedText
                        style={[
                          styles.sizeButtonText,
                          { color: (widgetFormData.size?.height || 1) === height ? '#fff' : colorScheme === 'dark' ? '#fff' : '#000' },
                        ]}
                      >
                        {height}
                      </ThemedText>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Visual Preview */}
              <View style={styles.sizePreview}>
                <ThemedText style={styles.sizePreviewLabel}>Preview</ThemedText>
                <View style={styles.sizePreviewGrid}>
                  {Array.from({ length: 4 }).map((_, row) => (
                    <View key={row} style={styles.sizePreviewRow}>
                      {Array.from({ length: 4 }).map((_, col) => (
                        <View
                          key={col}
                          style={[
                            styles.sizePreviewCell,
                            {
                              backgroundColor:
                                row < (widgetFormData.size?.height || 1) &&
                                col < (widgetFormData.size?.width || 1)
                                  ? '#007AFF'
                                  : colorScheme === 'dark' ? '#2c2c2e' : '#e5e5e5',
                            },
                          ]}
                        />
                      ))}
                    </View>
                  ))}
                </View>
              </View>
            </View>
          </ScrollView>

          <View style={styles.modalActions}>
            <TouchableOpacity style={[styles.modalButton, styles.modalButtonCancel]} onPress={() => setIsAddWidgetOpen(false)}>
              <ThemedText style={styles.modalButtonText}>Cancel</ThemedText>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.modalButton, styles.modalButtonPrimary]}
              onPress={handleContinueToConfig}
              disabled={!widgetFormData.title?.trim()}
            >
              <Ionicons name="arrow-forward" size={20} color="#fff" />
              <ThemedText style={styles.modalButtonTextPrimary}>Continue to Configuration</ThemedText>
            </TouchableOpacity>
          </View>
        </ThemedView>
      </Modal>

      {/* Widget Configuration Modal */}
      <WidgetConfigModal
        visible={isConfigModalOpen}
        widgetType={widgetFormData.type as any}
        currentConfig={widgetFormData.config || {}}
        currentTitle={widgetFormData.title}
        currentSize={widgetFormData.size}
        onClose={() => {
          setIsConfigModalOpen(false);
          // Only reopen Add Widget modal if we're not editing
          if (!editingWidgetId) {
            setIsAddWidgetOpen(true);
          }
          resetWidgetForm();
        }}
        onSave={handleSaveWidgetConfig}
        onTitleChange={(newTitle) => {
          setWidgetFormData({ ...widgetFormData, title: newTitle });
        }}
        onSizeChange={(newSize) => {
          setWidgetFormData({ ...widgetFormData, size: newSize });
        }}
        onOpenMultiActionConfig={() => {
          setIsConfigModalOpen(false);
          setIsMultiActionConfigOpen(true);
        }}
        onOpenSliderConfig={() => {
          setIsConfigModalOpen(false);
          setIsSliderConfigOpen(true);
        }}
        onOpenIconPicker={() => {
          console.log('onOpenIconPicker callback called in dashboard!');
          // Close config modal first, then open icon picker
          setIsConfigModalOpen(false);
          setTimeout(() => {
            setIsIconPickerOpen(true);
          }, 300); // Wait for modal close animation
        }}
      />

      {/* Multi Device Action Config Modal */}
      <MultiDeviceActionConfigModal
        visible={isMultiActionConfigOpen}
        currentActions={widgetFormData.config?.groupActions || []}
        onSave={(actions) => {
          // Update widget config with actions
          setWidgetFormData({
            ...widgetFormData,
            config: { ...widgetFormData.config, groupActions: actions },
          });
          setIsMultiActionConfigOpen(false);
          setIsConfigModalOpen(true);
        }}
        onClose={() => {
          setIsMultiActionConfigOpen(false);
          setIsConfigModalOpen(true);
        }}
        onOpenIconPicker={(actionId) => {
          setIconPickerForActionId(actionId);
          setIsMultiActionConfigOpen(false);
          setTimeout(() => {
            setIsIconPickerOpen(true);
          }, 300);
        }}
      />

      {/* Slider Device Config Modal */}
      <SliderDeviceConfigModal
        visible={isSliderConfigOpen}
        currentActions={widgetFormData.config?.sliderDeviceActions || []}
        onSave={(actions) => {
          // Update widget config with slider device actions
          setWidgetFormData({
            ...widgetFormData,
            config: { ...widgetFormData.config, sliderDeviceActions: actions },
          });
          setIsSliderConfigOpen(false);
          setIsConfigModalOpen(true);
        }}
        onClose={() => {
          setIsSliderConfigOpen(false);
          setIsConfigModalOpen(true);
        }}
      />

      {/* Icon Picker Modal */}
      <IconPickerModal
        visible={isIconPickerOpen}
        currentIcon={widgetFormData.config?.displayIcon}
        useIoniconsIcon={widgetFormData.config?.useIoniconsIcon}
        onSelectIcon={(icon) => {
          // Check if we're selecting an icon for a multi-action action
          if (iconPickerForActionId) {
            // Update the specific action's icon
            const updatedActions = (widgetFormData.config?.groupActions || []).map(action =>
              action.id === iconPickerForActionId
                ? { ...action, icon, useIoniconsIcon: true }
                : action
            );
            setWidgetFormData({
              ...widgetFormData,
              config: {
                ...widgetFormData.config,
                groupActions: updatedActions,
              },
            });
            setIconPickerForActionId(null);
            // Reopen multi-action config modal
            setIsIconPickerOpen(false);
            setTimeout(() => {
              setIsMultiActionConfigOpen(true);
            }, 300);
          } else {
            // Update widget's main icon
            setWidgetFormData({
              ...widgetFormData,
              config: {
                ...widgetFormData.config,
                displayIcon: icon,
                useIoniconsIcon: true,
              },
            });
            // Close icon picker and reopen config modal
            setIsIconPickerOpen(false);
            setTimeout(() => {
              setIsConfigModalOpen(true);
            }, 300);
          }
        }}
        onClose={() => {
          setIsIconPickerOpen(false);
          // Reopen appropriate modal when closing without selection
          setTimeout(() => {
            if (iconPickerForActionId) {
              setIconPickerForActionId(null);
              setIsMultiActionConfigOpen(true);
            } else {
              setIsConfigModalOpen(true);
            }
          }, 300);
        }}
      />

      {/* Dashboard Selector Modal */}
      <Modal
        visible={isDashboardSelectorOpen}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setIsDashboardSelectorOpen(false)}
      >
        <ThemedView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <ThemedText type="subtitle" style={styles.modalTitle}>
              Select Dashboard
            </ThemedText>
            <TouchableOpacity onPress={() => setIsDashboardSelectorOpen(false)}>
              <Ionicons name="close" size={28} color={colorScheme === 'dark' ? '#fff' : '#000'} />
            </TouchableOpacity>
          </View>

          <FlatList
            data={dashboards}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.dashboardList}
            renderItem={({ item, index }) => (
              <TouchableOpacity
                style={[
                  styles.dashboardItem,
                  {
                    backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
                    borderColor: index === currentDashboardIndex ? '#007AFF' : 'transparent',
                  },
                ]}
                onPress={() => handleDashboardChange(index)}
              >
                <View style={styles.dashboardItemLeft}>
                  <Ionicons
                    name={item.icon as any || 'grid-outline'}
                    size={24}
                    color={index === currentDashboardIndex ? '#007AFF' : colorScheme === 'dark' ? '#fff' : '#000'}
                  />
                  <View style={styles.dashboardItemInfo}>
                    <ThemedText style={[
                      styles.dashboardItemName,
                      index === currentDashboardIndex && { color: '#007AFF', fontWeight: '600' }
                    ]}>
                      {item.name}
                    </ThemedText>
                    {item.description && (
                      <ThemedText style={styles.dashboardItemDesc} numberOfLines={1}>
                        {item.description}
                      </ThemedText>
                    )}
                    <ThemedText style={styles.dashboardItemCount}>
                      {item.widgets.length} {item.widgets.length === 1 ? 'widget' : 'widgets'}
                    </ThemedText>
                  </View>
                </View>
                {index === currentDashboardIndex && (
                  <Ionicons name="checkmark-circle" size={24} color="#007AFF" />
                )}
              </TouchableOpacity>
            )}
          />
        </ThemedView>
      </Modal>

      {/* Dashboard Page Indicators */}
      {dashboards.length > 1 && (
        <View style={styles.pageIndicators}>
          {dashboards.map((_, index) => (
            <TouchableOpacity
              key={index}
              onPress={() => handleDashboardChange(index)}
              style={[
                styles.pageIndicator,
                {
                  backgroundColor: index === currentDashboardIndex
                    ? '#007AFF'
                    : colorScheme === 'dark' ? '#3a3a3c' : '#d1d1d6',
                },
              ]}
            />
          ))}
        </View>
      )}

      {/* Widget Actions Bottom Sheet */}
      <Modal
        visible={widgetActionsMenuOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setWidgetActionsMenuOpen(false)}
      >
        <Pressable 
          style={styles.modalOverlay}
          onPress={() => setWidgetActionsMenuOpen(false)}
        >
          <View 
            style={[
              styles.widgetActionsSheet,
              { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#fff' }
            ]}
            onStartShouldSetResponder={() => true}
          >
            <View style={styles.sheetHandle} />
            
            {selectedWidgetForActions && (
              <>
                <View style={styles.sheetHeader}>
                  <ThemedText style={styles.sheetTitle}>{selectedWidgetForActions.title}</ThemedText>
                  <ThemedText style={styles.sheetSubtitle}>Widget Actions</ThemedText>
                </View>

                <View style={styles.sheetActions}>
                  <TouchableOpacity
                    style={[styles.actionButton, { backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5' }]}
                    onPress={() => handleWidgetAction('edit')}
                  >
                    <Ionicons name="create-outline" size={24} color="#007AFF" />
                    <ThemedText style={styles.actionButtonText}>Edit Widget</ThemedText>
                    <Ionicons name="chevron-forward" size={20} color="#999" />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.actionButton, { backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5' }]}
                    onPress={() => handleWidgetAction('duplicate')}
                  >
                    <Ionicons name="copy-outline" size={24} color="#FF9500" />
                    <ThemedText style={styles.actionButtonText}>Duplicate Widget</ThemedText>
                    <Ionicons name="chevron-forward" size={20} color="#999" />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.actionButton, { backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5' }]}
                    onPress={() => handleWidgetAction('moveUp')}
                    disabled={dashboard?.widgets[0]?.id === selectedWidgetForActions.id}
                  >
                    <Ionicons 
                      name="arrow-up-outline" 
                      size={24} 
                      color={dashboard?.widgets[0]?.id === selectedWidgetForActions.id ? '#666' : '#34C759'} 
                    />
                    <ThemedText 
                      style={[
                        styles.actionButtonText,
                        dashboard?.widgets[0]?.id === selectedWidgetForActions.id && { opacity: 0.4 }
                      ]}
                    >
                      Move Up
                    </ThemedText>
                    <Ionicons name="chevron-forward" size={20} color="#999" />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.actionButton, { backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5' }]}
                    onPress={() => handleWidgetAction('moveDown')}
                    disabled={dashboard?.widgets[dashboard.widgets.length - 1]?.id === selectedWidgetForActions.id}
                  >
                    <Ionicons 
                      name="arrow-down-outline" 
                      size={24} 
                      color={dashboard?.widgets[dashboard.widgets.length - 1]?.id === selectedWidgetForActions.id ? '#666' : '#34C759'} 
                    />
                    <ThemedText 
                      style={[
                        styles.actionButtonText,
                        dashboard?.widgets[dashboard.widgets.length - 1]?.id === selectedWidgetForActions.id && { opacity: 0.4 }
                      ]}
                    >
                      Move Down
                    </ThemedText>
                    <Ionicons name="chevron-forward" size={20} color="#999" />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.actionButton, styles.actionButtonDanger, { backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5' }]}
                    onPress={() => handleWidgetAction('delete')}
                  >
                    <Ionicons name="trash-outline" size={24} color="#FF3B30" />
                    <ThemedText style={[styles.actionButtonText, { color: '#FF3B30' }]}>Delete Widget</ThemedText>
                    <Ionicons name="chevron-forward" size={20} color="#999" />
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  style={[styles.cancelButton, { backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5' }]}
                  onPress={() => setWidgetActionsMenuOpen(false)}
                >
                  <ThemedText style={styles.cancelButtonText}>Cancel</ThemedText>
                </TouchableOpacity>
              </>
            )}
          </View>
        </Pressable>
      </Modal>
      </ThemedView>
    </GestureHandlerRootView>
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
  notFoundText: {
    marginTop: 16,
    fontSize: 18,
    fontWeight: '600',
  },
  notFoundBackButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#007AFF',
    marginTop: 16,
  },
  notFoundBackButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingTop: 60,
    paddingBottom: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: '#8E8E9320',
  },
  backButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    gap: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  refreshButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyStateCard: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    paddingHorizontal: 24,
    borderRadius: 16,
    margin: 12,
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
  emptyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#007AFF',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 24,
  },
  emptyButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  widgetsContainer: {
    padding: 12,
  },
  widgetsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  widgetCard: {
    borderRadius: 14,
    padding: 10,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
    overflow: 'hidden',
    position: 'relative',
  },
  widgetContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    fontSize: 12,
    color: '#FF453A',
    marginTop: 4,
    textAlign: 'center',
  },
  floatingAddButton: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#007AFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#007AFF',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 8,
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
  typeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  typeOption: {
    width: '30%',
    aspectRatio: 1,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    gap: 4,
  },
  typeOptionLabel: {
    fontSize: 10,
    opacity: 0.7,
    textAlign: 'center',
  },
  sizeSection: {
    marginBottom: 16,
  },
  sizeLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  sizeLabel: {
    fontSize: 13,
    fontWeight: '500',
    opacity: 0.7,
  },
  sizeValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#007AFF',
  },
  sizeButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  sizeButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  sizeButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  sizePreview: {
    marginTop: 16,
    padding: 16,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.02)',
  },
  sizePreviewLabel: {
    fontSize: 13,
    fontWeight: '500',
    opacity: 0.7,
    marginBottom: 12,
  },
  sizePreviewGrid: {
    gap: 4,
  },
  sizePreviewRow: {
    flexDirection: 'row',
    gap: 4,
  },
  sizePreviewCell: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 6,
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
    flexDirection: 'row',
    gap: 8,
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
  dashboardList: {
    padding: 16,
    gap: 12,
  },
  dashboardItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
  },
  dashboardItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  dashboardItemInfo: {
    flex: 1,
    gap: 2,
  },
  dashboardItemName: {
    fontSize: 16,
    fontWeight: '500',
  },
  dashboardItemDesc: {
    fontSize: 13,
    opacity: 0.6,
  },
  dashboardItemCount: {
    fontSize: 11,
    opacity: 0.5,
    marginTop: 2,
  },
  pageIndicators: {
    position: 'absolute',
    bottom: 24,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
  },
  pageIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  widgetActionsSheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    backgroundColor: '#d1d1d6',
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 8,
    marginBottom: 16,
  },
  sheetHeader: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#8E8E9320',
  },
  sheetTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 4,
  },
  sheetSubtitle: {
    fontSize: 13,
    opacity: 0.6,
  },
  sheetActions: {
    padding: 16,
    gap: 10,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 12,
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '500',
    flex: 1,
  },
  actionButtonDanger: {
    marginTop: 8,
  },
  cancelButton: {
    marginHorizontal: 16,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#007AFF',
  },
});

