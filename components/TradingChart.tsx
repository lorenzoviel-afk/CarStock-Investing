
import React from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { PricePoint } from '../types';

interface TradingChartProps {
  data: PricePoint[];
  color: string;
  currencySymbol: string;
}

const TradingChart: React.FC<TradingChartProps> = ({ data, color, currencySymbol }) => {
  // Format timestamp to HH:mm:ss
  const formatTime = (time: number) => {
    return new Date(time).toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  const formatCurrency = (val: number) => {
    if (val >= 1000000) return `${currencySymbol}${(val / 1000000).toFixed(2)}M`;
    if (val >= 1000) return `${currencySymbol}${(val / 1000).toFixed(1)}k`;
    return `${currencySymbol}${val}`;
  };

  return (
    <div className="w-full h-full min-h-[300px] bg-trade-panel rounded-lg border border-slate-700 shadow-xl overflow-hidden">
      <div className="p-4 border-b border-slate-700 flex justify-between items-center">
        <h3 className="text-slate-400 text-xs font-mono uppercase tracking-widest">Live Market Action</h3>
        <span className="flex items-center gap-2 text-xs font-mono text-slate-500">
          <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
          LIVE
        </span>
      </div>
      <div className="w-full h-[300px] p-2">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
            <defs>
              <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={color} stopOpacity={0.3}/>
                <stop offset="95%" stopColor={color} stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
            <XAxis 
              dataKey="timestamp" 
              tickFormatter={formatTime} 
              stroke="#64748b" 
              fontSize={10} 
              tickMargin={10}
            />
            <YAxis 
              domain={['auto', 'auto']} 
              tickFormatter={formatCurrency} 
              stroke="#64748b" 
              fontSize={10}
              width={60}
            />
            <Tooltip 
              contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#e2e8f0' }}
              itemStyle={{ color: color }}
              labelFormatter={formatTime}
              formatter={(value: number) => [`${currencySymbol}${value.toLocaleString(undefined, { maximumFractionDigits: 0 })}`, 'Price']}
            />
            <Area 
              type="monotone" 
              dataKey="price" 
              stroke={color} 
              fillOpacity={1} 
              fill="url(#colorPrice)" 
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default TradingChart;
