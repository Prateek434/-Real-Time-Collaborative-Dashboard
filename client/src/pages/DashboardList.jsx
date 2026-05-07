

import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { dashboardAPI } from '../api/dashboards';
import DashboardCard from '../components/DashboardCard';
import { Plus, LayoutDashboard, Loader2, X } from 'lucide-react';
import toast from 'react-hot-toast';

export default function DashboardList() {
  const [dashboards, setDashboards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [editingDash, setEditingDash] = useState(null);
  const [formTitle, setFormTitle] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  const fetchDashboards = useCallback(async () => {
    try {
      const { data } = await dashboardAPI.getAll();
      setDashboards(data.dashboards);
    } catch (err) {
      toast.error('Failed to load dashboards.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboards();
  }, [fetchDashboards]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!formTitle.trim()) {
      toast.error('Title is required.');
      return;
    }
    setSubmitting(true);
    try {
      await dashboardAPI.create(formTitle, formDesc);
      toast.success('Dashboard created!');
      resetForm();
      fetchDashboards();
    } catch (err) {
      toast.error('Failed to create dashboard.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!formTitle.trim() || !editingDash) return;
    setSubmitting(true);
    try {
      await dashboardAPI.update(editingDash.id, { title: formTitle, description: formDesc });
      toast.success('Dashboard updated!');
      resetForm();
      fetchDashboards();
    } catch (err) {
      toast.error('Failed to update dashboard.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this dashboard and all its datasets?')) return;
    try {
      await dashboardAPI.delete(id);
      toast.success('Dashboard deleted.');
      fetchDashboards();
    } catch (err) {
      toast.error('Failed to delete dashboard.');
    }
  };

  const startEdit = (dash) => {
    setEditingDash(dash);
    setFormTitle(dash.title);
    setFormDesc(dash.description || '');
    setShowCreate(true);
  };

  const resetForm = () => {
    setShowCreate(false);
    setEditingDash(null);
    setFormTitle('');
    setFormDesc('');
  };

  if (loading) {
    return (
      <div className="page-container flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 text-brand-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="page-container">
      {}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white">My Dashboards</h1>
          <p className="text-gray-400 mt-1">
            {dashboards.length} dashboard{dashboards.length !== 1 ? 's' : ''}
          </p>
        </div>
        <button
          onClick={() => { resetForm(); setShowCreate(true); }}
          className="btn-primary flex items-center gap-2"
        >
          <Plus className="w-4 h-4" /> New Dashboard
        </button>
      </div>

      {}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4"
             onClick={resetForm}>
          <div className="glass-card p-6 w-full max-w-md animate-scale-in"
               onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-white">
                {editingDash ? 'Edit Dashboard' : 'New Dashboard'}
              </h2>
              <button onClick={resetForm} className="p-1 text-gray-500 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={editingDash ? handleUpdate : handleCreate} className="space-y-4">
              <div>
                <label htmlFor="dash-title" className="input-label">Title</label>
                <input
                  id="dash-title"
                  type="text"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  className="input-field"
                  placeholder="e.g., Sales Analytics"
                  autoFocus
                />
              </div>
              <div>
                <label htmlFor="dash-desc" className="input-label">Description (optional)</label>
                <textarea
                  id="dash-desc"
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  className="input-field resize-none h-20"
                  placeholder="What is this dashboard about?"
                />
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={resetForm} className="btn-secondary flex-1">
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="btn-primary flex-1 flex items-center justify-center gap-2">
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  {editingDash ? 'Save Changes' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {}
      {dashboards.length === 0 ? (
        <div className="text-center py-20 animate-fade-in">
          <div className="w-20 h-20 mx-auto mb-4 rounded-2xl bg-white/5 
                        flex items-center justify-center">
            <LayoutDashboard className="w-10 h-10 text-gray-600" />
          </div>
          <h3 className="text-xl font-semibold text-gray-300 mb-2">No dashboards yet</h3>
          <p className="text-gray-500 mb-6">Create your first dashboard to get started</p>
          <button
            onClick={() => setShowCreate(true)}
            className="btn-primary inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" /> Create Dashboard
          </button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {dashboards.map((dash) => (
            <DashboardCard
              key={dash.id}
              dashboard={dash}
              onEdit={startEdit}
              onDelete={handleDelete}
              onClick={(id) => navigate(`/dashboards/${id}`)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
