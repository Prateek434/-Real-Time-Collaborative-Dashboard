

import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  BarChart3, Users, Zap, Shield, ArrowRight, 
  LineChart, PieChart, Database 
} from 'lucide-react';

export default function Landing() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen bg-surface-900 overflow-hidden">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] 
                       bg-brand-500/20 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[500px] h-[500px] 
                       bg-purple-500/15 rounded-full blur-[120px]" />
        <div className="absolute top-[40%] right-[20%] w-[300px] h-[300px] 
                       bg-cyan-500/10 rounded-full blur-[100px]" />
      </div>

      <nav className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500 to-purple-500 
                          flex items-center justify-center shadow-lg shadow-brand-500/30">
              <BarChart3 className="w-6 h-6 text-white" />
            </div>
            <span className="text-xl font-bold gradient-text">DataViz Studio</span>
          </div>
          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <Link to="/dashboards" className="btn-primary flex items-center gap-2">
                Go to Dashboards <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-secondary text-sm">Log In</Link>
                <Link to="/signup" className="btn-primary text-sm">Sign Up Free</Link>
              </>
            )}
          </div>
        </div>
      </nav>

      <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-24 text-center">
        <div className="animate-fade-in">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full 
                        bg-brand-500/10 border border-brand-500/20 text-brand-400 text-sm mb-6">
            <Zap className="w-4 h-4" />
            Real-Time Collaborative Platform
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-7xl font-extrabold text-white leading-tight mb-6">
            Visualize Data,
            <br />
            <span className="gradient-text">Together in Real-Time</span>
          </h1>

          <p className="text-lg sm:text-xl text-gray-400 max-w-2xl mx-auto mb-10 leading-relaxed">
            Upload CSV files, create stunning charts, and collaborate with your team 
            on interactive dashboards — all in real-time.
          </p>

          <div className="flex items-center justify-center gap-4">
            <Link
              to="/signup"
              className="btn-primary text-lg px-8 py-3 flex items-center gap-2"
            >
              Get Started Free <ArrowRight className="w-5 h-5" />
            </Link>
            <Link to="/login" className="btn-secondary text-lg px-8 py-3">
              Log In
            </Link>
          </div>
        </div>

          <div className="relative mt-20 animate-slide-up">
          <div className="max-w-4xl mx-auto glass-card p-8 relative overflow-hidden">
                  <div className="grid grid-cols-3 gap-4">
              <div className="col-span-2 bg-white/5 rounded-lg p-4 h-48 flex items-center justify-center">
                <LineChart className="w-16 h-16 text-brand-400/40" />
              </div>
              <div className="bg-white/5 rounded-lg p-4 h-48 flex items-center justify-center">
                <PieChart className="w-12 h-12 text-purple-400/40" />
              </div>
              <div className="bg-white/5 rounded-lg p-4 h-24 flex items-center justify-center">
                <BarChart3 className="w-10 h-10 text-cyan-400/40" />
              </div>
              <div className="bg-white/5 rounded-lg p-4 h-24 flex items-center justify-center">
                <Database className="w-10 h-10 text-emerald-400/40" />
              </div>
              <div className="bg-white/5 rounded-lg p-4 h-24 flex items-center justify-center">
                <LineChart className="w-10 h-10 text-amber-400/40" />
              </div>
            </div>
                  <div className="absolute inset-0 bg-gradient-to-t from-surface-900/80 to-transparent" />
          </div>
        </div>
      </section>

      <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-24">
        <h2 className="text-3xl font-bold text-white text-center mb-12">
          Everything you need to <span className="gradient-text">visualize data</span>
        </h2>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              icon: Database,
              title: 'CSV Upload',
              desc: 'Upload any CSV file and instantly preview your data in a clean table.',
              color: 'text-emerald-400',
              bg: 'bg-emerald-500/10',
            },
            {
              icon: BarChart3,
              title: 'Rich Charts',
              desc: 'Create bar, line, and pie charts with drag-and-drop simplicity.',
              color: 'text-brand-400',
              bg: 'bg-brand-500/10',
            },
            {
              icon: Users,
              title: 'Real-Time Collab',
              desc: 'See teammates\' cursors, edits, and changes as they happen live.',
              color: 'text-purple-400',
              bg: 'bg-purple-500/10',
            },
            {
              icon: Shield,
              title: 'Secure & Private',
              desc: 'JWT authentication, encrypted passwords, and role-based access.',
              color: 'text-cyan-400',
              bg: 'bg-cyan-500/10',
            },
          ].map((feature, i) => (
            <div
              key={feature.title}
              className={`glass-card p-6 hover:bg-white/10 transition-all duration-300 
                        animate-slide-up animation-delay-${i * 200}`}
            >
              <div className={`w-12 h-12 rounded-xl ${feature.bg} flex items-center justify-center mb-4`}>
                <feature.icon className={`w-6 h-6 ${feature.color}`} />
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">{feature.title}</h3>
              <p className="text-sm text-gray-400 leading-relaxed">{feature.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="relative z-10 border-t border-white/10 py-8 text-center text-sm text-gray-500">
        <p>© 2026 DataViz Studio. Built as an IP Project.</p>
      </footer>
    </div>
  );
}
