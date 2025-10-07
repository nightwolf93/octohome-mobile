import type { ActionParameter } from '@/api/types';
import { ThemedText } from '@/components/themed-text';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useEffect, useState } from 'react';
import {
    ScrollView,
    StyleSheet,
    Switch,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';

interface ActionParametersFormProps {
  parameters: ActionParameter[];
  initialValues?: Record<string, any>;
  onChange: (parameters: Record<string, any>) => void;
}

export function ActionParametersForm({
  parameters,
  initialValues = {},
  onChange,
}: ActionParametersFormProps) {
  const colorScheme = useColorScheme();
  const [values, setValues] = useState<Record<string, any>>({});

  useEffect(() => {
    // Initialize values with defaults
    const newValues: Record<string, any> = {};
    parameters.forEach((param) => {
      if (param.name in initialValues) {
        newValues[param.name] = initialValues[param.name];
      } else if (param.default !== undefined) {
        newValues[param.name] = param.default;
      }
    });
    setValues(newValues);
  }, [parameters, initialValues]);

  const handleValueChange = (paramName: string, value: any) => {
    const newValues = { ...values, [paramName]: value };
    setValues(newValues);
    onChange(newValues);
  };

  const renderParameterField = (param: ActionParameter) => {
    const value = values[param.name];

    switch (param.type) {
      case 'boolean':
        return (
          <View style={styles.parameterField} key={param.name}>
            <View style={styles.booleanRow}>
              <View style={{ flex: 1 }}>
                <ThemedText style={styles.parameterLabel}>
                  {param.description || param.name}
                  {param.required && <ThemedText style={styles.required}> *</ThemedText>}
                </ThemedText>
              </View>
              <Switch
                value={value || false}
                onValueChange={(checked) => handleValueChange(param.name, checked)}
                trackColor={{ false: '#767577', true: '#007AFF' }}
                thumbColor={colorScheme === 'dark' ? '#f4f3f4' : '#fff'}
              />
            </View>
          </View>
        );

      case 'number':
        return (
          <View style={styles.parameterField} key={param.name}>
            <ThemedText style={styles.parameterLabel}>
              {param.description || param.name}
              {param.required && <ThemedText style={styles.required}> *</ThemedText>}
            </ThemedText>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
                  color: colorScheme === 'dark' ? '#fff' : '#000',
                },
              ]}
              value={value?.toString() || ''}
              onChangeText={(text) => handleValueChange(param.name, parseFloat(text) || 0)}
              keyboardType="numeric"
              placeholder={param.default?.toString() || '0'}
              placeholderTextColor="#999"
            />
            {(param.min !== undefined || param.max !== undefined) && (
              <ThemedText style={styles.hint}>
                {param.min !== undefined && param.max !== undefined
                  ? `Range: ${param.min} - ${param.max}`
                  : param.min !== undefined
                  ? `Min: ${param.min}`
                  : `Max: ${param.max}`}
              </ThemedText>
            )}
          </View>
        );

      case 'string':
        // If options are provided, show selectable buttons
        if (param.options && param.options.length > 0) {
          return (
            <View style={styles.parameterField} key={param.name}>
              <ThemedText style={styles.parameterLabel}>
                {param.description || param.name}
                {param.required && <ThemedText style={styles.required}> *</ThemedText>}
              </ThemedText>
              <View style={styles.optionsContainer}>
                {param.options.map((option) => (
                  <TouchableOpacity
                    key={option}
                    style={[
                      styles.optionButton,
                      {
                        backgroundColor:
                          value === option
                            ? '#007AFF'
                            : colorScheme === 'dark'
                            ? '#2c2c2e'
                            : '#f5f5f5',
                      },
                    ]}
                    onPress={() => handleValueChange(param.name, option)}
                  >
                    <ThemedText
                      style={[
                        styles.optionText,
                        { color: value === option ? '#fff' : colorScheme === 'dark' ? '#fff' : '#000' },
                      ]}
                    >
                      {option}
                    </ThemedText>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          );
        }

        // Regular text input
        return (
          <View style={styles.parameterField} key={param.name}>
            <ThemedText style={styles.parameterLabel}>
              {param.description || param.name}
              {param.required && <ThemedText style={styles.required}> *</ThemedText>}
            </ThemedText>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
                  color: colorScheme === 'dark' ? '#fff' : '#000',
                },
              ]}
              value={value?.toString() || ''}
              onChangeText={(text) => handleValueChange(param.name, text)}
              placeholder={param.default?.toString() || ''}
              placeholderTextColor="#999"
            />
          </View>
        );

      case 'array':
      case 'object':
        return (
          <View style={styles.parameterField} key={param.name}>
            <ThemedText style={styles.parameterLabel}>
              {param.description || param.name} (JSON)
              {param.required && <ThemedText style={styles.required}> *</ThemedText>}
            </ThemedText>
            <TextInput
              style={[
                styles.input,
                styles.textArea,
                {
                  backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
                  color: colorScheme === 'dark' ? '#fff' : '#000',
                },
              ]}
              value={
                typeof value === 'string'
                  ? value
                  : JSON.stringify(value || (param.type === 'array' ? [] : {}), null, 2)
              }
              onChangeText={(text) => {
                try {
                  const parsed = JSON.parse(text);
                  handleValueChange(param.name, parsed);
                } catch {
                  // Keep the string value for now
                  handleValueChange(param.name, text);
                }
              }}
              placeholder={param.type === 'array' ? '[]' : '{}'}
              placeholderTextColor="#999"
              multiline
              numberOfLines={4}
            />
          </View>
        );

      default:
        return (
          <View style={styles.parameterField} key={param.name}>
            <ThemedText style={styles.parameterLabel}>
              {param.description || param.name}
              {param.required && <ThemedText style={styles.required}> *</ThemedText>}
            </ThemedText>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
                  color: colorScheme === 'dark' ? '#fff' : '#000',
                },
              ]}
              value={value?.toString() || ''}
              onChangeText={(text) => handleValueChange(param.name, text)}
              placeholder={param.default?.toString() || ''}
              placeholderTextColor="#999"
            />
          </View>
        );
    }
  };

  if (parameters.length === 0) {
    return (
      <View style={styles.noParametersContainer}>
        <ThemedText style={styles.noParametersText}>
          No parameters required for this action
        </ThemedText>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} nestedScrollEnabled>
      <ThemedText style={styles.sectionTitle}>Action Parameters</ThemedText>
      {parameters.map((param) => renderParameterField(param))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 16,
  },
  parameterField: {
    marginBottom: 16,
  },
  parameterLabel: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
  },
  required: {
    color: '#FF453A',
  },
  input: {
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  hint: {
    fontSize: 11,
    opacity: 0.6,
    marginTop: 4,
  },
  booleanRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  optionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  optionButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  optionText: {
    fontSize: 13,
    fontWeight: '600',
  },
  noParametersContainer: {
    padding: 16,
    alignItems: 'center',
  },
  noParametersText: {
    fontSize: 13,
    opacity: 0.6,
    textAlign: 'center',
  },
});

