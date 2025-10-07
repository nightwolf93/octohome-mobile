import type { Device } from '@/api/types';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/contexts/AuthContext';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';

interface DeviceRenameModalProps {
  visible: boolean;
  device: Device | null;
  onClose: () => void;
  onSuccess?: (device: Device, newName: string) => void;
}

export function DeviceRenameModal({ visible, device, onClose, onSuccess }: DeviceRenameModalProps) {
  const { api } = useAuth();
  const colorScheme = useColorScheme();
  const [newName, setNewName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (visible && device) {
      setNewName(device.name);
      setError(null);
      setSuccess(false);
    }
  }, [visible, device]);

  const handleSubmit = async () => {
    if (!device || !newName.trim()) {
      setError('Device name is required');
      return;
    }

    if (newName.trim() === device.name) {
      setError('New name must be different from current name');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const response = await api?.devices.rename(device.id, newName.trim());

      if (response?.success) {
        setSuccess(true);
        onSuccess?.(device, newName.trim());
        
        setTimeout(() => {
          onClose();
        }, 1500);
      } else {
        setError(response?.error || 'Failed to rename device');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setLoading(false);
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
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ThemedView style={styles.container}>
          {/* Header */}
          <View style={[styles.header, { borderBottomColor: colorScheme === 'dark' ? '#2c2c2e' : '#e5e5e5' }]}>
            <View style={styles.headerContent}>
              <View style={styles.headerTitleRow}>
                <Ionicons name="pencil" size={24} color={colorScheme === 'dark' ? '#fff' : '#000'} />
                <ThemedText type="title" style={styles.headerTitle}>Rename Device</ThemedText>
              </View>
              <ThemedText style={styles.headerSubtitle}>
                Change the display name for "{device.name}"
              </ThemedText>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeButton} disabled={loading}>
              <Ionicons name="close" size={28} color={colorScheme === 'dark' ? '#fff' : '#000'} />
            </TouchableOpacity>
          </View>

          {/* Content */}
          <View style={styles.content}>
            <ThemedText style={styles.label}>Device Name</ThemedText>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5',
                  color: colorScheme === 'dark' ? '#fff' : '#000',
                  borderColor: error ? '#FF453A' : (colorScheme === 'dark' ? '#2c2c2e' : '#e5e5e5')
                }
              ]}
              value={newName}
              onChangeText={setNewName}
              placeholder="Enter new device name"
              placeholderTextColor={colorScheme === 'dark' ? '#666' : '#999'}
              editable={!loading}
              autoFocus
            />
            <ThemedText style={styles.hint}>
              Current name: <ThemedText style={styles.hintBold}>{device.name}</ThemedText>
            </ThemedText>

            {/* Error Message */}
            {error && (
              <View style={styles.errorContainer}>
                <Ionicons name="alert-circle" size={20} color="#FF453A" />
                <ThemedText style={styles.errorText}>{error}</ThemedText>
              </View>
            )}

            {/* Success Message */}
            {success && (
              <View style={styles.successContainer}>
                <Ionicons name="checkmark-circle" size={20} color="#34C759" />
                <ThemedText style={styles.successText}>Device renamed successfully!</ThemedText>
              </View>
            )}
          </View>

          {/* Footer Actions */}
          <View style={[styles.footer, { borderTopColor: colorScheme === 'dark' ? '#2c2c2e' : '#e5e5e5' }]}>
            <TouchableOpacity
              style={[styles.button, styles.cancelButton, { backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5' }]}
              onPress={onClose}
              disabled={loading}
            >
              <ThemedText style={styles.cancelButtonText}>Cancel</ThemedText>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.button,
                styles.submitButton,
                { 
                  backgroundColor: (!newName.trim() || newName.trim() === device.name || loading) ? '#555' : '#007AFF',
                  opacity: (!newName.trim() || newName.trim() === device.name || loading) ? 0.5 : 1
                }
              ]}
              onPress={handleSubmit}
              disabled={!newName.trim() || newName.trim() === device.name || loading}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <ThemedText style={styles.submitButtonText}>Rename Device</ThemedText>
              )}
            </TouchableOpacity>
          </View>
        </ThemedView>
      </KeyboardAvoidingView>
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
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  headerSubtitle: {
    fontSize: 14,
    opacity: 0.7,
    marginTop: 8,
  },
  closeButton: {
    padding: 8,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    padding: 12,
    borderRadius: 8,
    fontSize: 16,
    borderWidth: 1,
  },
  hint: {
    fontSize: 12,
    opacity: 0.6,
    marginTop: 8,
  },
  hintBold: {
    fontWeight: '600',
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FF453A20',
    padding: 12,
    borderRadius: 8,
    marginTop: 16,
  },
  errorText: {
    fontSize: 14,
    color: '#FF453A',
    flex: 1,
  },
  successContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#34C75920',
    padding: 12,
    borderRadius: 8,
    marginTop: 16,
  },
  successText: {
    fontSize: 14,
    color: '#34C759',
    flex: 1,
  },
  footer: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderTopWidth: 1,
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
  submitButton: {},
  submitButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
});

