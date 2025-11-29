
import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { CompanyFinancial } from '../types';

interface CompanyFinancialsProps {
  data: CompanyFinancial[];
  manufacturer: string;
  currencySymbol: string;
}

const CompanyFinancials: React.FC<CompanyFinancialsProps> = ({ data, manufacturer, currencySymbol }) => {
  if (!data || data.length === 0) {
    return (
      <div className="bg-trade-panel rounded-lg p-6 border border-slate-700 text-center">
        <p className="text-slate-500">Financial data not available for this manufacturer.</p>
      </div>
    );
  }

  const formatYAxis = (val: number) => {
    return `${currencySymbol}${val}B`;
  };

  return (
    <div className="bg-trade-panel rounded-lg border border-slate-700 p-4 h-full flex flex-col">
       <h3 className="text-slate-200 text-sm font-bold mb-4 flex items-center gap-2">
         <span className="text-trade-gold">★</span> {manufacturer} Quarterly Earnings (Billions)
       </h3>
       <div className="flex-grow min-h-[200px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
            <XAxis dataKey="quarter" stroke="#64748b" fontSize={12} />
            <YAxis stroke="#64748b" fontSize={12} tickFormatter={formatYAxis} />
            <Tooltip 
               cursor={{fill: 'transparent'}}
               contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#e2e8f0' }}
               formatter={(value: number) => [`${currencySymbol}${value.toFixed(2)}B`, '']}
            />
            <Legend wrapperStyle={{fontSize: '12px', paddingTop: '10px'}}/>
            <Bar dataKey="revenue" fill="#3b82f6" name="Revenue" radius={[4, 4, 0, 0]} />
            <Bar dataKey="profit" fill="#10b981" name="Net Profit" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
       </div>
    </div>
  );
};

export default CompanyFinancials;
