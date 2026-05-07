

import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { dashboardAPI } from '../api/dashboards';
import { datasetAPI } from '../api/datasets';
import { widgetAPI } from '../api/widgets';
import CSVUploader from '../components/CSVUploader';
import DataPreview from '../components/DataPreview';
import DragCanvas from '../components/DragCanvas';
import AddWidgetButton from '../components/AddWidgetButton';
import WidgetConfigModal from '../components/WidgetConfigModal';
import LiveCursors from '../components/LiveCursors';
import { useSocket } from '../context/SocketContext';
import {
  ArrowLeft, Database, Loader2, Trash2,
  FileSpreadsheet, BarChart3, Eye,
  Users, History, Download, ExternalLink,
  Undo2, Redo2
} from 'lucide-react';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import ShareModal from '../components/ShareModal';
import VersionHistoryModal from '../components/VersionHistoryModal';
import toast from 'react-hot-toast';

export default function DashboardEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const socket = useSocket();
  const [dashboard, setDashboard] = useState(null);
  const [datasets, setDatasets] = useState([]);
  const [widgets, setWidgets] = useState([]);
  const [selectedDataset, setSelectedDataset] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('datasets');

  const [showWidgetModal, setShowWidgetModal] = useState(false);
  const [editingWidget, setEditingWidget] = useState(null);

  const [showShareModal, setShowShareModal] = useState(false);
  const [showVersionModal, setShowVersionModal] = useState(false);
  const [exporting, setExporting] = useState(false);
  
  const [undoStack, setUndoStack] = useState([]);
  const [redoStack, setRedoStack] = useState([]);

  const pushHistory = useCallback((currentState) => {
    setUndoStack(prev => [...prev, currentState]);
    setRedoStack([]);
  }, []);

  const handleUndo = async () => {
    if (undoStack.length === 0) return;
    const prevState = undoStack[undoStack.length - 1];
    
    setRedoStack(prev => [...prev, widgets]);
    setUndoStack(prev => prev.slice(0, -1));
    setWidgets(prevState);
    
    try {
      await widgetAPI.syncDashboard(id, prevState);
      if (socket) socket.emit('dashboard_synced', prevState);
    } catch (err) {
      toast.error('Failed to sync undo state');
    }
  };

  const handleRedo = async () => {
    if (redoStack.length === 0) return;
    const nextState = redoStack[redoStack.length - 1];
    
    setUndoStack(prev => [...prev, widgets]);
    setRedoStack(prev => prev.slice(0, -1));
    setWidgets(nextState);
    
    try {
      await widgetAPI.syncDashboard(id, nextState);
      if (socket) socket.emit('dashboard_synced', nextState);
    } catch (err) {
      toast.error('Failed to sync redo state');
    }
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'y') {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleUndo, handleRedo]);

  const fetchDashboard = useCallback(async () => {
    try {
      const { data } = await dashboardAPI.getOne(id);

      const parsedDatasets = data.datasets.map(ds => {
        try {
          return { ...ds, data: typeof ds.data === 'string' ? JSON.parse(ds.data) : ds.data };
        } catch(e) {
          return { ...ds, data: [] };
        }
      });
      
      setDashboard(data.dashboard);
      setDatasets(parsedDatasets);
      setWidgets(data.widgets || []);
    } catch (err) {
      toast.error('Failed to load dashboard.');
      navigate('/dashboards');
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  useEffect(() => {
    if (!socket || !id) return;

    socket.emit('join_dashboard', id);

    socket.on('widget_added', (widget) => {
      setWidgets(prev => [...prev, widget]);
    });

    socket.on('widget_updated', (widget) => {
      setWidgets(prev => prev.map(w => w.id === widget.id ? widget : w));
    });

    socket.on('widget_deleted', (widgetId) => {
      setWidgets(prev => prev.filter(w => w.id !== widgetId));
    });

    socket.on('layout_updated', (layout) => {
      setWidgets(prev => {
        const copy = [...prev];
        layout.forEach(update => {
          const w = copy.find(x => x.id === update.id);
          if (w) w.position = update.position;
        });
        return copy;
      });
    });

    socket.on('dashboard_synced', (syncedWidgets) => {
      setWidgets(syncedWidgets);
    });

    return () => {
      socket.emit('leave_dashboard');
      socket.off('widget_added');
      socket.off('widget_updated');
      socket.off('widget_deleted');
      socket.off('layout_updated');
      socket.off('dashboard_synced');
    };
  }, [socket, id]);

  const handleUpload = async (file, name, dashboardId) => {
    await datasetAPI.upload(file, name, dashboardId);
    fetchDashboard();
  };

  const handleDeleteDataset = async (datasetId) => {
    if (!window.confirm('Delete this dataset? Any widgets using it will break.')) return;
    try {
      await datasetAPI.delete(datasetId);
      toast.success('Dataset deleted.');
      if (selectedDataset?.id === datasetId) setSelectedDataset(null);
      fetchDashboard();
    } catch (err) {
      toast.error('Failed to delete dataset.');
    }
  };

  const handleViewDataset = async (datasetId) => {
    try {

      const existingDataset = datasets.find(d => d.id === datasetId);
      if (existingDataset && existingDataset.data && existingDataset.data.length > 0) {
        setSelectedDataset(existingDataset);
        return;
      }

      const { data } = await datasetAPI.getOne(datasetId);
      setSelectedDataset(data.dataset);
    } catch (err) {
      toast.error('Failed to load dataset.');
    }
  };

  const handleSaveWidget = async (widgetData) => {
    pushHistory(widgets);
    try {
      if (widgetData.id) {

        const { data } = await widgetAPI.update(widgetData.id, widgetData);
        setWidgets(prev => prev.map(w => w.id === data.widget.id ? data.widget : w));
        if (socket) socket.emit('widget_updated', data.widget);
        toast.success('Widget updated');
      } else {

        const { data } = await widgetAPI.create(id, widgetData);
        setWidgets(prev => [...prev, data.widget]);
        if (socket) socket.emit('widget_added', data.widget);
        toast.success('Widget added');
      }
      setShowWidgetModal(false);
      setEditingWidget(null);
    } catch (err) {
      if (err.response?.status === 409) {
        toast.error('Conflict: Widget was modified by someone else.');
        setWidgets(prev => prev.map(w => w.id === err.response.data.widget.id ? err.response.data.widget : w));
      } else {
        toast.error('Failed to save widget');
      }
    }
  };

  const handleDeleteWidget = async (widgetId) => {
    if (!window.confirm('Delete this widget?')) return;
    pushHistory(widgets);
    try {
      await widgetAPI.delete(widgetId);
      setWidgets(prev => prev.filter(w => w.id !== widgetId));
      if (socket) socket.emit('widget_deleted', widgetId);
      toast.success('Widget deleted');
    } catch (err) {
      toast.error('Failed to delete widget');
    }
  };

  const handleSaveLayout = async (layoutUpdate) => {
    pushHistory(widgets);
    try {
      await widgetAPI.saveLayout(id, layoutUpdate);
      if (socket) socket.emit('layout_updated', layoutUpdate);
    } catch (err) {
      if (err.response?.status === 409) {
        toast.error('Conflict: Layout was modified by someone else.');
        setWidgets(err.response.data.widgets);
      } else {
        toast.error('Failed to save layout');
      }
    }
  };

  const openNewWidgetModal = () => {
    setEditingWidget(null);
    setShowWidgetModal(true);
  };

  const openEditWidgetModal = (widget) => {
    setEditingWidget(widget);
    setShowWidgetModal(true);
  };

  const handleExportPDF = async () => {
    setExporting(true);
    const toastId = toast.loading('Exporting to PDF...');
    try {
      const canvasEl = document.getElementById('dashboard-canvas-export');
      if (!canvasEl) throw new Error('Canvas element not found');
      
      const canvas = await html2canvas(canvasEl, { scale: 2, useCORS: true });
      const imgData = canvas.toDataURL('image/png');
      
      const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'px',
        format: [canvas.width, canvas.height]
      });
      
      pdf.addImage(imgData, 'PNG', 0, 0, canvas.width, canvas.height);
      pdf.save(`${dashboard.title || 'dashboard'}.pdf`);
      toast.success('Exported successfully', { id: toastId });
    } catch (err) {
      console.error(err);
      toast.error('Failed to export dashboard', { id: toastId });
    } finally {
      setExporting(false);
    }
  };

  const canEdit = dashboard?.current_user_role === 'owner' || dashboard?.current_user_role === 'editor';

  if (loading) {
    return (
      <div className="page-container flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 text-brand-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="page-container relative min-h-[calc(100vh-80px)]">
      {}
      <LiveCursors />

      {}
      <div className="mb-6 relative z-10 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <button
            onClick={() => navigate('/dashboards')}
            className="flex items-center gap-1 text-gray-400 hover:text-white text-sm mb-3 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Back to dashboards
          </button>
          <h1 className="text-2xl sm:text-3xl font-bold text-white flex items-center gap-3">
            {dashboard?.title}
            {!canEdit && (
              <span className="text-xs bg-gray-500/20 text-gray-300 px-2 py-1 rounded-full font-medium tracking-wide">
                VIEW ONLY
              </span>
            )}
          </h1>
          {dashboard?.description && (
            <p className="text-gray-400 mt-1">{dashboard.description}</p>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap justify-end">
          {canEdit && (
            <div className="flex items-center bg-white/5 border border-white/10 rounded-lg mr-2 overflow-hidden">
              <button
                onClick={handleUndo}
                disabled={undoStack.length === 0}
                className="p-1.5 px-2 text-gray-300 hover:bg-white/10 hover:text-white disabled:opacity-30 transition"
                title="Undo (Ctrl+Z)"
              >
                <Undo2 className="w-4 h-4" />
              </button>
              <div className="w-[1px] h-4 bg-white/10" />
              <button
                onClick={handleRedo}
                disabled={redoStack.length === 0}
                className="p-1.5 px-2 text-gray-300 hover:bg-white/10 hover:text-white disabled:opacity-30 transition"
                title="Redo (Ctrl+Y)"
              >
                <Redo2 className="w-4 h-4" />
              </button>
            </div>
          )}
          {dashboard?.is_public && (
            <a
              href={`/embed/${dashboard.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white text-sm font-medium hover:bg-white/10 transition flex items-center gap-2"
            >
              <ExternalLink className="w-4 h-4" /> Embed
            </a>
          )}
          <button
            onClick={() => setShowVersionModal(true)}
            className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white text-sm font-medium hover:bg-white/10 transition flex items-center gap-2"
          >
            <History className="w-4 h-4" /> Versions
          </button>
          <button
            onClick={() => setShowShareModal(true)}
            className="px-3 py-1.5 rounded-lg bg-brand-500 hover:bg-brand-600 text-white text-sm font-medium transition flex items-center gap-2"
          >
            <Users className="w-4 h-4" /> Share
          </button>
          {activeTab === 'canvas' && (
            <button
              onClick={handleExportPDF}
              disabled={exporting}
              className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-medium transition flex items-center gap-2 disabled:opacity-50"
            >
              <Download className="w-4 h-4" /> {exporting ? '...' : 'Export'}
            </button>
          )}
        </div>
      </div>

      {}
      <div className="flex gap-1 mb-6 bg-white/5 rounded-lg p-1 w-fit relative z-10">
        {[
          { id: 'datasets', label: 'Datasets', icon: Database },
          { id: 'canvas', label: 'Canvas', icon: BarChart3 },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all
              ${activeTab === tab.id
                ? 'bg-brand-500 text-white shadow-lg shadow-brand-500/25'
                : 'text-gray-400 hover:text-white'
              }`}
          >
            <tab.icon className="w-4 h-4" /> {tab.label}
          </button>
        ))}
      </div>

      {}
      {activeTab === 'datasets' && (
        <div className="grid lg:grid-cols-5 gap-6 relative z-10">
          {}
          <div className="lg:col-span-2 space-y-5">
            {canEdit && <CSVUploader onUpload={handleUpload} dashboardId={id} />}

            {}
            <div>
              <h3 className="text-sm font-medium text-gray-400 mb-3 flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4" />
                Datasets ({datasets.length})
              </h3>
              {datasets.length === 0 ? (
                <p className="text-sm text-gray-600 glass-card p-4 text-center">
                  No datasets yet. Upload a CSV above.
                </p>
              ) : (
                <div className="space-y-2">
                  {datasets.map((ds) => (
                    <div
                      key={ds.id}
                      className={`glass-card p-3 flex items-center justify-between group cursor-pointer transition-all
                        ${selectedDataset?.id === ds.id ? 'border-brand-500/50 bg-brand-500/5' : ''}`}
                      onClick={() => handleViewDataset(ds.id)}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center flex-shrink-0">
                          <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-white truncate">{ds.name}</p>
                          <p className="text-xs text-gray-500">{ds.row_count} rows</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={(e) => { e.stopPropagation(); handleViewDataset(ds.id); }}
                          className="p-1.5 text-gray-500 hover:text-brand-400 rounded-lg hover:bg-white/10"
                          title="View data"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        {canEdit && (
                          <button
                            onClick={(e) => { e.stopPropagation(); handleDeleteDataset(ds.id); }}
                            className="p-1.5 text-gray-500 hover:text-red-400 rounded-lg hover:bg-red-500/10"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {}
          <div className="lg:col-span-3">
            {selectedDataset ? (
              <DataPreview dataset={selectedDataset} />
            ) : (
              <div className="glass-card p-12 text-center">
                <Database className="w-12 h-12 text-gray-600 mx-auto mb-3" />
                <p className="text-gray-500">Select a dataset to preview its data</p>
              </div>
            )}
          </div>
        </div>
      )}

      {}
      {activeTab === 'canvas' && (
        <div className="relative z-10" id="dashboard-canvas-export">
          <DragCanvas
            widgets={widgets}
            datasets={datasets}
            setWidgets={setWidgets}
            onSaveLayout={canEdit ? handleSaveLayout : () => {}}
            onEditWidget={openEditWidgetModal}
            onDeleteWidget={handleDeleteWidget}
            isStatic={!canEdit}
          />
          {canEdit && <AddWidgetButton onClick={openNewWidgetModal} />}
        </div>
      )}

      {}
      {showWidgetModal && (
        <WidgetConfigModal
          widget={editingWidget}
          datasets={datasets}
          onSave={handleSaveWidget}
          onClose={() => {
            setShowWidgetModal(false);
            setEditingWidget(null);
          }}
          readonly={!canEdit}
        />
      )}

      {}
      {showShareModal && (
        <ShareModal
          dashboard={dashboard}
          onClose={() => setShowShareModal(false)}
        />
      )}

      {showVersionModal && (
        <VersionHistoryModal
          dashboard={dashboard}
          onRestore={fetchDashboard}
          onClose={() => setShowVersionModal(false)}
        />
      )}
    </div>
  );
}
