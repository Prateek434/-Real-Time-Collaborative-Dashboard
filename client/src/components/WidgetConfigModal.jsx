

import { useState, useEffect } from 'react';
import { X, BarChart3, LineChart as LineIcon, PieChart as PieIcon, TrendingUp, Circle, Check } from 'lucide-react';

const CHART_TYPES = [
  { id: 'bar', label: 'Bar', icon: BarChart3 },
  { id: 'line', label: 'Line', icon: LineIcon },
  { id: 'area', label: 'Area', icon: TrendingUp },
  { id: 'pie', label: 'Pie', icon: PieIcon },
  { id: 'doughnut', label: 'Doughnut', icon: Circle },
];

export default function WidgetConfigModal({ widget, datasets, onSave, onClose }) {
  const [title, setTitle] = useState(widget?.title || 'Untitled Chart');
  const [type, setType] = useState(widget?.type || 'bar');
  const [datasetId, setDatasetId] = useState(widget?.dataset_id || '');
  const [xColumn, setXColumn] = useState(widget?.config?.x_column || '');
  const [yColumns, setYColumns] = useState(widget?.config?.y_columns || []);

  const selectedDataset = datasets.find(d => d.id === datasetId);

  let columns = [];
  if (selectedDataset?.columns) {
      try {
          columns = typeof selectedDataset.columns === 'string' 
            ? JSON.parse(selectedDataset.columns) 
            : selectedDataset.columns;
      } catch(e) {
          console.error("Failed to parse columns", e);
      }
  }

  useEffect(() => {
    if (widget && widget.dataset_id === datasetId) {
      setXColumn(widget.config?.x_column || '');
      setYColumns(widget.config?.y_columns || []);
    } else {
      setXColumn('');
      setYColumns([]);
    }
  }, [datasetId, widget]);

  const handleYColumnToggle = (col) => {
    setYColumns(prev => 
      prev.includes(col) 
        ? prev.filter(c => c !== col)
        : [...prev, col]
    );
  };

  const handleSave = (e) => {
    e.preventDefault();
    onSave({
      id: widget?.id,
      title,
      type,
      dataset_id: datasetId || null,
      config: {
        x_column: xColumn,
        y_columns: yColumns,
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4"
         onClick={onClose}>
      <div className="glass-card p-6 w-full max-w-2xl animate-scale-in max-h-[90vh] flex flex-col"
           onClick={e => e.stopPropagation()}>
        
        {}
        <div className="flex items-center justify-between mb-6 flex-shrink-0">
          <h2 className="text-xl font-semibold text-white">
            {widget ? 'Edit Widget' : 'Add Widget'}
          </h2>
          <button onClick={onClose} className="p-1.5 text-gray-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {}
        <div className="overflow-y-auto flex-1 pr-2 custom-scrollbar">
          <form id="widget-form" onSubmit={handleSave} className="space-y-6">
            
            {}
            <div>
              <label className="input-label">Chart Title</label>
              <input
                type="text"
                value={title}
                onChange={e => setTitle(e.target.value)}
                className="input-field"
                placeholder="e.g., Monthly Revenue"
                required
              />
            </div>

            {}
            <div>
              <label className="input-label mb-3">Chart Type</label>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
                {CHART_TYPES.map(t => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setType(t.id)}
                    className={`flex flex-col items-center justify-center p-3 rounded-xl border transition-all
                      ${type === t.id 
                        ? 'border-brand-500 bg-brand-500/10 text-brand-400 shadow-inner' 
                        : 'border-white/10 bg-white/5 text-gray-400 hover:border-white/30 hover:bg-white/10'}`}
                  >
                    <t.icon className="w-6 h-6 mb-2" />
                    <span className="text-xs font-medium">{t.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {}
            <div>
              <label className="input-label">Data Source</label>
              {datasets.length === 0 ? (
                <div className="p-4 rounded-lg bg-yellow-500/10 border border-yellow-500/20 text-yellow-200/80 text-sm">
                  No datasets available. Please upload a CSV first.
                </div>
              ) : (
                <select
                  value={datasetId}
                  onChange={e => setDatasetId(e.target.value)}
                  className="input-field appearance-none"
                  required
                >
                  <option value="" className="bg-surface-800 text-white">Select a dataset...</option>
                  {datasets.map(d => (
                    <option key={d.id} value={d.id} className="bg-surface-800 text-white">{d.name} ({d.row_count} rows)</option>
                  ))}
                </select>
              )}
            </div>

            {}
            {selectedDataset && columns.length > 0 && (
              <div className="p-4 rounded-xl border border-brand-500/20 bg-brand-500/5 space-y-4">
                <h3 className="text-sm font-semibold text-brand-300">Data Mapping</h3>
                
                <div className="grid sm:grid-cols-2 gap-4">
                  {}
                  <div>
                    <label className="block text-xs font-medium text-gray-400 mb-1">
                      X-Axis (Category)
                    </label>
                    <select
                      value={xColumn}
                      onChange={e => setXColumn(e.target.value)}
                      className="input-field py-2 text-sm appearance-none"
                      required
                    >
                      <option value="" className="bg-surface-800 text-white">Select column...</option>
                      {columns.map(c => <option key={c} value={c} className="bg-surface-800 text-white">{c}</option>)}
                    </select>
                  </div>

                  {}
                  <div>
                    <label className="block text-xs font-medium text-gray-400 mb-1">
                      Y-Axis (Values)
                    </label>
                    <div className="space-y-2 max-h-32 overflow-y-auto custom-scrollbar p-1">
                      {columns.map(c => (
                        <label key={c} className="flex items-center gap-2 cursor-pointer group">
                          <div className={`w-4 h-4 rounded border flex items-center justify-center transition-colors
                            ${yColumns.includes(c) ? 'bg-brand-500 border-brand-500' : 'border-gray-500 group-hover:border-gray-400'}`}>
                            {yColumns.includes(c) && <Check className="w-3 h-3 text-white" />}
                          </div>
                          <input 
                            type="checkbox" 
                            className="hidden"
                            checked={yColumns.includes(c)}
                            onChange={() => handleYColumnToggle(c)}
                          />
                          <span className="text-sm text-gray-300 group-hover:text-white">{c}</span>
                        </label>
                      ))}
                    </div>
                    {yColumns.length === 0 && (
                      <p className="text-xs text-red-400 mt-1">Select at least one value column</p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </form>
        </div>

        {}
        <div className="flex gap-3 mt-6 pt-4 border-t border-white/10 flex-shrink-0">
          <button type="button" onClick={onClose} className="btn-secondary flex-1">
            Cancel
          </button>
          <button 
            type="submit" 
            form="widget-form" 
            disabled={!datasetId || !xColumn || yColumns.length === 0}
            className="btn-primary flex-1 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {widget ? 'Save Changes' : 'Add to Dashboard'}
          </button>
        </div>

      </div>
    </div>
  );
}
