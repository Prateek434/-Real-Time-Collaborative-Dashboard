

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, Settings, Trash2 } from 'lucide-react';
import React, { memo } from 'react';
import ChartWidget, { getChartIcon } from './ChartWidget';

const TYPE_LABELS = {
  bar: 'Bar',
  line: 'Line',
  pie: 'Pie',
  area: 'Area',
  doughnut: 'Doughnut',
};

export default memo(function WidgetCard({ widget, data, onEdit, onDelete, readonly = false }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: widget.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const Icon = getChartIcon(widget.type);

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`glass-card flex flex-col overflow-hidden transition-shadow
        ${isDragging ? 'shadow-2xl shadow-brand-500/20 ring-2 ring-brand-500/30' : 'hover:border-white/20'}`}
    >
      {}
      <div className="flex items-center justify-between px-3 py-2 border-b border-white/5 bg-white/[0.02]">
        {}
        <div className="flex items-center gap-2 min-w-0">
          {!readonly ? (
            <button
              {...attributes}
              {...listeners}
              className="p-1 text-gray-500 hover:text-gray-300 cursor-grab active:cursor-grabbing rounded"
              title="Drag to reorder"
            >
              <GripVertical className="w-4 h-4" />
            </button>
          ) : (
            <div className="w-4 h-4 ml-1" />
          )}
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider bg-brand-500/10 text-brand-400">
              <Icon className="w-3 h-3" />
              {TYPE_LABELS[widget.type] || widget.type}
            </span>
            <span className="text-sm font-medium text-white truncate">{widget.title}</span>
          </div>
        </div>

        {}
        {!readonly && (
          <div className="flex items-center gap-0.5 flex-shrink-0">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onEdit(widget);
              }}
              className="p-1.5 text-gray-500 hover:text-brand-400 rounded-lg hover:bg-white/5 transition-colors"
              title="Settings"
            >
              <Settings className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDelete(widget.id);
              }}
              className="p-1.5 text-gray-500 hover:text-red-400 rounded-lg hover:bg-red-500/10 transition-colors"
              title="Delete"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {}
      <div className="flex-1 p-3 min-h-[250px]">
        <ChartWidget widget={widget} data={data} />
      </div>
    </div>
  );
});
