

import { Plus } from 'lucide-react';

export default function AddWidgetButton({ onClick }) {
  return (
    <button
      onClick={onClick}
      className="fixed bottom-8 right-8 z-40 p-4 bg-brand-500 hover:bg-brand-400 text-white rounded-full shadow-[0_0_20px_rgba(99,102,241,0.4)] hover:shadow-[0_0_30px_rgba(99,102,241,0.6)] transition-all duration-300 hover:scale-110 active:scale-95 group"
      title="Add Chart Widget"
    >
      <Plus className="w-6 h-6 transition-transform group-hover:rotate-90" />
    </button>
  );
}
