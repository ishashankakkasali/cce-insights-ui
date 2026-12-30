import { useState } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { CHART_COLORS } from '../../utils/colors';

interface EventTrendChartProps {
  data: { period: string; total: number; byResourceType: Record<string, number> }[];
  height?: number;
}

interface TrendTooltipEntry { name?: string | number; value?: unknown; color?: string }

/**
 * The hover card. With 13 resource types the default card is a tall single column that spills out
 * of the chart onto the cards below it; this one gives the period and its total, then only the
 * types the period had, largest first, in two columns.
 */
function TrendTooltip({ active, payload, label }: {
  active?: boolean; payload?: TrendTooltipEntry[]; label?: string | number;
}) {
  if (!active || !payload?.length) return null;
  const rows = payload
    .map((p) => ({ name: String(p.name ?? ''), value: Number(p.value) || 0, color: p.color }))
    .filter((r) => r.value > 0)
    .sort((a, b) => b.value - a.value);
  const total = rows.reduce((sum, r) => sum + r.value, 0);
  const byType = rows.length > 1;
  return (
    <div className="max-w-md rounded-md border border-gray-200 bg-white/95 px-3 py-2 text-xs shadow-md">
      <div className="mb-1 flex items-baseline justify-between gap-4">
        <span className="font-medium text-gray-900">{label}</span>
        <span className="text-gray-600">{total.toLocaleString()} events</span>
      </div>
      {byType && (
        <ul className="grid grid-cols-2 gap-x-4 gap-y-0.5">
          {rows.map((r) => (
            <li key={r.name} className="flex items-center justify-between gap-2">
              <span className="flex min-w-0 items-center gap-1.5">
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: r.color }} />
                <span className="truncate text-gray-700">{r.name}</span>
              </span>
              <span className="tabular-nums text-gray-900">{r.value.toLocaleString()}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function EventTrendChart({ data, height = 280 }: EventTrendChartProps) {
  const [view, setView] = useState<'combined' | 'byType'>('combined');
  const resourceTypes = Array.from(
    new Set(data.flatMap((d) => Object.keys(d.byResourceType ?? {})))
  );

  return (
    <div>
      <div className="flex justify-end gap-1 mb-2">
        {(['combined', 'byType'] as const).map((v) => (
          <button
            key={v}
            onClick={() => setView(v)}
            className={`px-3 py-1 text-xs rounded-md border transition-colors ${
              view === v
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'
            }`}
          >
            {v === 'combined' ? 'Combined' : 'By Resource Type'}
          </button>
        ))}
      </div>
      <ResponsiveContainer width="100%" height={height}>
        <LineChart data={data}>
          <XAxis dataKey="period" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
          <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} width={50} />
          <Tooltip
            content={<TrendTooltip />}
            allowEscapeViewBox={{ x: false, y: false }}
            wrapperStyle={{ zIndex: 20, outline: 'none' }}
          />
          <Legend />
          {view === 'combined' ? (
            <Line
              type="monotone"
              dataKey="total"
              stroke="#2563eb"
              strokeWidth={2}
              dot={{ r: 3 }}
              name="Total Events"
            />
          ) : (
            resourceTypes.map((rt, i) => (
              <Line
                key={rt}
                type="monotone"
                dataKey={`byResourceType.${rt}`}
                stroke={CHART_COLORS.resourceTypes[i % CHART_COLORS.resourceTypes.length]}
                strokeWidth={2}
                dot={{ r: 3 }}
                name={rt}
              />
            ))
          )}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
