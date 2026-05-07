

import { Table, ChevronLeft, ChevronRight, BarChart2 } from 'lucide-react';
import { useState, useMemo } from 'react';

const ROWS_PER_PAGE = 20;

export default function DataPreview({ dataset }) {
  const [page, setPage] = useState(0);
  const [activeTab, setActiveTab] = useState('data');

  const stats = useMemo(() => {
    if (!dataset || !dataset.data) return [];
    
    const columns = dataset.columns || [];
    const data = dataset.data || [];
    
    return columns.map(col => {
      let isNumeric = true;
      let min = Infinity;
      let max = -Infinity;
      let sum = 0;
      let count = 0;
      let nullCount = 0;
      const uniqueValues = new Set();
      
      data.forEach(row => {
        const val = row[col];
        if (val === null || val === undefined || val === '') {
          nullCount++;
          return;
        }
        
        uniqueValues.add(val);
        
        if (isNumeric) {
          const num = Number(val);
          if (isNaN(num)) {
            isNumeric = false;
          } else {
            if (num < min) min = num;
            if (num > max) max = num;
            sum += num;
            count++;
          }
        }
      });
      
      return {
        column: col,
        type: isNumeric && count > 0 ? 'numeric' : 'text',
        unique: uniqueValues.size,
        nulls: nullCount,
        min: isNumeric && count > 0 ? min : null,
        max: isNumeric && count > 0 ? max : null,
        mean: isNumeric && count > 0 ? sum / count : null,
      };
    });
  }, [dataset]);

  if (!dataset || !dataset.data) {
    return null;
  }

  const columns = dataset.columns || [];
  const data = dataset.data || [];
  const totalPages = Math.ceil(data.length / ROWS_PER_PAGE);
  const start = page * ROWS_PER_PAGE;
  const pageData = data.slice(start, start + ROWS_PER_PAGE);

  return (
    <div className="glass-card overflow-hidden animate-fade-in">
      {}
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
        <div className="flex items-center gap-2">
          <Table className="w-4 h-4 text-brand-400" />
          <h3 className="font-medium text-white">{dataset.name}</h3>
          <span className="text-xs text-gray-500">
            {data.length} rows × {columns.length} cols
          </span>
        </div>
        
        <div className="flex bg-white/5 rounded-lg p-1">
          <button
            onClick={() => setActiveTab('data')}
            className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
              activeTab === 'data' ? 'bg-brand-500 text-white' : 'text-gray-400 hover:text-white'
            }`}
          >
            Data
          </button>
          <button
            onClick={() => setActiveTab('summary')}
            className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
              activeTab === 'summary' ? 'bg-brand-500 text-white' : 'text-gray-400 hover:text-white'
            }`}
          >
            Summary
          </button>
        </div>
      </div>

      {activeTab === 'data' ? (
        <>
          {}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-white/5">
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 w-12">#</th>
                  {columns.map((col) => (
                    <th
                      key={col}
                      className="px-3 py-2 text-left text-xs font-medium text-gray-400 whitespace-nowrap"
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pageData.map((row, i) => (
                  <tr
                    key={i}
                    className="border-t border-white/5 hover:bg-white/5 transition-colors"
                  >
                    <td className="px-3 py-1.5 text-gray-600 text-xs">{start + i + 1}</td>
                    {columns.map((col) => (
                      <td
                        key={col}
                        className="px-3 py-1.5 text-gray-300 whitespace-nowrap max-w-[250px] truncate"
                      >
                        {row[col]?.toString() ?? '—'}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          {}
          {totalPages > 1 && (
            <div className="flex items-center justify-end px-4 py-2 border-t border-white/5 bg-white/[0.02]">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  disabled={page === 0}
                  className="p-1 text-gray-500 hover:text-white disabled:opacity-30"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs text-gray-400">
                  {page + 1} / {totalPages}
                </span>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                  disabled={page >= totalPages - 1}
                  className="p-1 text-gray-500 hover:text-white disabled:opacity-30"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </>
      ) : (
        
        <div className="p-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-white/5">
                <th className="px-3 py-2 text-left text-xs font-medium text-gray-400 rounded-tl-lg">Column</th>
                <th className="px-3 py-2 text-left text-xs font-medium text-gray-400">Type</th>
                <th className="px-3 py-2 text-right text-xs font-medium text-gray-400">Unique</th>
                <th className="px-3 py-2 text-right text-xs font-medium text-gray-400">Nulls</th>
                <th className="px-3 py-2 text-right text-xs font-medium text-gray-400">Min</th>
                <th className="px-3 py-2 text-right text-xs font-medium text-gray-400">Max</th>
                <th className="px-3 py-2 text-right text-xs font-medium text-gray-400 rounded-tr-lg">Mean</th>
              </tr>
            </thead>
            <tbody>
              {stats.map((stat, i) => (
                <tr key={i} className="border-t border-white/5 hover:bg-white/5 transition-colors">
                  <td className="px-3 py-2 text-white font-medium">{stat.column}</td>
                  <td className="px-3 py-2">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      stat.type === 'numeric' ? 'bg-blue-500/10 text-blue-400' : 'bg-purple-500/10 text-purple-400'
                    }`}>
                      {stat.type}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-right text-gray-300">{stat.unique}</td>
                  <td className="px-3 py-2 text-right text-gray-300">
                    {stat.nulls > 0 ? <span className="text-amber-400">{stat.nulls}</span> : '0'}
                  </td>
                  <td className="px-3 py-2 text-right text-gray-400">
                    {stat.type === 'numeric' && stat.min !== null ? Number(stat.min.toFixed(2)) : '—'}
                  </td>
                  <td className="px-3 py-2 text-right text-gray-400">
                    {stat.type === 'numeric' && stat.max !== null ? Number(stat.max.toFixed(2)) : '—'}
                  </td>
                  <td className="px-3 py-2 text-right text-gray-400">
                    {stat.type === 'numeric' && stat.mean !== null ? Number(stat.mean.toFixed(2)) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
