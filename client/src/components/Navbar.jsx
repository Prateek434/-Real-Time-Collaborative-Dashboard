

import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  LayoutDashboard, LogOut, User, BarChart3, Menu, X 
} from 'lucide-react';
import { useState } from 'react';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <nav className="sticky top-0 z-50 glass-card border-t-0 border-x-0 rounded-none">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {}
          <Link to="/dashboards" className="flex items-center gap-2 group">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-brand-500 to-purple-500 
                          flex items-center justify-center 
                          group-hover:shadow-lg group-hover:shadow-brand-500/30 transition-all">
              <BarChart3 className="w-5 h-5 text-white" />
            </div>
            <span className="text-lg font-bold gradient-text hidden sm:block">
              DataViz Studio
            </span>
          </Link>

          {}
          <div className="hidden md:flex items-center gap-6">
            <Link
              to="/dashboards"
              className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors"
            >
              <LayoutDashboard className="w-4 h-4" />
              Dashboards
            </Link>

            {}
            <div className="flex items-center gap-3 pl-6 border-l border-white/10">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-500 to-purple-500 
                            flex items-center justify-center text-sm font-semibold text-white">
                {user?.name?.charAt(0).toUpperCase()}
              </div>
              <span className="text-sm text-gray-300">{user?.name}</span>
              <button
                onClick={handleLogout}
                className="p-2 text-gray-400 hover:text-red-400 hover:bg-red-500/10 
                         rounded-lg transition-all"
                title="Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>

          {}
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="md:hidden p-2 text-gray-400 hover:text-white"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {}
        {menuOpen && (
          <div className="md:hidden pb-4 animate-fade-in">
            <Link
              to="/dashboards"
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-2 px-3 py-2 text-gray-400 hover:text-white 
                       rounded-lg hover:bg-white/5 transition-all"
            >
              <LayoutDashboard className="w-4 h-4" />
              Dashboards
            </Link>
            <div className="flex items-center gap-3 px-3 py-2 mt-2 border-t border-white/10 pt-3">
              <User className="w-4 h-4 text-gray-400" />
              <span className="text-sm text-gray-300">{user?.name}</span>
            </div>
            <button
              onClick={() => { setMenuOpen(false); handleLogout(); }}
              className="flex items-center gap-2 w-full px-3 py-2 text-red-400 
                       hover:bg-red-500/10 rounded-lg transition-all mt-1"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </button>
          </div>
        )}
      </div>
    </nav>
  );
}
