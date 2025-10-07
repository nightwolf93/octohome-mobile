import { ThemedText } from '@/components/themed-text';
import type { WidgetConfig } from '@/types/dashboard';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

interface ClockWidgetProps {
  config: WidgetConfig;
  title: string;
}

export function ClockWidget({ config, title }: ClockWidgetProps) {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const interval = setInterval(() => {
      setTime(new Date());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  return (
    <View style={styles.container}>
      <ThemedText style={styles.time}>
        {time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
      </ThemedText>
      <ThemedText style={styles.date}>
        {time.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 6,
  },
  time: {
    fontSize: 32,
    fontWeight: 'bold',
  },
  date: {
    fontSize: 12,
    opacity: 0.7,
    marginTop: 3,
  },
});

