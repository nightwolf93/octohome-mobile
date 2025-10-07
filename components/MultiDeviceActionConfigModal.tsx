import { ActionParametersForm } from '@/components/ActionParametersForm';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/contexts/AuthContext';
import { useColorScheme } from '@/hooks/use-color-scheme';
import type { DeviceGroupAction } from '@/types/dashboard';
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    FlatList,
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface MultiDeviceActionConfigModalProps {
  visible: boolean;
  currentActions?: DeviceGroupAction[];
  onSave: (actions: DeviceGroupAction[]) => void;
  onClose: () => void;
  onOpenIconPicker?: (actionId: string) => void;
  onUpdateActionIcon?: (actionId: string, icon: string, useIoniconsIcon: boolean) => void;
}

interface Device {
  id: number;
  name: string;
  type: string;
}

interface DeviceAction {
  name: string;
  display_name: string;
  description?: string;
  parameters?: any;
}

export function MultiDeviceActionConfigModal({
  visible,
  currentActions = [],
  onSave,
  onClose,
  onOpenIconPicker,
  onUpdateActionIcon,
}: MultiDeviceActionConfigModalProps) {
  console.log('MultiDeviceActionConfigModal rendered, visible:', visible);
  
  const { api } = useAuth();
  const colorScheme = useColorScheme();
  const insets = useSafeAreaInsets();

  const [actions, setActions] = useState<DeviceGroupAction[]>([]);
  const [devices, setDevices] = useState<Device[]>([]);
  const [deviceActions, setDeviceActions] = useState<Record<number, DeviceAction[]>>({});
  const [loading, setLoading] = useState(true);
  const [expandedAction, setExpandedAction] = useState<string | null>(null);
  const [showDevicePicker, setShowDevicePicker] = useState<string | null>(null);
  const [showActionPicker, setShowActionPicker] = useState<string | null>(null);

  // Parse action parameters from JSON string
  const parseActionParameters = (parametersJson: string | any): any[] => {
    try {
      // Si c'est déjà un tableau, le retourner
      if (Array.isArray(parametersJson)) {
        return parametersJson;
      }
      // Si c'est une string, la parser
      if (typeof parametersJson === 'string') {
        if (!parametersJson || parametersJson.trim() === '') {
          return [];
        }
        const parsed = JSON.parse(parametersJson);
        return Array.isArray(parsed) ? parsed : [];
      }
      // Si c'est un objet, le convertir en tableau
      if (typeof parametersJson === 'object' && parametersJson !== null) {
        return Object.entries(parametersJson).map(([key, value]) => ({
          name: key,
          ...(typeof value === 'object' ? value : { type: 'string', default: value })
        }));
      }
      return [];
    } catch (error) {
      console.error('Failed to parse action parameters:', error);
      return [];
    }
  };

  useEffect(() => {
    console.log('MultiDeviceActionConfigModal useEffect, visible:', visible);
    if (visible) {
      console.log('Modal is visible, loading devices...');
      setActions(currentActions.length > 0 ? [...currentActions] : []);
      loadDevices();
    }
  }, [visible, currentActions]);

  const loadDevices = async () => {
    if (!api) return;

    setLoading(true);
    try {
      console.log('Loading devices...');
      const response = await api.devices.getAll();
      console.log('Devices API response:', response);
      
      if (response.success && response.data) {
        const devicesList = response.data.devices || response.data || [];
        console.log('Devices loaded:', devicesList.length, devicesList);
        setDevices(devicesList);
      } else {
        console.error('Failed to load devices, response:', response);
        Alert.alert('Error', 'Failed to load devices');
      }
    } catch (err) {
      console.error('Error loading devices:', err);
      Alert.alert('Error', 'Failed to load devices');
    } finally {
      setLoading(false);
    }
  };

  const loadDeviceActions = async (deviceId: number) => {
    if (!api || deviceActions[deviceId]) return;

    try {
      console.log('Loading actions for device:', deviceId);
      const response = await api.devices.getActions(deviceId);
      console.log('Device actions response:', response);
      
      if (response.success && response.data?.actions) {
        const actions = response.data.actions;
        console.log('Actions loaded:', actions.length, actions);
        
        // Log parameters structure for first action
        if (actions.length > 0 && actions[0].parameters) {
          console.log('First action parameters:', actions[0].parameters);
          console.log('Is array?', Array.isArray(actions[0].parameters));
        }
        
        setDeviceActions(prev => ({
          ...prev,
          [deviceId]: actions,
        }));
      }
    } catch (err) {
      console.error(`Error loading actions for device ${deviceId}:`, err);
    }
  };

  const addAction = () => {
    const newAction: DeviceGroupAction = {
      id: Date.now().toString(),
      deviceId: 0,
      actionName: '',
      actionParameters: {},
      delay: 0,
      label: '',
    };
    setActions([...actions, newAction]);
    setExpandedAction(newAction.id);
  };

  const removeAction = (id: string) => {
    Alert.alert(
      'Remove Action',
      'Are you sure you want to remove this action?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => {
            setActions(actions.filter(a => a.id !== id));
            if (expandedAction === id) {
              setExpandedAction(null);
            }
          },
        },
      ]
    );
  };

  const updateAction = (id: string, updates: Partial<DeviceGroupAction>) => {
    setActions(actions.map(a => (a.id === id ? { ...a, ...updates } : a)));

    // Load actions when device changes
    if (updates.deviceId && updates.deviceId > 0) {
      loadDeviceActions(updates.deviceId);
    }
  };

  const moveAction = (id: string, direction: 'up' | 'down') => {
    const index = actions.findIndex(a => a.id === id);
    if (index === -1) return;

    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === actions.length - 1) return;

    const newActions = [...actions];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    [newActions[index], newActions[targetIndex]] = [newActions[targetIndex], newActions[index]];
    setActions(newActions);
  };

  const handleSave = () => {
    // Validate actions
    const invalidActions = actions.filter(a => !a.deviceId || !a.actionName);
    if (invalidActions.length > 0) {
      Alert.alert('Validation Error', 'Please configure all actions with a device and action name');
      return;
    }

    onSave(actions);
    onClose();
  };

  const toggleExpanded = (id: string) => {
    setExpandedAction(expandedAction === id ? null : id);
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <ThemedView style={styles.container}>
        {/* Header */}
        <View
          style={[
            styles.header,
            {
              backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5',
              borderBottomColor: colorScheme === 'dark' ? '#2c2c2e' : '#e5e5e5',
              paddingTop: insets.top + 16,
            },
          ]}
        >
          <ThemedText type="subtitle" style={styles.headerTitle}>
            Configure Multi Actions
          </ThemedText>
          <Pressable
            onPress={onClose}
            style={({ pressed }) => [
              styles.closeButton,
              { opacity: pressed ? 0.6 : 1 },
            ]}
          >
            <Ionicons
              name="close-circle"
              size={30}
              color={colorScheme === 'dark' ? '#fff' : '#000'}
            />
          </Pressable>
        </View>

        {/* Content */}
        <ScrollView style={styles.content}>
          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#007AFF" />
              <ThemedText style={styles.loadingText}>Loading devices...</ThemedText>
            </View>
          ) : (
            <>
              {/* Info */}
              <View style={[styles.infoBox, { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f0f0f0' }]}>
                <Ionicons name="information-circle-outline" size={20} color="#007AFF" />
                <ThemedText style={styles.infoText}>
                  Add multiple device actions that will be executed in sequence when the widget is tapped
                </ThemedText>
              </View>

              {/* Actions list */}
              {actions.map((action, index) => {
                const device = devices.find(d => d.id === action.deviceId);
                const availableActions = deviceActions[action.deviceId] || [];
                const selectedAction = availableActions.find(a => a.name === action.actionName);
                const isExpanded = expandedAction === action.id;

                return (
                  <View
                    key={action.id}
                    style={[
                      styles.actionCard,
                      {
                        backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#fff',
                        borderColor: colorScheme === 'dark' ? '#2c2c2e' : '#e5e5e5',
                      },
                    ]}
                  >
                    {/* Action header */}
                    <TouchableOpacity
                      style={styles.actionHeader}
                      onPress={() => toggleExpanded(action.id)}
                    >
                      <View style={styles.actionHeaderLeft}>
                        <ThemedText style={styles.actionNumber}>#{index + 1}</ThemedText>
                        <View style={styles.actionHeaderInfo}>
                          <ThemedText style={styles.actionHeaderTitle} numberOfLines={1}>
                            {device?.name || 'Select device'}
                          </ThemedText>
                          <ThemedText style={styles.actionHeaderSubtitle} numberOfLines={1}>
                            {selectedAction?.display_name || action.actionName || 'Select action'}
                          </ThemedText>
                        </View>
                      </View>
                      <Ionicons
                        name={isExpanded ? 'chevron-up' : 'chevron-down'}
                        size={20}
                        color={colorScheme === 'dark' ? '#fff' : '#000'}
                      />
                    </TouchableOpacity>

                    {/* Action details (expanded) */}
                    {isExpanded && (
                      <View style={[styles.actionDetails, { borderTopColor: colorScheme === 'dark' ? '#2c2c2e' : '#e5e5e5' }]}>
                         {/* Device selector */}
                         <View style={styles.field}>
                           <ThemedText style={styles.fieldLabel}>Device ({devices.length} available)</ThemedText>
                           {devices.length === 0 ? (
                             <View style={styles.loadingField}>
                               <ThemedText style={styles.loadingFieldText}>
                                 No devices found. Loading...
                               </ThemedText>
                             </View>
                           ) : (
                             <>
                               <TouchableOpacity
                                 style={[
                                   styles.customPicker,
                                   { 
                                     backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
                                     borderColor: colorScheme === 'dark' ? '#3a3a3c' : '#d1d1d6',
                                   }
                                 ]}
                                 onPress={() => setShowDevicePicker(action.id)}
                               >
                                 <ThemedText style={[styles.customPickerText, !device && styles.customPickerPlaceholder]}>
                                   {device ? `${device.name} (${device.type})` : 'Select a device...'}
                                 </ThemedText>
                                 <Ionicons name="chevron-down" size={20} color={colorScheme === 'dark' ? '#8e8e93' : '#666'} />
                               </TouchableOpacity>

                               {/* Device Picker Modal */}
                               <Modal
                                 visible={showDevicePicker === action.id}
                                 transparent
                                 animationType="fade"
                                 onRequestClose={() => setShowDevicePicker(null)}
                               >
                                 <TouchableOpacity 
                                   style={styles.pickerModalOverlay}
                                   activeOpacity={1}
                                   onPress={() => setShowDevicePicker(null)}
                                 >
                                   <View style={[styles.pickerModalContent, { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#fff' }]}>
                                     <View style={styles.pickerModalHeader}>
                                       <ThemedText type="subtitle">Select Device</ThemedText>
                                       <TouchableOpacity onPress={() => setShowDevicePicker(null)}>
                                         <Ionicons name="close" size={24} color={colorScheme === 'dark' ? '#fff' : '#000'} />
                                       </TouchableOpacity>
                                     </View>
                                     <FlatList
                                       data={devices}
                                       keyExtractor={(item) => item.id.toString()}
                                       renderItem={({ item }) => (
                                         <TouchableOpacity
                                           style={[
                                             styles.pickerModalItem,
                                             action.deviceId === item.id && styles.pickerModalItemSelected,
                                             { borderBottomColor: colorScheme === 'dark' ? '#2c2c2e' : '#e5e5e5' }
                                           ]}
                                           onPress={() => {
                                             console.log('Device selected:', item.id, item.name);
                                             updateAction(action.id, { deviceId: item.id, actionName: '' });
                                             setShowDevicePicker(null);
                                           }}
                                         >
                                           <View style={styles.pickerModalItemContent}>
                                             <ThemedText style={styles.pickerModalItemTitle}>{item.name}</ThemedText>
                                             <ThemedText style={styles.pickerModalItemSubtitle}>{item.type}</ThemedText>
                                           </View>
                                           {action.deviceId === item.id && (
                                             <Ionicons name="checkmark" size={24} color="#007AFF" />
                                           )}
                                         </TouchableOpacity>
                                       )}
                                     />
                                   </View>
                                 </TouchableOpacity>
                               </Modal>
                             </>
                           )}
                         </View>

                        {/* Action selector */}
                        {action.deviceId > 0 && (
                          <View style={styles.field}>
                            <ThemedText style={styles.fieldLabel}>Action</ThemedText>
                            {availableActions.length === 0 ? (
                              <View style={styles.loadingField}>
                                <ActivityIndicator size="small" color="#007AFF" />
                                <ThemedText style={styles.loadingFieldText}>Loading actions...</ThemedText>
                              </View>
                            ) : (
                              <>
                                <TouchableOpacity
                                  style={[
                                    styles.customPicker,
                                    { 
                                      backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
                                      borderColor: colorScheme === 'dark' ? '#3a3a3c' : '#d1d1d6',
                                    }
                                  ]}
                                  onPress={() => setShowActionPicker(action.id)}
                                >
                                  <ThemedText style={[styles.customPickerText, !selectedAction && styles.customPickerPlaceholder]}>
                                    {selectedAction?.display_name || selectedAction?.name || 'Select an action...'}
                                  </ThemedText>
                                  <Ionicons name="chevron-down" size={20} color={colorScheme === 'dark' ? '#8e8e93' : '#666'} />
                                </TouchableOpacity>

                                {/* Action Picker Modal */}
                                <Modal
                                  visible={showActionPicker === action.id}
                                  transparent
                                  animationType="fade"
                                  onRequestClose={() => setShowActionPicker(null)}
                                >
                                  <TouchableOpacity 
                                    style={styles.pickerModalOverlay}
                                    activeOpacity={1}
                                    onPress={() => setShowActionPicker(null)}
                                  >
                                    <View style={[styles.pickerModalContent, { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#fff' }]}>
                                      <View style={styles.pickerModalHeader}>
                                        <ThemedText type="subtitle">Select Action</ThemedText>
                                        <TouchableOpacity onPress={() => setShowActionPicker(null)}>
                                          <Ionicons name="close" size={24} color={colorScheme === 'dark' ? '#fff' : '#000'} />
                                        </TouchableOpacity>
                                      </View>
                                      <FlatList
                                        data={availableActions}
                                        keyExtractor={(item) => item.name}
                                        renderItem={({ item }) => (
                                          <TouchableOpacity
                                            style={[
                                              styles.pickerModalItem,
                                              action.actionName === item.name && styles.pickerModalItemSelected,
                                              { borderBottomColor: colorScheme === 'dark' ? '#2c2c2e' : '#e5e5e5' }
                                            ]}
                                            onPress={() => {
                                              console.log('Action selected:', item.name);
                                              updateAction(action.id, { actionName: item.name });
                                              setShowActionPicker(null);
                                            }}
                                          >
                                            <View style={styles.pickerModalItemContent}>
                                              <ThemedText style={styles.pickerModalItemTitle}>{item.display_name || item.name}</ThemedText>
                                              {item.description && (
                                                <ThemedText style={styles.pickerModalItemSubtitle}>{item.description}</ThemedText>
                                              )}
                                            </View>
                                            {action.actionName === item.name && (
                                              <Ionicons name="checkmark" size={24} color="#007AFF" />
                                            )}
                                          </TouchableOpacity>
                                        )}
                                      />
                                    </View>
                                  </TouchableOpacity>
                                </Modal>
                              </>
                            )}
                          </View>
                        )}

                        {/* Label */}
                        <View style={styles.field}>
                          <ThemedText style={styles.fieldLabel}>Label (optional)</ThemedText>
                          <TextInput
                            style={[
                              styles.input,
                              {
                                backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
                                color: colorScheme === 'dark' ? '#fff' : '#000',
                              },
                            ]}
                            value={action.label || ''}
                            onChangeText={(text) => updateAction(action.id, { label: text })}
                            placeholder="Custom label for this action"
                            placeholderTextColor={colorScheme === 'dark' ? '#666' : '#999'}
                          />
                        </View>

                        {/* Icon */}
                        <View style={styles.field}>
                          <ThemedText style={styles.fieldLabel}>Icon (optional)</ThemedText>
                          <TouchableOpacity
                            style={[
                              styles.iconPickerButton,
                              {
                                backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
                              },
                            ]}
                            onPress={() => {
                              if (onOpenIconPicker) {
                                onOpenIconPicker(action.id);
                              }
                            }}
                          >
                            {action.icon && action.useIoniconsIcon ? (
                              <Ionicons 
                                name={action.icon as any} 
                                size={24} 
                                color={colorScheme === 'dark' ? '#fff' : '#000'} 
                              />
                            ) : action.icon ? (
                              <ThemedText style={styles.iconPickerEmoji}>{action.icon}</ThemedText>
                            ) : (
                              <ThemedText style={styles.iconPickerPlaceholder}>
                                Tap to select icon
                              </ThemedText>
                            )}
                          </TouchableOpacity>
                        </View>

                        {/* Delay */}
                        <View style={styles.field}>
                          <ThemedText style={styles.fieldLabel}>Delay (ms)</ThemedText>
                          <TextInput
                            style={[
                              styles.input,
                              {
                                backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
                                color: colorScheme === 'dark' ? '#fff' : '#000',
                              },
                            ]}
                            value={action.delay?.toString() || '0'}
                            onChangeText={(text) => {
                              const delay = parseInt(text) || 0;
                              updateAction(action.id, { delay });
                            }}
                            keyboardType="number-pad"
                            placeholder="0"
                            placeholderTextColor={colorScheme === 'dark' ? '#666' : '#999'}
                          />
                          <ThemedText style={styles.fieldHint}>
                            Wait time before next action (in milliseconds)
                          </ThemedText>
                        </View>

                        {/* Parameters */}
                        {selectedAction && (() => {
                          const params = parseActionParameters(selectedAction.parameters);
                          console.log('selectedAction:', selectedAction.name, 'parsed params:', params.length);
                          
                          if (params.length > 0) {
                            return (
                              <View style={styles.field}>
                                <ThemedText style={styles.fieldLabel}>Parameters ({params.length})</ThemedText>
                                <View style={styles.parametersContainer}>
                                  <ActionParametersForm
                                    parameters={params}
                                    initialValues={
                                      typeof action.actionParameters === 'object' && action.actionParameters !== null
                                        ? action.actionParameters
                                        : {}
                                    }
                                    onChange={(params) => {
                                      console.log('Parameters changed:', params);
                                      updateAction(action.id, { actionParameters: params });
                                    }}
                                  />
                                </View>
                              </View>
                            );
                          } else {
                            return (
                              <View style={styles.field}>
                                <ThemedText style={[styles.fieldLabel, { opacity: 0.6 }]}>
                                  No parameters required for this action
                                </ThemedText>
                              </View>
                            );
                          }
                        })()}

                        {/* Action buttons */}
                        <View style={styles.actionButtons}>
                          <TouchableOpacity
                            style={[styles.actionBtn, { backgroundColor: '#007AFF20' }]}
                            onPress={() => moveAction(action.id, 'up')}
                            disabled={index === 0}
                          >
                            <Ionicons name="arrow-up" size={16} color={index === 0 ? '#999' : '#007AFF'} />
                            <ThemedText style={[styles.actionBtnText, { color: index === 0 ? '#999' : '#007AFF' }]}>
                              Up
                            </ThemedText>
                          </TouchableOpacity>

                          <TouchableOpacity
                            style={[styles.actionBtn, { backgroundColor: '#007AFF20' }]}
                            onPress={() => moveAction(action.id, 'down')}
                            disabled={index === actions.length - 1}
                          >
                            <Ionicons name="arrow-down" size={16} color={index === actions.length - 1 ? '#999' : '#007AFF'} />
                            <ThemedText style={[styles.actionBtnText, { color: index === actions.length - 1 ? '#999' : '#007AFF' }]}>
                              Down
                            </ThemedText>
                          </TouchableOpacity>

                          <TouchableOpacity
                            style={[styles.actionBtn, { backgroundColor: '#FF453A20' }]}
                            onPress={() => removeAction(action.id)}
                          >
                            <Ionicons name="trash-outline" size={16} color="#FF453A" />
                            <ThemedText style={[styles.actionBtnText, { color: '#FF453A' }]}>
                              Remove
                            </ThemedText>
                          </TouchableOpacity>
                        </View>
                      </View>
                    )}
                  </View>
                );
              })}

              {/* Add action button */}
              <TouchableOpacity
                style={[styles.addButton, { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#fff', borderColor: '#007AFF' }]}
                onPress={addAction}
              >
                <Ionicons name="add-circle-outline" size={24} color="#007AFF" />
                <ThemedText style={[styles.addButtonText, { color: '#007AFF' }]}>
                  Add Action
                </ThemedText>
              </TouchableOpacity>
            </>
          )}
        </ScrollView>

        {/* Footer */}
        <View
          style={[
            styles.footer,
            {
              backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5',
              borderTopColor: colorScheme === 'dark' ? '#2c2c2e' : '#e5e5e5',
              paddingBottom: insets.bottom + 16,
            },
          ]}
        >
          <TouchableOpacity
            style={[styles.footerButton, { backgroundColor: '#FF453A20' }]}
            onPress={onClose}
          >
            <ThemedText style={[styles.footerButtonText, { color: '#FF453A' }]}>
              Cancel
            </ThemedText>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.footerButton, { backgroundColor: '#34C759' }]}
            onPress={handleSave}
          >
            <ThemedText style={[styles.footerButtonText, { color: '#fff' }]}>
              Save ({actions.length})
            </ThemedText>
          </TouchableOpacity>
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
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  headerTitle: {
    flex: 1,
  },
  closeButton: {
    padding: 4,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  loadingText: {
    marginTop: 12,
    opacity: 0.6,
  },
  infoBox: {
    flexDirection: 'row',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    gap: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    opacity: 0.8,
  },
  actionCard: {
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
    overflow: 'hidden',
  },
  actionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
  },
  actionHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  actionNumber: {
    fontSize: 16,
    fontWeight: '700',
    opacity: 0.5,
  },
  actionHeaderInfo: {
    flex: 1,
  },
  actionHeaderTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  actionHeaderSubtitle: {
    fontSize: 12,
    opacity: 0.6,
    marginTop: 2,
  },
  actionDetails: {
    padding: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    gap: 16,
  },
  field: {
    gap: 6,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    opacity: 0.8,
  },
  fieldHint: {
    fontSize: 11,
    opacity: 0.6,
    marginTop: 4,
  },
  customPicker: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
  },
  customPickerText: {
    fontSize: 14,
    flex: 1,
  },
  customPickerPlaceholder: {
    opacity: 0.5,
  },
  pickerModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  pickerModalContent: {
    width: '100%',
    maxHeight: '80%',
    borderRadius: 16,
    overflow: 'hidden',
  },
  pickerModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e5e5',
  },
  pickerModalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
  },
  pickerModalItemSelected: {
    backgroundColor: '#007AFF10',
  },
  pickerModalItemContent: {
    flex: 1,
  },
  pickerModalItemTitle: {
    fontSize: 15,
    fontWeight: '500',
  },
  pickerModalItemSubtitle: {
    fontSize: 13,
    opacity: 0.6,
    marginTop: 2,
  },
  parametersContainer: {
    marginTop: 8,
  },
  input: {
    height: 44,
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 14,
  },
  textArea: {
    minHeight: 80,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    fontFamily: 'Courier New',
    textAlignVertical: 'top',
  },
  loadingField: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
  },
  loadingFieldText: {
    fontSize: 13,
    opacity: 0.6,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10,
    borderRadius: 8,
    gap: 6,
  },
  actionBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
  iconPickerButton: {
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 60,
  },
  iconPickerEmoji: {
    fontSize: 24,
  },
  iconPickerPlaceholder: {
    fontSize: 14,
    opacity: 0.5,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderStyle: 'dashed',
    gap: 8,
    marginBottom: 20,
  },
  addButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    gap: 12,
  },
  footerButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  footerButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});

