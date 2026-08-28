import React, { useState } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Tags,
  Award,
  Users,
  Truck,
  Receipt,
  RotateCcw,
  DollarSign,
  BarChart3,
  Settings,
  LogOut,
  Shield,
  Menu,
  X,
  Store,
  Layers
} from 'lucide-react';

const DashboardLayout = () => {
  const { user, logout, isAdmin } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { label: 'POS Billing', path: '/pos', icon: ShoppingCart, roles: ['admin', 'cashier'], highlight: true },
    { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard, roles: ['admin'] },
    { label: 'Products', path: '/products', icon: Package, roles: ['admin'] },
    { label: 'Categories', path: '/categories', icon: Tags, roles: ['admin'] },
    { label: 'Brands', path: '/brands', icon: Award, roles: ['admin'] },
    { label: 'Sales History', path: '/sales', icon: Receipt, roles: ['admin', 'cashier'] },
    { label: 'Inventory', path: '/inventory', icon: Layers, roles: ['admin'] },
    { label: 'Purchases', path: '/purchases', icon: Truck, roles: ['admin'] },
    { label: 'Suppliers', path: '/suppliers', icon: Truck, roles: ['admin'] },
    { label: 'Customers', path: '/customers', icon: Users, roles: ['admin', 'cashier'] },
    { label: 'Returns', path: '/returns', icon: RotateCcw, roles: ['admin'] },
    { label: 'Expenses', path: '/expenses', icon: DollarSign, roles: ['admin'] },
    { label: 'Reports', path: '/reports', icon: BarChart3, roles: ['admin'] },
    { label: 'Users', path: '/users', icon: Shield, roles: ['admin'] },
    { label: 'Settings', path: '/settings', icon: Settings, roles: ['admin'] },
  ];

  const filteredNavItems = navItems.filter(item => 
    isAdmin() ? true : item.roles.includes('cashier')
  );

  return (
    <div className="flex h-screen bg-slate-950 text-slate-100 overflow-hidden">
      {/* Sidebar Desktop */}
      <aside className="hidden md:flex flex-col w-64 glass-panel border-r border-slate-800 z-20">
        <div className="p-4 flex items-center gap-3 border-b border-slate-800/80">
          <div className="bg-indigo-600 text-white p-2 rounded-xl shadow-lg shadow-indigo-600/30">
            <Store className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-bold text-lg leading-tight bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
              Apex Retail POS
            </h1>
            <span className="text-xs text-indigo-400 font-medium">Shop Management</span>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {filteredNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;

            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  item.highlight
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-lg shadow-emerald-900/30 hover:brightness-110 mb-3'
                    : isActive
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <Icon className={`w-5 h-5 ${item.highlight ? 'text-white' : isActive ? 'text-white' : 'text-slate-400'}`} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-800/80">
          <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900/70 border border-slate-800">
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="w-8 h-8 rounded-full bg-indigo-950 border border-indigo-700/50 flex items-center justify-center font-bold text-indigo-400 text-sm">
                {user?.name?.[0] || 'U'}
              </div>
              <div className="truncate">
                <p className="text-xs font-semibold text-white truncate">{user?.name}</p>
                <span className="text-[10px] uppercase font-bold text-indigo-400 tracking-wider">
                  {user?.role}
                </span>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="text-slate-400 hover:text-rose-400 p-1.5 rounded-lg hover:bg-slate-800 transition"
              title="Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header */}
        <header className="h-16 glass-panel border-b border-slate-800 flex items-center justify-between px-4 md:px-6 z-10">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden text-slate-400 hover:text-white p-2 rounded-lg bg-slate-800"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <h2 className="font-semibold text-lg text-slate-100 capitalize">
              {location.pathname.replace('/', '') || 'Dashboard'}
            </h2>
          </div>

          <div className="flex items-center gap-4">
            <Link
              to="/pos"
              className="hidden sm:flex items-center gap-2 bg-gradient-to-r from-emerald-600 to-teal-600 text-white px-4 py-2 rounded-xl text-sm font-semibold shadow-md shadow-emerald-900/30 hover:brightness-110 transition"
            >
              <ShoppingCart className="w-4 h-4" />
              Open POS
            </Link>

            <div className="text-right hidden sm:block">
              <div className="text-xs text-slate-400">Logged in as</div>
              <div className="text-xs font-bold text-indigo-300">{user?.username} ({user?.role})</div>
            </div>
          </div>
        </header>

        {/* Mobile Navigation */}
        {mobileMenuOpen && (
          <div className="md:hidden glass-panel border-b border-slate-800 p-3 space-y-1 z-30">
            {filteredNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium ${
                    isActive ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  {item.label}
                </Link>
              );
            })}
          </div>
        )}

        {/* Page Viewport */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6 bg-slate-950">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
