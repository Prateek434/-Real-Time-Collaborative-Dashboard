

import { useMemo } from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  rectSortingStrategy,
} from '@dnd-kit/sortable';
import WidgetCard from './WidgetCard';
import { BarChart3 } from 'lucide-react';

export default function DragCanvas({ widgets, datasets, setWidgets, onSaveLayout, onEditWidget, onDeleteWidget, isStatic }) {

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event) => {
    if (isStatic) return;
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = widgets.findIndex((w) => w.id === active.id);
      const newIndex = widgets.findIndex((w) => w.id === over.id);
      
      const newWidgets = arrayMove(widgets, oldIndex, newIndex);

      setWidgets(newWidgets);

const layoutUpdate = newWidgets.map((w, index) => ({
        id: w.id,
        position: { ...w.position, order: index }
      }));
      
      onSaveLayout(layoutUpdate);
    }
  };

  const itemIds = useMemo(() => widgets.map(w => w.id), [widgets]);

  const getWidgetData = (datasetId) => {
    if (!datasetId) return [];
    const ds = datasets.find(d => d.id === datasetId);
    if (!ds) return [];
    try {
        return typeof ds.data === 'string' ? JSON.parse(ds.data) : ds.data;
    } catch(e) {
        return [];
    }
  };

  if (widgets.length === 0) {
    return (
      <div className="glass-card p-16 text-center animate-fade-in border-dashed border-2 border-white/20">
        <div className="w-20 h-20 mx-auto mb-4 rounded-2xl bg-brand-500/10 flex items-center justify-center">
          <BarChart3 className="w-10 h-10 text-brand-400" />
        </div>
        <h3 className="text-xl font-semibold text-white mb-2">Empty Canvas</h3>
        <p className="text-gray-400 max-w-md mx-auto">
          Click the + button in the bottom right to add your first chart widget.
        </p>
      </div>
    );
  }

  if (isStatic) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 auto-rows-max pb-20">
        {widgets.map((widget) => (
          <WidgetCard
            key={widget.id}
            widget={widget}
            data={getWidgetData(widget.dataset_id)}
            readonly={true}
          />
        ))}
      </div>
    );
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
    >
      <SortableContext
        items={itemIds}
        strategy={rectSortingStrategy}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 auto-rows-max pb-20">
          {widgets.map((widget) => (
            <WidgetCard
              key={widget.id}
              widget={widget}
              data={getWidgetData(widget.dataset_id)}
              onEdit={onEditWidget}
              onDelete={onDeleteWidget}
              readonly={false}
            />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}
