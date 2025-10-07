import type { PluginInstance } from '@/api/types';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/contexts/AuthContext';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Linking,
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface PluginReadmeModalProps {
  visible: boolean;
  plugin: PluginInstance | null;
  onClose: () => void;
}

export function PluginReadmeModal({ visible, plugin, onClose }: PluginReadmeModalProps) {
  const { api } = useAuth();
  const colorScheme = useColorScheme();
  const insets = useSafeAreaInsets();
  const [readme, setReadme] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (visible && plugin) {
      loadReadme();
    } else {
      setReadme(null);
      setError(null);
    }
  }, [visible, plugin]);

  const loadReadme = async () => {
    if (!plugin || !api) return;

    try {
      setLoading(true);
      setError(null);
      setReadme(null);

      const response = await api.plugins.getReadme(plugin.manifest.id);

      if (response.success && response.data?.readme) {
        setReadme(response.data.readme);
      } else {
        setError('README not found for this plugin');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load README');
    } finally {
      setLoading(false);
    }
  };

  const renderMarkdown = (text: string) => {
    // Simple markdown rendering for React Native
    // Split by lines and apply basic formatting
    const lines = text.split('\n');
    const elements: JSX.Element[] = [];
    let currentCodeBlock: string[] = [];
    let inCodeBlock = false;
    let listItems: string[] = [];
    let inList = false;

    const flushList = () => {
      if (listItems.length > 0) {
        elements.push(
          <View key={`list-${elements.length}`} style={styles.list}>
            {listItems.map((item, idx) => (
              <View key={idx} style={styles.listItem}>
                <Text style={[styles.listBullet, { color: colorScheme === 'dark' ? '#fff' : '#000' }]}>
                  •{' '}
                </Text>
                <Text style={[styles.listItemText, { color: colorScheme === 'dark' ? '#fff' : '#000' }]}>
                  {item}
                </Text>
              </View>
            ))}
          </View>
        );
        listItems = [];
        inList = false;
      }
    };

    const flushCodeBlock = () => {
      if (currentCodeBlock.length > 0) {
        elements.push(
          <View key={`code-${elements.length}`} style={styles.codeBlock}>
            <Text style={styles.codeText}>{currentCodeBlock.join('\n')}</Text>
          </View>
        );
        currentCodeBlock = [];
      }
    };

    lines.forEach((line, index) => {
      // Code block detection
      if (line.trim().startsWith('```')) {
        if (inCodeBlock) {
          flushCodeBlock();
          inCodeBlock = false;
        } else {
          flushList();
          inCodeBlock = true;
        }
        return;
      }

      if (inCodeBlock) {
        currentCodeBlock.push(line);
        return;
      }

      // List items
      if (line.trim().match(/^[-*]\s+/)) {
        if (!inList) {
          inList = true;
        }
        listItems.push(line.trim().replace(/^[-*]\s+/, ''));
        return;
      } else if (inList) {
        flushList();
      }

      // Headers
      if (line.startsWith('# ')) {
        flushList();
        elements.push(
          <Text
            key={index}
            style={[styles.h1, { color: colorScheme === 'dark' ? '#fff' : '#000' }]}
          >
            {line.replace(/^#\s+/, '')}
          </Text>
        );
      } else if (line.startsWith('## ')) {
        flushList();
        elements.push(
          <Text
            key={index}
            style={[styles.h2, { color: colorScheme === 'dark' ? '#fff' : '#000' }]}
          >
            {line.replace(/^##\s+/, '')}
          </Text>
        );
      } else if (line.startsWith('### ')) {
        flushList();
        elements.push(
          <Text
            key={index}
            style={[styles.h3, { color: colorScheme === 'dark' ? '#fff' : '#000' }]}
          >
            {line.replace(/^###\s+/, '')}
          </Text>
        );
      }
      // Code inline
      else if (line.trim().startsWith('```') === false && line.includes('`')) {
        flushList();
        const parts = line.split('`');
        elements.push(
          <Text key={index} style={[styles.paragraph, { color: colorScheme === 'dark' ? '#fff' : '#000' }]}>
            {parts.map((part, i) =>
              i % 2 === 0 ? (
                part
              ) : (
                <Text key={i} style={styles.inlineCode}>
                  {part}
                </Text>
              )
            )}
          </Text>
        );
      }
      // Links
      else if (line.match(/\[([^\]]+)\]\(([^)]+)\)/)) {
        flushList();
        const match = line.match(/\[([^\]]+)\]\(([^)]+)\)/);
        if (match) {
          const [, linkText, url] = match;
          elements.push(
            <Text key={index} style={[styles.paragraph, { color: colorScheme === 'dark' ? '#fff' : '#000' }]}>
              {line.substring(0, line.indexOf('['))}
              <Text
                style={styles.link}
                onPress={() => Linking.openURL(url)}
              >
                {linkText}
              </Text>
              {line.substring(line.indexOf(')') + 1)}
            </Text>
          );
        }
      }
      // Bold text
      else if (line.includes('**')) {
        flushList();
        const parts = line.split('**');
        elements.push(
          <Text key={index} style={[styles.paragraph, { color: colorScheme === 'dark' ? '#fff' : '#000' }]}>
            {parts.map((part, i) =>
              i % 2 === 0 ? part : <Text key={i} style={styles.bold}>{part}</Text>
            )}
          </Text>
        );
      }
      // Regular paragraph
      else if (line.trim() !== '') {
        flushList();
        elements.push(
          <Text
            key={index}
            style={[styles.paragraph, { color: colorScheme === 'dark' ? '#fff' : '#000' }]}
          >
            {line}
          </Text>
        );
      }
      // Empty line
      else {
        flushList();
        elements.push(<View key={index} style={styles.spacing} />);
      }
    });

    // Flush remaining items
    flushList();
    flushCodeBlock();

    return elements;
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      onRequestClose={onClose}
    >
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
              name="book-outline"
              size={24}
              color={colorScheme === 'dark' ? '#fff' : '#000'}
            />
            <View style={styles.headerText}>
              <ThemedText type="defaultSemiBold">
                {plugin?.manifest.name} - README
              </ThemedText>
              <ThemedText style={styles.headerSubtitle}>
                v{plugin?.manifest.version}
              </ThemedText>
            </View>
          </View>
          <Pressable onPress={onClose} style={styles.closeButton}>
            <Ionicons
              name="close"
              size={24}
              color={colorScheme === 'dark' ? '#fff' : '#000'}
            />
          </Pressable>
        </View>

        {/* Content */}
        <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
          {loading && (
            <View style={styles.centerContainer}>
              <ActivityIndicator size="large" color="#007AFF" />
              <ThemedText style={styles.loadingText}>Loading README...</ThemedText>
            </View>
          )}

          {error && (
            <View
              style={[
                styles.errorContainer,
                { backgroundColor: colorScheme === 'dark' ? '#3a1f1f' : '#fee' },
              ]}
            >
              <Ionicons name="alert-circle" size={20} color="#FF453A" />
              <ThemedText style={[styles.errorText, { color: '#FF453A' }]}>
                {error}
              </ThemedText>
            </View>
          )}

          {readme && !loading && (
            <View style={styles.markdownContainer}>{renderMarkdown(readme)}</View>
          )}
        </ScrollView>

        {/* Footer */}
        {plugin && (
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
            <ThemedText style={styles.footerText}>
              Plugin ID:{' '}
              <Text style={styles.footerCode}>{plugin.manifest.id}</Text>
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
  closeButton: {
    padding: 4,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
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
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    gap: 8,
  },
  errorText: {
    flex: 1,
    fontSize: 14,
  },
  markdownContainer: {
    flex: 1,
  },
  h1: {
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e5e5',
  },
  h2: {
    fontSize: 20,
    fontWeight: '600',
    marginTop: 20,
    marginBottom: 10,
  },
  h3: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
  },
  paragraph: {
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 12,
  },
  codeBlock: {
    backgroundColor: '#1c1c1e',
    padding: 12,
    borderRadius: 8,
    marginVertical: 8,
  },
  codeText: {
    fontFamily: 'monospace',
    fontSize: 12,
    color: '#34C759',
    lineHeight: 18,
  },
  inlineCode: {
    fontFamily: 'monospace',
    backgroundColor: '#e5e5e5',
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: 4,
    fontSize: 13,
  },
  link: {
    color: '#007AFF',
    textDecorationLine: 'underline',
  },
  bold: {
    fontWeight: 'bold',
  },
  list: {
    marginVertical: 8,
  },
  listItem: {
    flexDirection: 'row',
    marginBottom: 4,
    paddingLeft: 8,
  },
  listBullet: {
    marginRight: 8,
    fontSize: 14,
  },
  listItemText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  spacing: {
    height: 8,
  },
  footer: {
    paddingHorizontal: 16,
    paddingTop: 16,
    borderTopWidth: 1,
  },
  footerText: {
    fontSize: 12,
    opacity: 0.7,
  },
  footerCode: {
    fontFamily: 'monospace',
    fontSize: 11,
  },
});

