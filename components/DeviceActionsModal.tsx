import type { ActionParameter, Device, DeviceAction } from '@/api/types';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/contexts/AuthContext';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Modal, ScrollView, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';

interface DeviceActionsModalProps {
  visible: boolean;
  device: Device | null;
  onClose: () => void;
}

export function DeviceActionsModal({ visible, device, onClose }: DeviceActionsModalProps) {
  const { api } = useAuth();
  const colorScheme = useColorScheme();
  const [actions, setActions] = useState<DeviceAction[]>([]);
  const [loading, setLoading] = useState(false);
  const [executingAction, setExecutingAction] = useState<number | null>(null);
  const [selectedAction, setSelectedAction] = useState<DeviceAction | null>(null);
  const [parameters, setParameters] = useState<Record<string, any>>({});

  const loadActions = async () => {
    if (!api || !device) return;

    try {
      setLoading(true);
      const response = await api.devices.getActions(device.id);
      
      if (response.success && response.data?.actions) {
        setActions(response.data.actions);
      }
    } catch (error) {
      console.error('Error loading actions:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (visible && device) {
      loadActions();
      setSelectedAction(null);
      setParameters({});
    }
  }, [visible, device]);

  const parseActionParameters = (parametersJson: string): ActionParameter[] => {
    try {
      if (!parametersJson || parametersJson.trim() === '') {
        return [];
      }
      const parsed = JSON.parse(parametersJson) || [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      console.error('Failed to parse action parameters:', error);
      return [];
    }
  };

  const hasParameters = (action: DeviceAction): boolean => {
    if (!action.parameters) {
      return false;
    }
    const params = parseActionParameters(action.parameters);
    return params.length > 0;
  };

  const handleActionClick = (action: DeviceAction) => {
    if (hasParameters(action)) {
      setSelectedAction(action);
      // Initialize parameters with default values
      const params = parseActionParameters(action.parameters || '[]');
      const initialParams: Record<string, any> = {};
      params.forEach((param) => {
        initialParams[param.name] = param.default !== undefined ? param.default : '';
      });
      setParameters(initialParams);
    } else {
      executeAction(action);
    }
  };

  const executeAction = async (action: DeviceAction, params?: Record<string, any>) => {
    if (!api || !device) return;

    try {
      setExecutingAction(action.id);
      console.log('Executing action:', {
        deviceId: device.id,
        actionId: action.id,
        actionName: action.name,
        parameters: params
      });
      
      const response = await api.devices.executeAction(device.id, action.id, params);
      
      console.log('Action execution response:', response);
      
      if (response.success) {
        Alert.alert('Success', `Action "${action.display_name || action.name}" executed successfully`);
        setSelectedAction(null);
        setParameters({});
      } else {
        console.error('Action execution failed:', response.error);
        Alert.alert('Error', response.error || 'Failed to execute action');
      }
    } catch (error) {
      console.error('Action execution error:', error);
      Alert.alert('Error', error instanceof Error ? error.message : 'Unknown error occurred');
    } finally {
      setExecutingAction(null);
    }
  };

  const handleExecuteWithParameters = () => {
    if (selectedAction) {
      console.log('Executing action with parameters:', parameters);
      
      // Validate required parameters
      const params = parseActionParameters(selectedAction.parameters || '[]');
      const missingParams = params
        .filter(p => p.required && (parameters[p.name] === undefined || parameters[p.name] === ''))
        .map(p => p.name);
      
      if (missingParams.length > 0) {
        Alert.alert('Missing Parameters', `Please provide values for: ${missingParams.join(', ')}`);
        return;
      }
      
      executeAction(selectedAction, parameters);
    }
  };

  if (!device) return null;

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
            {selectedAction && (
              <TouchableOpacity
                onPress={() => setSelectedAction(null)}
                style={styles.backButton}
              >
                <Ionicons name="arrow-back" size={24} color={colorScheme === 'dark' ? '#fff' : '#000'} />
              </TouchableOpacity>
            )}
            <View style={styles.headerTitleRow}>
              <Ionicons name="settings" size={24} color={colorScheme === 'dark' ? '#fff' : '#000'} />
              <ThemedText type="title" style={styles.headerTitle}>
                {selectedAction 
                  ? `${selectedAction.display_name || selectedAction.name} - Parameters`
                  : `Device Actions`
                }
              </ThemedText>
            </View>
            <ThemedText style={styles.headerSubtitle}>
              {selectedAction 
                ? `Configure parameters for ${selectedAction.display_name || selectedAction.name}`
                : device.name
              }
            </ThemedText>
          </View>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={28} color={colorScheme === 'dark' ? '#fff' : '#000'} />
          </TouchableOpacity>
        </View>

        {/* Content */}
        {loading ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color="#007AFF" />
            <ThemedText style={styles.loadingText}>Loading actions...</ThemedText>
          </View>
        ) : selectedAction ? (
          <ScrollView style={styles.content}>
            <View style={styles.parametersForm}>
              {parseActionParameters(selectedAction.parameters || '[]').map((param) => (
                <View key={param.name} style={styles.parameterField}>
                  <ThemedText style={styles.parameterLabel}>
                    {param.name} {param.required && <ThemedText style={styles.required}>*</ThemedText>}
                  </ThemedText>
                  {param.description && (
                    <ThemedText style={styles.parameterDescription}>{param.description}</ThemedText>
                  )}
                  <TextInput
                    style={[
                      styles.parameterInput,
                      {
                        backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5',
                        color: colorScheme === 'dark' ? '#fff' : '#000',
                        borderColor: colorScheme === 'dark' ? '#2c2c2e' : '#e5e5e5'
                      }
                    ]}
                    value={String(parameters[param.name] !== undefined ? parameters[param.name] : '')}
                    onChangeText={(value) => {
                      // Convert value based on parameter type
                      let convertedValue: any = value;
                      if (param.type === 'number') {
                        convertedValue = value === '' ? '' : parseFloat(value) || 0;
                      } else if (param.type === 'boolean') {
                        convertedValue = value.toLowerCase() === 'true' || value === '1';
                      }
                      setParameters({ ...parameters, [param.name]: convertedValue });
                    }}
                    placeholder={param.default !== undefined ? String(param.default) : `Enter ${param.name}`}
                    placeholderTextColor={colorScheme === 'dark' ? '#666' : '#999'}
                    keyboardType={param.type === 'number' ? 'numeric' : 'default'}
                  />
                </View>
              ))}
            </View>
            <View style={styles.parametersFooter}>
              <TouchableOpacity
                style={[styles.button, styles.cancelButton, { backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5' }]}
                onPress={() => setSelectedAction(null)}
                disabled={executingAction !== null}
              >
                <ThemedText style={styles.cancelButtonText}>Cancel</ThemedText>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.button, styles.executeButton, { backgroundColor: '#007AFF' }]}
                onPress={handleExecuteWithParameters}
                disabled={executingAction !== null}
              >
                {executingAction === selectedAction.id ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <>
                    <Ionicons name="play" size={20} color="#fff" />
                    <ThemedText style={styles.executeButtonText}>Execute</ThemedText>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </ScrollView>
        ) : (
          <ScrollView style={styles.content}>
            {actions.length > 0 ? (
              actions.map((action) => {
                const actionHasParams = hasParameters(action);
                const isExecuting = executingAction === action.id;
                return (
                  <TouchableOpacity
                    key={action.id}
                    style={[
                      styles.actionCard,
                      { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5' },
                      !action.is_enabled && styles.actionCardDisabled
                    ]}
                    onPress={() => handleActionClick(action)}
                    disabled={!action.is_enabled || isExecuting}
                  >
                    <View style={styles.actionContent}>
                      <View style={styles.actionHeader}>
                        <ThemedText type="defaultSemiBold" style={styles.actionName}>
                          {action.display_name || action.name}
                        </ThemedText>
                        {!action.is_enabled && (
                          <View style={[styles.badge, { backgroundColor: '#FF950020' }]}>
                            <ThemedText style={[styles.badgeText, { color: '#FF9500' }]}>Disabled</ThemedText>
                          </View>
                        )}
                        {action.category && (
                          <View style={[styles.badge, { backgroundColor: '#007AFF20' }]}>
                            <ThemedText style={[styles.badgeText, { color: '#007AFF' }]}>{action.category}</ThemedText>
                          </View>
                        )}
                        {actionHasParams && (
                          <View style={[styles.badge, { backgroundColor: '#AF52DE20' }]}>
                            <ThemedText style={[styles.badgeText, { color: '#AF52DE' }]}>Parameters</ThemedText>
                          </View>
                        )}
                      </View>
                      {action.description && (
                        <ThemedText style={styles.actionDescription}>{action.description}</ThemedText>
                      )}
                      {actionHasParams && (
                        <ThemedText style={styles.actionParamsCount}>
                          {parseActionParameters(action.parameters || '[]').length} parameter(s) required
                        </ThemedText>
                      )}
                    </View>
                    <View style={styles.actionButton}>
                      {isExecuting ? (
                        <ActivityIndicator size="small" color="#007AFF" />
                      ) : (
                        <Ionicons
                          name={actionHasParams ? "chevron-forward" : "play"}
                          size={24}
                          color={action.is_enabled ? '#007AFF' : '#999'}
                        />
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })
            ) : (
              <View style={styles.emptyState}>
                <Ionicons name="settings-outline" size={64} color="#999" />
                <ThemedText style={styles.emptyText}>No actions available</ThemedText>
                <ThemedText style={styles.emptySubtext}>
                  This device doesn't have any configured actions
                </ThemedText>
              </View>
            )}
          </ScrollView>
        )}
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
    alignItems: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  headerContent: {
    flex: 1,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backButton: {
    marginBottom: 8,
  },
  headerTitle: {
    fontSize: 22,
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
  content: {
    flex: 1,
    padding: 16,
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
  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  actionCardDisabled: {
    opacity: 0.5,
  },
  actionContent: {
    flex: 1,
  },
  actionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 4,
  },
  actionName: {
    fontSize: 16,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  actionDescription: {
    fontSize: 13,
    opacity: 0.7,
    marginTop: 4,
  },
  actionParamsCount: {
    fontSize: 12,
    color: '#AF52DE',
    marginTop: 4,
  },
  actionButton: {
    marginLeft: 12,
  },
  emptyState: {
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
  parametersForm: {
    gap: 20,
  },
  parameterField: {
    marginBottom: 4,
  },
  parameterLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  required: {
    color: '#FF453A',
  },
  parameterDescription: {
    fontSize: 13,
    opacity: 0.7,
    marginBottom: 8,
  },
  parameterInput: {
    padding: 12,
    borderRadius: 8,
    fontSize: 16,
    borderWidth: 1,
  },
  parametersFooter: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
  },
  button: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButton: {},
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  executeButton: {
    flexDirection: 'row',
    gap: 8,
  },
  executeButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
});

