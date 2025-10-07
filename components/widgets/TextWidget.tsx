import { ThemedText } from '@/components/themed-text';
import type { WidgetConfig } from '@/types/dashboard';
import { StyleSheet, View } from 'react-native';

interface TextWidgetProps {
  config: WidgetConfig;
  title: string;
}

export function TextWidget({ config, title }: TextWidgetProps) {
  return (
    <View style={styles.container}>
      <ThemedText
        style={[
          styles.text,
          {
            fontSize: config.fontSize || 14,
            textAlign: config.textAlign || 'center',
          },
        ]}
      >
        {config.text || 'No text configured'}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 8,
  },
  text: {
    lineHeight: 18,
  },
});

