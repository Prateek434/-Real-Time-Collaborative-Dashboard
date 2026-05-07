

import { useState, useEffect } from 'react';
import { dashboardAPI } from '../api/dashboards';
import { X, History, Save, RotateCcw, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

export default function VersionHistoryModal({ dashboard, onRestore, onClose }) {
  const [versions, setVersions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);
  const [restoringId, setRestoringId] = useState(null);

  useEffect(() => {
    fetchVersions();
  }, [dashboard.id]);

  const fetchVersions = async () => {
    try {
      const { data } = await dashboardAPI.getVersions(dashboard.id);
      setVersions(data.versions);
    } catch (err) {
      toast.error('Failed to load version history.');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await dashboardAPI.saveVersion(dashboard.id, name);
      toast.success('Version saved');
      setName('');
      fetchVersions();
    } catch (err) {
      toast.error('Failed to save version');
    } finally {
      setSaving(false);
    }
  };

  const handleRestore = async (versionId) => {
    if (!window.confirm('Restore this version? Unsaved changes will be lost.')) return;
    setRestoringId(versionId);
    try {
      await dashboardAPI.restoreVersion(dashboard.id, versionId);
      toast.success('Dashboard restored');
      onRestore();
      onClose();
    } catch (err) {
      toast.error('Failed to restore version');
      setRestoringId(null);
    }
  };

  const canEdit = dashboard.current_user_role === 'owner' || dashboard.current_user_role === 'editor';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-[#1e293b] rounded-xl border border-white/10 w-full max-w-md overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between p-4 border-b border-white/10">
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            <History className="w-5 h-5" /> Version History
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 flex-1 overflow-y-auto">
          {canEdit && (
            <form onSubmit={handleSave} className="mb-6 flex gap-2">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Added Revenue Chart"
                className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-brand-500"
                required
              />
              <button
                type="submit"
                disabled={saving}
                className="bg-brand-500 hover:bg-brand-600 text-white rounded-lg px-4 py-2 font-medium flex items-center gap-2 transition-colors disabled:opacity-50"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Save
              </button>
            </form>
          )}

          <h3 className="text-sm font-medium text-gray-400 mb-3">Saved Versions</h3>
          {loading ? (
            <div className="flex justify-center p-4">
              <Loader2 className="w-6 h-6 animate-spin text-brand-500" />
            </div>
          ) : versions.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-4 bg-white/5 rounded-lg border border-white/5">
              No versions saved yet.
            </p>
          ) : (
            <div className="space-y-2">
              {versions.map(v => (
                <div key={v.id} className="p-3 bg-white/5 rounded-lg border border-white/5">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <p className="text-sm font-medium text-white">{v.name}</p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {new Date(v.created_at).toLocaleString()} by {v.created_by_name || 'Unknown'}
                      </p>
                    </div>
                    {canEdit && (
                      <button
                        onClick={() => handleRestore(v.id)}
                        disabled={restoringId !== null}
                        className="text-xs px-2 py-1 bg-white/10 hover:bg-white/20 text-white rounded transition-colors flex items-center gap-1 disabled:opacity-50"
                      >
                        {restoringId === v.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <RotateCcw className="w-3 h-3" />}
                        Restore
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
