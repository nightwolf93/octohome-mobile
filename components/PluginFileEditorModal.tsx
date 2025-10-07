import type { EditableFile } from '@/api/services/plugins';
import type { PluginInstance } from '@/api/types';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/contexts/AuthContext';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface PluginFileEditorModalProps {
  visible: boolean;
  plugin: PluginInstance | null;
  onClose: () => void;
}

export function PluginFileEditorModal({
  visible,
  plugin,
  onClose,
}: PluginFileEditorModalProps) {
  const { api } = useAuth();
  const colorScheme = useColorScheme();
  const insets = useSafeAreaInsets();
  const [editableFiles, setEditableFiles] = useState<EditableFile[]>([]);
  const [selectedFile, setSelectedFile] = useState<string>('');
  const [fileContent, setFileContent] = useState<string>('');
  const [originalContent, setOriginalContent] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [hasChanges, setHasChanges] = useState(false);
  const [showFileSelector, setShowFileSelector] = useState(false);

  useEffect(() => {
    if (visible && plugin) {
      loadEditableFiles();
    } else {
      resetState();
    }
  }, [visible, plugin]);

  useEffect(() => {
    setHasChanges(fileContent !== originalContent);
  }, [fileContent, originalContent]);

  const resetState = () => {
    setEditableFiles([]);
    setSelectedFile('');
    setFileContent('');
    setOriginalContent('');
    setError(null);
    setSuccessMessage(null);
    setHasChanges(false);
    setShowFileSelector(false);
  };

  const loadEditableFiles = async () => {
    if (!plugin || !api) return;

    try {
      setLoading(true);
      setError(null);

      const response = await api.plugins.getEditableFiles(plugin.manifest.id);

      if (response.success && response.data) {
        const files = response.data.editable_files || [];
        setEditableFiles(files);

        if (files.length > 0) {
          const firstFile = files[0];
          setSelectedFile(firstFile.path);
          await loadFileContent(firstFile.path);
        } else {
          setError('No editable files available for this plugin');
        }
      } else {
        setError(response.error || 'Failed to load editable files');
        setEditableFiles([]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error occurred');
      setEditableFiles([]);
    } finally {
      setLoading(false);
    }
  };

  const loadFileContent = async (filepath: string) => {
    if (!plugin || !api) return;

    try {
      setLoading(true);
      setError(null);
      setSuccessMessage(null);

      const response = await api.plugins.getFileContent(plugin.manifest.id, filepath);

      if (response.success && response.data) {
        setFileContent(response.data.content);
        setOriginalContent(response.data.content);
      } else {
        setError(response.error || 'Failed to load file content');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleFileSelect = async (filepath: string) => {
    if (hasChanges) {
      Alert.alert(
        'Unsaved Changes',
        'You have unsaved changes. Are you sure you want to switch files? Your changes will be lost.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Discard',
            style: 'destructive',
            onPress: () => {
              setSelectedFile(filepath);
              loadFileContent(filepath);
              setShowFileSelector(false);
            },
          },
        ]
      );
      return;
    }

    setSelectedFile(filepath);
    await loadFileContent(filepath);
    setShowFileSelector(false);
  };

  const saveFile = async () => {
    if (!plugin || !selectedFile || !api) return;

    try {
      setSaving(true);
      setError(null);
      setSuccessMessage(null);

      const response = await api.plugins.saveFileContent(
        plugin.manifest.id,
        selectedFile,
        fileContent
      );

      if (response.success) {
        setOriginalContent(fileContent);
        setSuccessMessage('File saved successfully');

        setTimeout(() => setSuccessMessage(null), 3000);
      } else {
        setError(response.error || 'Failed to save file');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error occurred');
    } finally {
      setSaving(false);
    }
  };

  const revertChanges = () => {
    if (hasChanges) {
      Alert.alert(
        'Revert Changes',
        'Are you sure you want to revert all changes? This action cannot be undone.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Revert',
            style: 'destructive',
            onPress: () => setFileContent(originalContent),
          },
        ]
      );
    }
  };

  const refreshFile = async () => {
    if (hasChanges) {
      Alert.alert(
        'Unsaved Changes',
        'You have unsaved changes. Are you sure you want to refresh? Your changes will be lost.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Refresh',
            style: 'destructive',
            onPress: () => {
              if (selectedFile) {
                loadFileContent(selectedFile);
              }
            },
          },
        ]
      );
      return;
    }

    if (selectedFile) {
      await loadFileContent(selectedFile);
    }
  };

  const getSelectedFileInfo = () => {
    return editableFiles.find((file) => file.path === selectedFile);
  };

  const handleClose = () => {
    if (hasChanges) {
      Alert.alert(
        'Unsaved Changes',
        'You have unsaved changes. Are you sure you want to close? Your changes will be lost.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Close', style: 'destructive', onPress: onClose },
        ]
      );
      return;
    }
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={false} onRequestClose={handleClose}>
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
          <View style={styles.headerContent}>
            <Ionicons
              name="code-slash"
              size={24}
              color={colorScheme === 'dark' ? '#fff' : '#000'}
            />
            <View style={styles.headerText}>
              <ThemedText type="defaultSemiBold">File Editor</ThemedText>
              <ThemedText style={styles.headerSubtitle}>{plugin?.manifest.name}</ThemedText>
            </View>
            {hasChanges && (
              <View style={styles.unsavedBadge}>
                <ThemedText style={styles.unsavedText}>Unsaved</ThemedText>
              </View>
            )}
          </View>
          <Pressable onPress={handleClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color={colorScheme === 'dark' ? '#fff' : '#000'} />
          </Pressable>
        </View>

        {/* Toolbar */}
        <View
          style={[
            styles.toolbar,
            {
              backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f9f9f9',
              borderBottomColor: colorScheme === 'dark' ? '#3a3a3c' : '#e5e5e5',
            },
          ]}
        >
          {editableFiles.length > 0 && (
            <TouchableOpacity
              style={[
                styles.fileSelector,
                { backgroundColor: colorScheme === 'dark' ? '#3a3a3c' : '#fff' },
              ]}
              onPress={() => setShowFileSelector(!showFileSelector)}
            >
              <Ionicons
                name="document-text"
                size={16}
                color={colorScheme === 'dark' ? '#fff' : '#000'}
              />
              <ThemedText style={styles.fileSelectorText} numberOfLines={1}>
                {getSelectedFileInfo()?.name || 'Select file...'}
              </ThemedText>
              <Ionicons
                name={showFileSelector ? 'chevron-up' : 'chevron-down'}
                size={16}
                color={colorScheme === 'dark' ? '#fff' : '#000'}
              />
            </TouchableOpacity>
          )}

          <View style={styles.toolbarActions}>
            <TouchableOpacity
              style={[styles.toolbarButton, !hasChanges && styles.toolbarButtonDisabled]}
              onPress={revertChanges}
              disabled={!hasChanges || loading || saving}
            >
              <Ionicons name="arrow-undo" size={18} color={hasChanges ? '#007AFF' : '#999'} />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.toolbarButton, !selectedFile && styles.toolbarButtonDisabled]}
              onPress={refreshFile}
              disabled={!selectedFile || loading || saving}
            >
              <Ionicons name="refresh" size={18} color={selectedFile ? '#007AFF' : '#999'} />
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.saveButton,
                (!hasChanges || !selectedFile || loading || saving) && styles.saveButtonDisabled,
              ]}
              onPress={saveFile}
              disabled={!hasChanges || !selectedFile || loading || saving}
            >
              {saving ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Ionicons name="save" size={18} color="#fff" />
              )}
              <ThemedText style={styles.saveButtonText}>Save</ThemedText>
            </TouchableOpacity>
          </View>
        </View>

        {/* File Selector Dropdown */}
        {showFileSelector && editableFiles.length > 0 && (
          <ScrollView
            style={[
              styles.fileSelectorDropdown,
              { backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#fff' },
            ]}
          >
            {editableFiles.map((file) => (
              <TouchableOpacity
                key={file.path}
                style={[
                  styles.fileSelectorItem,
                  selectedFile === file.path && styles.fileSelectorItemSelected,
                  {
                    backgroundColor:
                      selectedFile === file.path
                        ? colorScheme === 'dark'
                          ? '#007AFF20'
                          : '#007AFF10'
                        : 'transparent',
                  },
                ]}
                onPress={() => handleFileSelect(file.path)}
              >
                <View style={styles.fileSelectorItemContent}>
                  <ThemedText type="defaultSemiBold">{file.name}</ThemedText>
                  <ThemedText style={styles.fileSelectorItemPath}>{file.path}</ThemedText>
                  {file.description && (
                    <ThemedText style={styles.fileSelectorItemDesc}>{file.description}</ThemedText>
                  )}
                </View>
                {selectedFile === file.path && (
                  <Ionicons name="checkmark" size={20} color="#007AFF" />
                )}
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        {/* Messages */}
        {error && (
          <View
            style={[
              styles.messageContainer,
              styles.errorContainer,
              { backgroundColor: colorScheme === 'dark' ? '#3a1f1f' : '#fee' },
            ]}
          >
            <Ionicons name="alert-circle" size={16} color="#FF453A" />
            <ThemedText style={[styles.messageText, { color: '#FF453A' }]}>{error}</ThemedText>
          </View>
        )}

        {successMessage && (
          <View
            style={[
              styles.messageContainer,
              styles.successContainer,
              { backgroundColor: colorScheme === 'dark' ? '#1f3a1f' : '#efe' },
            ]}
          >
            <Ionicons name="checkmark-circle" size={16} color="#34C759" />
            <ThemedText style={[styles.messageText, { color: '#34C759' }]}>
              {successMessage}
            </ThemedText>
          </View>
        )}

        {/* Editor Content */}
        <ScrollView style={styles.content}>
          {loading && !selectedFile ? (
            <View style={styles.centerContainer}>
              <ActivityIndicator size="large" color="#007AFF" />
              <ThemedText style={styles.loadingText}>Loading files...</ThemedText>
            </View>
          ) : !selectedFile ? (
            <View style={styles.centerContainer}>
              <Ionicons name="document-text-outline" size={64} color="#999" />
              <ThemedText style={styles.emptyText}>Select a file to edit</ThemedText>
              <ThemedText style={styles.emptySubtext}>
                Choose a file from the dropdown above
              </ThemedText>
            </View>
          ) : (
            <TextInput
              style={[
                styles.editor,
                {
                  backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#fff',
                  color: colorScheme === 'dark' ? '#fff' : '#000',
                },
              ]}
              value={fileContent}
              onChangeText={setFileContent}
              multiline
              autoCorrect={false}
              autoCapitalize="none"
              spellCheck={false}
              editable={!loading && !saving}
              textAlignVertical="top"
            />
          )}
        </ScrollView>

        {/* File Info */}
        {selectedFile && getSelectedFileInfo() && (
          <View
            style={[
              styles.footer,
              {
                backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5',
                borderTopColor: colorScheme === 'dark' ? '#2c2c2e' : '#e5e5e5',
                paddingBottom: insets.bottom + 12,
              },
            ]}
          >
            <ThemedText style={styles.footerText}>
              {getSelectedFileInfo()?.description || selectedFile}
            </ThemedText>
          </View>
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
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  headerText: {
    flex: 1,
  },
  headerSubtitle: {
    fontSize: 12,
    opacity: 0.6,
    marginTop: 2,
  },
  unsavedBadge: {
    backgroundColor: '#FF453A',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  unsavedText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '600',
  },
  closeButton: {
    padding: 4,
  },
  toolbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: 1,
    gap: 12,
  },
  fileSelector: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 8,
    gap: 8,
    borderWidth: 1,
    borderColor: '#007AFF',
  },
  fileSelectorText: {
    flex: 1,
    fontSize: 13,
  },
  toolbarActions: {
    flexDirection: 'row',
    gap: 8,
  },
  toolbarButton: {
    padding: 8,
    borderRadius: 6,
  },
  toolbarButtonDisabled: {
    opacity: 0.3,
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#007AFF',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    gap: 6,
  },
  saveButtonDisabled: {
    opacity: 0.5,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
  },
  fileSelectorDropdown: {
    maxHeight: 300,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e5e5',
  },
  fileSelectorItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e5e520',
  },
  fileSelectorItemSelected: {},
  fileSelectorItemContent: {
    flex: 1,
  },
  fileSelectorItemPath: {
    fontSize: 11,
    opacity: 0.6,
    marginTop: 2,
  },
  fileSelectorItemDesc: {
    fontSize: 11,
    opacity: 0.5,
    marginTop: 4,
    fontStyle: 'italic',
  },
  messageContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 8,
  },
  errorContainer: {},
  successContainer: {},
  messageText: {
    flex: 1,
    fontSize: 13,
  },
  content: {
    flex: 1,
  },
  centerContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 13,
    opacity: 0.6,
    marginTop: 8,
    textAlign: 'center',
  },
  editor: {
    flex: 1,
    fontFamily: 'monospace',
    fontSize: 13,
    lineHeight: 20,
    padding: 16,
    minHeight: 400,
  },
  footer: {
    paddingHorizontal: 12,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  footerText: {
    fontSize: 11,
    opacity: 0.7,
  },
});

