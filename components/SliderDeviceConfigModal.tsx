import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/contexts/AuthContext';
import { useNotification } from '@/contexts/NotificationContext';
import { useColorScheme } from '@/hooks/use-color-scheme';
import type { SliderDeviceAction } from '@/types/dashboard';
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Modal,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface SliderDeviceConfigModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (actions: SliderDeviceAction[]) => void;
  currentActions: SliderDeviceAction[];
}

export function SliderDeviceConfigModal({
  visible,
  onClose,
  onSave,
  currentActions,
}: SliderDeviceConfigModalProps) {
  const { api } = useAuth();
  const colorScheme = useColorScheme();
  const { showSuccess, showError } = useNotification();
  const insets = useSafeAreaInsets();

  const [actions, setActions] = useState<SliderDeviceAction[]>(currentActions);
  const [devices, setDevices] = useState<any[]>([]);
  const [deviceActions, setDeviceActions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // UI states for device/action selection
  const [editingActionIndex, setEditingActionIndex] = useState<number | null>(null);
  const [selectedDevice, setSelectedDevice] = useState<any | null>(null);
  const [selectedAction, setSelectedAction] = useState<any | null>(null);
  const [parameterName, setParameterName] = useState('value');
  const [showingDeviceList, setShowingDeviceList] = useState(false);
  const [showingActionList, setShowingActionList] = useState(false);
  const [showingParameterList, setShowingParameterList] = useState(false);
  const [availableParameters, setAvailableParameters] = useState<string[]>([]);

  useEffect(() => {
    if (visible) {
      setActions(currentActions);
      loadDevices();
    }
  }, [visible]);


  const loadDevices = async () => {
    if (!api) return;

    setLoading(true);
    try {
      const response = await api.devices.getDevices();
      if (response.success && response.data) {
        setDevices(response.data.devices || []);
      }
    } catch (err) {
      showError('Error', 'Failed to load devices');
      console.error('Error loading devices:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadDeviceActions = async (deviceId: number) => {
    if (!api) return;

    setLoading(true);
    try {
      const response = await api.devices.getActions(deviceId);
      if (response.success && response.data) {
        setDeviceActions(response.data.actions || []);
      }
    } catch (err) {
      showError('Error', 'Failed to load device actions');
      console.error('Error loading actions:', err);
    } finally {
      setLoading(false);
    }
  };

  const startAddingAction = () => {
    setEditingActionIndex(null);
    setSelectedDevice(null);
    setSelectedAction(null);
    setParameterName('value');
    setShowingDeviceList(true);
    setShowingActionList(false);
  };

  const startEditingAction = (index: number) => {
    const action = actions[index];
    const device = devices.find(d => d.id === action.deviceId);
    
    setEditingActionIndex(index);
    setSelectedDevice(device || null);
    setParameterName(action.parameterName);
    
    if (device) {
      loadDeviceActions(device.id).then(() => {
        // After actions are loaded, set the selected action
        const actionsForDevice = deviceActions.find(a => a.name === action.actionName);
        setSelectedAction(actionsForDevice || null);
      });
    }
    
    setShowingDeviceList(false);
    setShowingActionList(false);
  };

  const handleDeviceSelect = (device: any) => {
    setSelectedDevice(device);
    setSelectedAction(null);
    setShowingDeviceList(false);
    loadDeviceActions(device.id);
    setShowingActionList(true);
  };

  const handleActionSelect = (action: any) => {
    setSelectedAction(action);
    setShowingActionList(false);
    
    // Extract parameters from the action
    const params = extractParametersFromAction(action);
    setAvailableParameters(params);
    
    // If there are parameters, show the parameter list
    if (params.length > 0) {
      setShowingParameterList(true);
    }
  };

  const extractParametersFromAction = (action: any): string[] => {
    if (!action || !action.parameters) return ['value'];

    try {
      let params = action.parameters;
      
      // If it's a string, parse it
      if (typeof params === 'string') {
        params = JSON.parse(params);
      }

      // If it's an array of parameter objects
      if (Array.isArray(params)) {
        return params
          .filter(p => p && p.name)
          .map(p => p.name);
      }

      // If it's an object with parameter definitions
      if (typeof params === 'object' && params !== null) {
        return Object.keys(params);
      }

      return ['value'];
    } catch (err) {
      console.error('Error parsing action parameters:', err);
      return ['value'];
    }
  };

  const handleParameterSelect = (param: string) => {
    setParameterName(param);
    setShowingParameterList(false);
    
    // Automatically save the action after parameter selection
    if (selectedDevice && selectedAction) {
      const newAction: SliderDeviceAction = {
        id: editingActionIndex !== null ? actions[editingActionIndex].id : Date.now().toString(),
        deviceId: selectedDevice.id,
        actionName: selectedAction.name,
        parameterName: param,
      };

      if (editingActionIndex !== null) {
        // Update existing action
        const newActions = [...actions];
        newActions[editingActionIndex] = newAction;
        setActions(newActions);
      } else {
        // Add new action
        setActions([...actions, newAction]);
      }

      // Reset state
      setEditingActionIndex(null);
      setSelectedDevice(null);
      setSelectedAction(null);
      setParameterName('value');
    }
  };

  const saveCurrentAction = () => {
    if (!selectedDevice || !selectedAction || !parameterName) {
      showError('Error', 'Please select a device, action, and parameter name');
      return;
    }

    const newAction: SliderDeviceAction = {
      id: editingActionIndex !== null ? actions[editingActionIndex].id : Date.now().toString(),
      deviceId: selectedDevice.id,
      actionName: selectedAction.name,
      parameterName: parameterName,
    };

    if (editingActionIndex !== null) {
      // Update existing action
      const newActions = [...actions];
      newActions[editingActionIndex] = newAction;
      setActions(newActions);
    } else {
      // Add new action
      setActions([...actions, newAction]);
    }

    // Reset state
    setEditingActionIndex(null);
    setSelectedDevice(null);
    setSelectedAction(null);
    setParameterName('value');
  };

  const removeAction = (index: number) => {
    setActions(actions.filter((_, i) => i !== index));
  };

  const handleSave = () => {
    onSave(actions);
    onClose();
  };

  return (
    <>
      {/* Main Modal */}
      <Modal
        visible={visible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={onClose}
      >
        <ThemedView style={[styles.modalContainer, { paddingTop: insets.top }]}>
          <View style={[styles.modalHeader, { paddingBottom: 16 }]}>
            <ThemedText type="subtitle" style={styles.modalTitle}>
              Configure Slider Devices
            </ThemedText>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={28} color={colorScheme === 'dark' ? '#fff' : '#000'} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            {/* Device List View */}
            {showingDeviceList && (
              <View style={styles.section}>
                <TouchableOpacity
                  style={styles.backButton}
                  onPress={() => setShowingDeviceList(false)}
                >
                  <Ionicons name="arrow-back" size={24} color="#007AFF" />
                  <ThemedText style={styles.backButtonText}>Back</ThemedText>
                </TouchableOpacity>
                
                <ThemedText style={styles.sectionTitle}>Select Device</ThemedText>
                
                {loading ? (
                  <ActivityIndicator size="large" color="#007AFF" style={{ marginTop: 20 }} />
                ) : (
                  <View style={styles.listContainer}>
                    {devices.map((device: any) => (
                      <TouchableOpacity
                        key={device.id}
                        style={[
                          styles.pickerItem,
                          { backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5' },
                        ]}
                        onPress={() => handleDeviceSelect(device)}
                      >
                        <ThemedText style={styles.pickerItemText}>{device.name}</ThemedText>
                        <Ionicons name="chevron-forward" size={20} color="#007AFF" />
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>
            )}

            {/* Action List View */}
            {showingActionList && (
              <View style={styles.section}>
                <TouchableOpacity
                  style={styles.backButton}
                  onPress={() => {
                    setShowingActionList(false);
                    setShowingDeviceList(true);
                  }}
                >
                  <Ionicons name="arrow-back" size={24} color="#007AFF" />
                  <ThemedText style={styles.backButtonText}>Back</ThemedText>
                </TouchableOpacity>
                
                <ThemedText style={styles.sectionTitle}>
                  Select Action for {selectedDevice?.name}
                </ThemedText>
                
                {loading ? (
                  <ActivityIndicator size="large" color="#007AFF" style={{ marginTop: 20 }} />
                ) : deviceActions.length === 0 ? (
                  <View style={styles.emptyState}>
                    <Ionicons name="alert-circle-outline" size={48} color="#999" />
                    <ThemedText style={styles.emptyStateText}>
                      No actions available for this device
                    </ThemedText>
                  </View>
                ) : (
                  <View style={styles.listContainer}>
                    {deviceActions.map((action: any) => (
                      <TouchableOpacity
                        key={action.id}
                        style={[
                          styles.pickerItem,
                          { backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5' },
                        ]}
                        onPress={() => handleActionSelect(action)}
                      >
                        <View style={styles.pickerItemContent}>
                          <ThemedText style={styles.pickerItemText}>
                            {action.display_name || action.name}
                          </ThemedText>
                          {action.description && (
                            <ThemedText style={styles.pickerItemSubtext}>{action.description}</ThemedText>
                          )}
                        </View>
                        <Ionicons name="chevron-forward" size={20} color="#007AFF" />
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>
            )}

            {/* Parameter List View */}
            {showingParameterList && (
              <View style={styles.section}>
                <TouchableOpacity
                  style={styles.backButton}
                  onPress={() => {
                    setShowingParameterList(false);
                    setShowingActionList(true);
                  }}
                >
                  <Ionicons name="arrow-back" size={24} color="#007AFF" />
                  <ThemedText style={styles.backButtonText}>Back</ThemedText>
                </TouchableOpacity>
                
                <ThemedText style={styles.sectionTitle}>
                  Select Parameter for {selectedAction?.display_name || selectedAction?.name}
                </ThemedText>
                
                <View style={styles.listContainer}>
                  {availableParameters.map((param, index) => (
                    <TouchableOpacity
                      key={index}
                      style={[
                        styles.pickerItem,
                        { 
                          backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
                        },
                      ]}
                      onPress={() => handleParameterSelect(param)}
                    >
                      <View style={styles.pickerItemContent}>
                        <ThemedText style={styles.pickerItemText}>{param}</ThemedText>
                      </View>
                      <Ionicons 
                        name={parameterName === param ? "checkmark-circle" : "chevron-forward"} 
                        size={20} 
                        color="#007AFF" 
                      />
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            {/* Normal View - Action Configuration */}
            {!showingDeviceList && !showingActionList && !showingParameterList && (selectedDevice || editingActionIndex !== null) && (
              <View style={styles.section}>
                <ThemedText style={styles.sectionTitle}>
                  {editingActionIndex !== null ? 'Edit' : 'New'} Device Action
                </ThemedText>

                {/* Selected Device */}
                <View style={styles.formGroup}>
                  <ThemedText style={styles.formLabel}>Device</ThemedText>
                  <TouchableOpacity
                    style={[
                      styles.formInput,
                      {
                        backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      },
                    ]}
                    onPress={() => setShowingDeviceList(true)}
                  >
                    <ThemedText style={{ opacity: selectedDevice ? 1 : 0.5 }}>
                      {selectedDevice?.name || 'Select device'}
                    </ThemedText>
                    <Ionicons name="chevron-forward" size={20} color="#007AFF" />
                  </TouchableOpacity>
                </View>

                {/* Selected Action */}
                {selectedDevice && (
                  <View style={styles.formGroup}>
                    <ThemedText style={styles.formLabel}>Action</ThemedText>
                    <TouchableOpacity
                      style={[
                        styles.formInput,
                        {
                          backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
                          flexDirection: 'row',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                        },
                      ]}
                      onPress={() => {
                        loadDeviceActions(selectedDevice.id);
                        setShowingActionList(true);
                      }}
                    >
                      <ThemedText style={{ opacity: selectedAction ? 1 : 0.5 }}>
                        {selectedAction?.display_name || selectedAction?.name || 'Select action'}
                      </ThemedText>
                      <Ionicons name="chevron-forward" size={20} color="#007AFF" />
                    </TouchableOpacity>
                  </View>
                )}

                {/* Parameter Name */}
                {selectedDevice && selectedAction && (
                  <View style={styles.formGroup}>
                    <ThemedText style={styles.formLabel}>Parameter Name</ThemedText>
                    <TouchableOpacity
                      style={[
                        styles.formInput,
                        {
                          backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
                          flexDirection: 'row',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                        },
                      ]}
                      onPress={() => {
                        setShowingParameterList(true);
                      }}
                    >
                      <ThemedText style={{ opacity: parameterName ? 1 : 0.5 }}>
                        {parameterName || 'Select parameter'}
                      </ThemedText>
                      <Ionicons name="chevron-forward" size={20} color="#007AFF" />
                    </TouchableOpacity>
                    <ThemedText style={styles.helperText}>
                      The parameter name to send the slider value to
                    </ThemedText>
                  </View>
                )}

                {/* Save/Cancel Buttons */}
                {selectedDevice && selectedAction && (
                  <View style={styles.actionButtons}>
                    <TouchableOpacity
                      style={[styles.button, styles.buttonSecondary]}
                      onPress={() => {
                        setEditingActionIndex(null);
                        setSelectedDevice(null);
                        setSelectedAction(null);
                        setParameterName('value');
                      }}
                    >
                      <ThemedText style={styles.buttonSecondaryText}>Cancel</ThemedText>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.button, styles.buttonPrimary]}
                      onPress={saveCurrentAction}
                    >
                      <Ionicons name="checkmark" size={20} color="#fff" />
                      <ThemedText style={styles.buttonPrimaryText}>
                        {editingActionIndex !== null ? 'Update' : 'Add'}
                      </ThemedText>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            )}

            {/* Actions List */}
            {!showingDeviceList && !showingActionList && !showingParameterList && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <ThemedText style={styles.sectionTitle}>
                  Configured Devices ({actions.length})
                </ThemedText>
                {!selectedDevice && (
                  <TouchableOpacity
                    style={styles.addButton}
                    onPress={startAddingAction}
                  >
                    <Ionicons name="add-circle" size={24} color="#007AFF" />
                  </TouchableOpacity>
                )}
              </View>

              {actions.length === 0 ? (
                <View style={styles.emptyState}>
                  <Ionicons name="hardware-chip-outline" size={48} color="#999" />
                  <ThemedText style={styles.emptyStateText}>
                    No devices configured yet
                  </ThemedText>
                  <ThemedText style={styles.emptyStateSubtext}>
                    Add devices that this slider will control
                  </ThemedText>
                </View>
              ) : (
                <View style={styles.actionsList}>
                  {actions.map((action, index) => {
                    const device = devices.find(d => d.id === action.deviceId);
                    return (
                      <View key={action.id} style={styles.actionCard}>
                        <View style={styles.actionCardContent}>
                          <View style={styles.actionCardHeader}>
                            <Ionicons name="hardware-chip" size={20} color="#007AFF" />
                            <ThemedText style={styles.actionCardTitle}>
                              {device?.name || `Device ${action.deviceId}`}
                            </ThemedText>
                          </View>
                          <View style={styles.actionCardDetails}>
                            <ThemedText style={styles.actionCardDetail}>
                              <Ionicons name="flash-outline" size={14} color="#666" /> {action.actionName}
                            </ThemedText>
                            <ThemedText style={styles.actionCardDetail}>
                              <Ionicons name="code-outline" size={14} color="#666" /> {action.parameterName}
                            </ThemedText>
                          </View>
                        </View>
                        <View style={styles.actionCardActions}>
                          <TouchableOpacity
                            style={styles.iconButton}
                            onPress={() => startEditingAction(index)}
                          >
                            <Ionicons name="pencil" size={18} color="#007AFF" />
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={styles.iconButton}
                            onPress={() => removeAction(index)}
                          >
                            <Ionicons name="trash" size={18} color="#FF453A" />
                          </TouchableOpacity>
                        </View>
                      </View>
                    );
                  })}
                </View>
              )}
            </View>
            )}
          </ScrollView>

          <View style={[styles.modalActions, { paddingBottom: insets.bottom }]}>
            <TouchableOpacity
              style={[styles.modalButton, styles.modalButtonCancel]}
              onPress={onClose}
            >
              <ThemedText style={styles.modalButtonText}>Cancel</ThemedText>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.modalButton, styles.modalButtonPrimary]}
              onPress={handleSave}
              disabled={actions.length === 0}
            >
              <ThemedText style={styles.modalButtonTextPrimary}>
                Save ({actions.length})
              </ThemedText>
            </TouchableOpacity>
          </View>
        </ThemedView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#8E8E9320',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '600',
  },
  modalContent: {
    flex: 1,
  },
  section: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#8E8E9320',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  addButton: {
    padding: 4,
  },
  formGroup: {
    marginBottom: 16,
  },
  formLabel: {
    fontSize: 13,
    fontWeight: '500',
    marginBottom: 8,
    opacity: 0.7,
  },
  formInput: {
    padding: 14,
    borderRadius: 10,
    fontSize: 15,
  },
  helperText: {
    fontSize: 12,
    opacity: 0.6,
    marginTop: 6,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  button: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    gap: 6,
  },
  buttonPrimary: {
    backgroundColor: '#007AFF',
  },
  buttonSecondary: {
    backgroundColor: '#8E8E9320',
  },
  buttonPrimaryText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  buttonSecondaryText: {
    fontSize: 15,
    fontWeight: '600',
  },
  actionsList: {
    gap: 12,
  },
  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#8E8E9310',
  },
  actionCardContent: {
    flex: 1,
  },
  actionCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  actionCardTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  actionCardDetails: {
    gap: 4,
  },
  actionCardDetail: {
    fontSize: 13,
    opacity: 0.7,
  },
  actionCardActions: {
    flexDirection: 'row',
    gap: 12,
  },
  iconButton: {
    padding: 8,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
  },
  emptyStateText: {
    fontSize: 14,
    opacity: 0.7,
    marginTop: 12,
  },
  emptyStateSubtext: {
    fontSize: 12,
    opacity: 0.5,
    marginTop: 6,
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
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
    paddingVertical: 8,
  },
  backButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#007AFF',
  },
  listContainer: {
    gap: 8,
  },
  pickerList: {
    padding: 20,
    gap: 8,
  },
  pickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 12,
  },
  pickerItemContent: {
    flex: 1,
  },
  pickerItemText: {
    fontSize: 15,
    fontWeight: '600',
  },
  pickerItemSubtext: {
    fontSize: 13,
    opacity: 0.6,
    marginTop: 2,
  },
});
