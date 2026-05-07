

import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import ChartWidget from '../components/ChartWidget';
import { Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

export default function DashboardEmbed() {
  const { id } = useParams();
  const [dashboard, setDashboard] = useState(null);
  const [widgets, setWidgets] = useState([]);
  const [dataDatasets, setDataDatasets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPublicDashboard = async () => {
      try {
        const { data } = await axios.get(`/api/dashboards/public/${id}`);
        setDashboard(data.dashboard);
        setWidgets(data.widgets || []);
        setDataDatasets(data.datasets || []);
      } catch (err) {
        toast.error('Dashboard not found or is private.');
      } finally {
        setLoading(false);
      }
    };
    fetchPublicDashboard();
  }, [id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#0f172a]">
        <Loader2 className="w-8 h-8 text-brand-500 animate-spin" />
      </div>
    );
  }

  if (!dashboard) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-[#0f172a] text-white">
        <h2 className="text-2xl font-bold mb-2">Access Denied</h2>
        <p className="text-gray-400">This dashboard is private or does not exist.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0f172a] p-4 sm:p-8 text-white">
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold">{dashboard.title}</h1>
        {dashboard.description && (
          <p className="text-gray-400 mt-1">{dashboard.description}</p>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 auto-rows-[100px]">
        {widgets.map(widget => {
          const dataset = dataDatasets?.find(d => d.id === widget.dataset_id);
          const chartData = dataset?.data || [];
          return (
            <div
              key={widget.id}
              className="glass-card rounded-xl p-4 flex flex-col"
              style={{
                gridColumn: `span ${widget.position?.w || 12}`,
                gridRow: `span ${widget.position?.h || 4}`,
              }}
            >
              <h3 className="text-base font-semibold text-white mb-4">
                {widget.title}
              </h3>
              <div className="flex-1 min-h-0">
                <ChartWidget
                  type={widget.type}
                  data={chartData}
                  config={{
                    ...widget.config,
                    xAxis: widget.config.x_column,
                    yAxis: widget.config.y_columns?.[0] || widget.config.y_column
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
