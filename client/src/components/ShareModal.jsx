

import { useState, useEffect } from 'react';
import { dashboardAPI } from '../api/dashboards';
import { X, Users, UserPlus, Loader2, ShieldAlert } from 'lucide-react';
import toast from 'react-hot-toast';

export default function ShareModal({ dashboard, onClose }) {
  const [collaborators, setCollaborators] = useState([]);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('viewer');
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    fetchCollaborators();
  }, [dashboard.id]);

  const fetchCollaborators = async () => {
    try {
      const { data } = await dashboardAPI.getCollaborators(dashboard.id);
      setCollaborators(data.collaborators);
    } catch (err) {
      toast.error('Failed to load collaborators.');
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!email) return;

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error('Please enter a valid email address (e.g., user@example.com)');
      return;
    }

    setAdding(true);
    try {
      await dashboardAPI.addCollaborator(dashboard.id, email, role);
      toast.success('Collaborator added');
      setEmail('');
      fetchCollaborators();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to add collaborator');
    } finally {
      setAdding(false);
    }
  };

  const handleRemove = async (userId) => {
    try {
      await dashboardAPI.removeCollaborator(dashboard.id, userId);
      toast.success('Collaborator removed');
      fetchCollaborators();
    } catch (err) {
      toast.error('Failed to remove collaborator');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-[#1e293b] rounded-xl border border-white/10 w-full max-w-md overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between p-4 border-b border-white/10">
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            <Users className="w-5 h-5" /> Share Dashboard
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 flex-1 overflow-y-auto">
          {dashboard.current_user_role !== 'owner' && (
            <div className="mb-4 bg-brand-500/10 border border-brand-500/20 rounded-lg p-3 text-sm text-brand-200 flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <p>Only the owner can manage collaborators. You are an editor.</p>
            </div>
          )}

          {dashboard.current_user_role === 'owner' && (
            <form onSubmit={handleAdd} className="mb-6 flex gap-2 items-end">
              <div className="flex-1">
                <label className="block text-sm font-medium text-gray-300 mb-1">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="user@example.com"
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-brand-500"
                  required
                />
              </div>
              <div className="w-28">
                <label className="block text-sm font-medium text-gray-300 mb-1">Role</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-brand-500"
                >
                  <option value="viewer" className="bg-[#1e293b]">Viewer</option>
                  <option value="editor" className="bg-[#1e293b]">Editor</option>
                </select>
              </div>
              <button
                type="submit"
                disabled={adding}
                className="bg-brand-500 hover:bg-brand-600 text-white rounded-lg px-4 py-2 font-medium flex items-center gap-2 transition-colors disabled:opacity-50"
              >
                {adding ? <Loader2 className="w-5 h-5 animate-spin" /> : <UserPlus className="w-5 h-5" />}
              </button>
            </form>
          )}

          <h3 className="text-sm font-medium text-gray-400 mb-3">Collaborators</h3>
          {loading ? (
            <div className="flex justify-center p-4">
              <Loader2 className="w-6 h-6 animate-spin text-brand-500" />
            </div>
          ) : collaborators.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-4 bg-white/5 rounded-lg border border-white/5">
              No collaborators yet.
            </p>
          ) : (
            <div className="space-y-2">
              {collaborators.map(c => (
                <div key={c.user_id} className="flex items-center justify-between p-3 bg-white/5 rounded-lg border border-white/5">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white truncate">{c.name}</p>
                    <p className="text-xs text-gray-400 truncate">{c.email}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`text-xs px-2 py-1 rounded-full font-medium
                      ${c.role === 'editor' ? 'bg-brand-500/20 text-brand-300' : 'bg-gray-500/20 text-gray-300'}
                    `}>
                      {c.role}
                    </span>
                    {dashboard.current_user_role === 'owner' && (
                      <button
                        onClick={() => handleRemove(c.user_id)}
                        className="text-gray-500 hover:text-red-400 p-1 rounded transition-colors"
                      >
                        <X className="w-4 h-4" />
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
