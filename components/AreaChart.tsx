import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop, Text as SvgText } from 'react-native-svg';

interface DataPoint {
  x: number;
  y: number;
  label?: string;
}

interface AreaChartProps {
  data: DataPoint[];
  width: number;
  height: number;
  color?: string;
  strokeWidth?: number;
  isDark?: boolean;
}

export function AreaChart({
  data,
  width,
  height,
  color = '#007AFF',
  strokeWidth = 2,
  isDark = false,
}: AreaChartProps) {
  if (data.length === 0) return null;

  // Calculate padding and dimensions
  const paddingTop = 20;
  const paddingBottom = 40;
  const paddingLeft = 50;
  const paddingRight = 20;
  const chartWidth = width - paddingLeft - paddingRight;
  const chartHeight = height - paddingTop - paddingBottom;

  // Find min and max values
  const yValues = data.map(d => d.y);
  const minY = Math.min(...yValues);
  const maxY = Math.max(...yValues);
  const yRange = maxY - minY || 1;

  // Add some padding to the Y range
  const yPadding = yRange * 0.1;
  const adjustedMinY = minY - yPadding;
  const adjustedMaxY = maxY + yPadding;
  const adjustedYRange = adjustedMaxY - adjustedMinY;

  // Scale functions
  const scaleX = (index: number) => {
    return paddingLeft + (index / (data.length - 1)) * chartWidth;
  };

  const scaleY = (value: number) => {
    const normalized = (value - adjustedMinY) / adjustedYRange;
    return paddingTop + chartHeight - normalized * chartHeight;
  };

  // Generate smooth path using quadratic bezier curves
  const generateSmoothPath = () => {
    if (data.length === 0) return '';

    let path = `M ${scaleX(0)} ${scaleY(data[0].y)}`;

    for (let i = 0; i < data.length - 1; i++) {
      const x1 = scaleX(i);
      const y1 = scaleY(data[i].y);
      const x2 = scaleX(i + 1);
      const y2 = scaleY(data[i + 1].y);

      // Control point for smooth curve
      const cx = (x1 + x2) / 2;
      
      path += ` Q ${cx} ${y1}, ${x2} ${y2}`;
    }

    return path;
  };

  // Generate area path (path to bottom)
  const generateAreaPath = () => {
    const linePath = generateSmoothPath();
    const lastX = scaleX(data.length - 1);
    const bottomY = paddingTop + chartHeight;
    const firstX = scaleX(0);

    return `${linePath} L ${lastX} ${bottomY} L ${firstX} ${bottomY} Z`;
  };

  // Generate Y-axis labels
  const yAxisLabels = () => {
    const numLabels = 5;
    const labels = [];
    
    for (let i = 0; i < numLabels; i++) {
      const value = adjustedMinY + (adjustedYRange * i) / (numLabels - 1);
      const y = scaleY(value);
      
      labels.push({
        value: value.toFixed(1),
        y: y,
      });
    }
    
    return labels;
  };

  const gridColor = isDark ? '#333' : '#eee';
  const axisColor = isDark ? '#666' : '#ccc';
  const textColor = isDark ? '#999' : '#666';

  return (
    <View style={styles.container}>
      <Svg width={width} height={height}>
        {/* Define gradient for area fill */}
        <Defs>
          <LinearGradient id="areaGradient" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor={color} stopOpacity="0.3" />
            <Stop offset="100%" stopColor={color} stopOpacity="0.05" />
          </LinearGradient>
        </Defs>

        {/* Grid lines */}
        {yAxisLabels().map((label, index) => (
          <Line
            key={`grid-${index}`}
            x1={paddingLeft}
            y1={label.y}
            x2={paddingLeft + chartWidth}
            y2={label.y}
            stroke={gridColor}
            strokeWidth="1"
            strokeDasharray="3,3"
          />
        ))}

        {/* Y-axis labels */}
        {yAxisLabels().map((label, index) => (
          <SvgText
            key={`y-label-${index}`}
            x={paddingLeft - 10}
            y={label.y + 4}
            fill={textColor}
            fontSize="10"
            textAnchor="end"
          >
            {label.value}
          </SvgText>
        ))}

        {/* Area fill */}
        <Path
          d={generateAreaPath()}
          fill="url(#areaGradient)"
        />

        {/* Line stroke */}
        <Path
          d={generateSmoothPath()}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
        />

        {/* X-axis */}
        <Line
          x1={paddingLeft}
          y1={paddingTop + chartHeight}
          x2={paddingLeft + chartWidth}
          y2={paddingTop + chartHeight}
          stroke={axisColor}
          strokeWidth="1"
        />

        {/* Y-axis */}
        <Line
          x1={paddingLeft}
          y1={paddingTop}
          x2={paddingLeft}
          y2={paddingTop + chartHeight}
          stroke={axisColor}
          strokeWidth="1"
        />

        {/* Data point dots (optional, shown for first and last points) */}
        <Circle
          cx={scaleX(0)}
          cy={scaleY(data[0].y)}
          r="3"
          fill={color}
        />
        <Circle
          cx={scaleX(data.length - 1)}
          cy={scaleY(data[data.length - 1].y)}
          r="3"
          fill={color}
        />
      </Svg>

      {/* X-axis labels (below the chart) */}
      <View style={styles.xAxisLabels}>
        <Text style={[styles.xAxisLabel, { color: textColor }]}>
          {data.length > 0 ? 'Start' : ''}
        </Text>
        <Text style={[styles.xAxisLabel, { color: textColor }]}>
          {data.length > 0 ? 'End' : ''}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
  xAxisLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 50,
    marginTop: -30,
  },
  xAxisLabel: {
    fontSize: 10,
  },
});

