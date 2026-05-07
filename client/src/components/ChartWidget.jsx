

import {
  ResponsiveContainer,
  BarChart, Bar,
  LineChart, Line,
  AreaChart, Area,
  PieChart, Pie, Cell,
  Tooltip, Legend,
  CartesianGrid, XAxis, YAxis,
} from 'recharts';
import React, { memo } from 'react';
import { BarChart3, LineChart as LineIcon, PieChart as PieIcon, TrendingUp, Circle } from 'lucide-react';

const CHART_COLORS = [
  '#6366f1',
  '#8b5cf6',
  '#06b6d4',
  '#10b981',
  '#f59e0b',
  '#ef4444',
  '#ec4899',
  '#14b8a6',
];

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-surface-800 border border-white/10 rounded-lg px-3 py-2 shadow-xl">
      <p className="text-xs text-gray-400 mb-1">{label}</p>
      {payload.map((entry, i) => (
        <p key={i} className="text-sm font-medium" style={{ color: entry.color }}>
          {entry.name}: {typeof entry.value === 'number' ? entry.value.toLocaleString() : entry.value}
        </p>
      ))}
    </div>
  );
};

export function getChartIcon(type) {
  switch (type) {
    case 'bar': return BarChart3;
    case 'line': return LineIcon;
    case 'pie': return PieIcon;
    case 'area': return TrendingUp;
    case 'doughnut': return Circle;
    default: return BarChart3;
  }
}

export default memo(function ChartWidget({ widget, data }) {
  const { type, config } = widget;
  const xColumn = config?.x_column;
  const yColumns = config?.y_columns || (config?.y_column ? [config.y_column] : []);
  const colors = config?.colors || CHART_COLORS;

  if (!data || data.length === 0 || !xColumn || yColumns.length === 0) {
    const Icon = getChartIcon(type);
    return (
      <div className="flex flex-col items-center justify-center h-full text-gray-500">
        <Icon className="w-10 h-10 mb-2 opacity-30" />
        <p className="text-sm">No data configured</p>
        <p className="text-xs text-gray-600 mt-1">Click settings to bind a dataset</p>
      </div>
    );
  }

  const chartData = data.slice(0, 100);

  const axisProps = {
    tick: { fill: '#94a3b8', fontSize: 11 },
    axisLine: { stroke: '#334155' },
    tickLine: { stroke: '#334155' },
  };

  switch (type) {
    case 'bar':
      return (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis dataKey={xColumn} {...axisProps} />
            <YAxis {...axisProps} />
            <Tooltip content={<CustomTooltip />} />
            {yColumns.length > 1 && <Legend />}
            {yColumns.map((col, i) => (
              <Bar
                key={col}
                dataKey={col}
                fill={colors[i % colors.length]}
                radius={[4, 4, 0, 0]}
                maxBarSize={50}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      );

    case 'line':
      return (
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis dataKey={xColumn} {...axisProps} />
            <YAxis {...axisProps} />
            <Tooltip content={<CustomTooltip />} />
            {yColumns.length > 1 && <Legend />}
            {yColumns.map((col, i) => (
              <Line
                key={col}
                type="monotone"
                dataKey={col}
                stroke={colors[i % colors.length]}
                strokeWidth={2}
                dot={{ r: 3, fill: colors[i % colors.length] }}
                activeDot={{ r: 5 }}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      );

    case 'area':
      return (
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
            <defs>
              {yColumns.map((col, i) => (
                <linearGradient key={col} id={`gradient-${col}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={colors[i % colors.length]} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={colors[i % colors.length]} stopOpacity={0} />
                </linearGradient>
              ))}
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis dataKey={xColumn} {...axisProps} />
            <YAxis {...axisProps} />
            <Tooltip content={<CustomTooltip />} />
            {yColumns.length > 1 && <Legend />}
            {yColumns.map((col, i) => (
              <Area
                key={col}
                type="monotone"
                dataKey={col}
                stroke={colors[i % colors.length]}
                strokeWidth={2}
                fill={`url(#gradient-${col})`}
              />
            ))}
          </AreaChart>
        </ResponsiveContainer>
      );

    case 'pie':
    case 'doughnut': {

      const yCol = yColumns[0];
      const pieData = chartData
        .filter((row) => row[yCol] != null && !isNaN(Number(row[yCol])))
        .slice(0, 12)
        .map((row) => ({
          name: String(row[xColumn] ?? 'Unknown'),
          value: Number(row[yCol]),
        }));

      return (
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={pieData}
              cx="50%"
              cy="50%"
              innerRadius={type === 'doughnut' ? '50%' : 0}
              outerRadius="75%"
              paddingAngle={2}
              dataKey="value"
              label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
              labelLine={{ stroke: '#475569' }}
            >
              {pieData.map((_, i) => (
                <Cell key={i} fill={colors[i % colors.length]} />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
          </PieChart>
        </ResponsiveContainer>
      );
    }

    default:
      return (
        <div className="flex items-center justify-center h-full text-gray-500">
          <p className="text-sm">Unknown chart type: {type}</p>
        </div>
      );
  }
});
