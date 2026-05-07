

import { MoreVertical, Pencil, Trash2, BarChart3, Calendar } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';

export default function DashboardCard({ dashboard, onEdit, onDelete, onClick }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const formattedDate = new Date(dashboard.created_at).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div
      className="glass-card p-5 hover:bg-white/10 transition-all duration-300 
                 cursor-pointer group animate-scale-in relative"
      onClick={() => onClick(dashboard.id)}
    >
      {}
      <div className="absolute top-0 left-4 right-4 h-0.5 bg-gradient-to-r 
                      from-brand-500 to-purple-500 rounded-full 
                      opacity-0 group-hover:opacity-100 transition-opacity" />

      {}
      <div className="flex items-start justify-between mb-3">
        <div className="w-10 h-10 rounded-lg bg-brand-500/20 
                      flex items-center justify-center">
          <BarChart3 className="w-5 h-5 text-brand-400" />
        </div>

        {}
        <div ref={menuRef} className="relative">
          <button
            onClick={(e) => { e.stopPropagation(); setMenuOpen(!menuOpen); }}
            className="p-1.5 text-gray-500 hover:text-white hover:bg-white/10 
                     rounded-lg transition-all opacity-0 group-hover:opacity-100"
          >
            <MoreVertical className="w-4 h-4" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-8 w-36 glass-card py-1 z-10 animate-scale-in">
              <button
                onPointerDown={(e) => { e.stopPropagation(); e.preventDefault(); setMenuOpen(false); onEdit(dashboard); }}
                className="flex items-center gap-2 w-full px-3 py-2 text-sm text-gray-300 
                         hover:text-white hover:bg-white/10 transition-all"
              >
                <Pencil className="w-3.5 h-3.5" /> Edit
              </button>
              <button
                onPointerDown={(e) => { e.stopPropagation(); e.preventDefault(); setMenuOpen(false); onDelete(dashboard.id); }}
                className="flex items-center gap-2 w-full px-3 py-2 text-sm text-red-400 
                         hover:text-red-300 hover:bg-red-500/10 transition-all"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete
              </button>
            </div>
          )}
        </div>
      </div>

      {}
      <h3 className="text-lg font-semibold text-white mb-1 line-clamp-1">
        {dashboard.title}
      </h3>
      <p className="text-sm text-gray-400 mb-4 line-clamp-2 min-h-[2.5rem]">
        {dashboard.description || 'No description'}
      </p>

      {}
      <div className="flex items-center justify-between text-xs text-gray-500">
        <span className="flex items-center gap-1">
          <Calendar className="w-3.5 h-3.5" />
          {formattedDate}
        </span>
        <span className="px-2 py-0.5 rounded-full bg-brand-500/20 text-brand-400">
          {dashboard.dataset_count || 0} datasets
        </span>
      </div>
    </div>
  );
}
