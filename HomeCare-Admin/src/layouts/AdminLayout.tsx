import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Wrench,
  Grid,
  CalendarCheck,
  CreditCard,
  MessageSquareWarning,
  BarChart3,
  LogOut,
} from 'lucide-react';
import { HomeCareLogo } from '../components/HomeCareLogo';

const navItems = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/providers', label: 'Providers', icon: Wrench },
  { to: '/customers', label: 'Customers', icon: Users },
  { to: '/services', label: 'Categories & Services', icon: Grid },
  { to: '/bookings', label: 'Bookings', icon: CalendarCheck },
  { to: '/payments', label: 'Payments & Settings', icon: CreditCard },
  { to: '/complaints', label: 'Complaints', icon: MessageSquareWarning },
  { to: '/reports', label: 'Reports & Audit', icon: BarChart3 },
];

export function AdminLayout() {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('hc_admin_token');
    localStorage.removeItem('hc_admin_user');
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex bg-[#F8F9FA]">
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col justify-between p-5">
        <div>
          <div className="mb-8 px-2">
            <HomeCareLogo />
            <p className="text-xs text-slate-500 mt-1">Admin Operations Portal</p>
          </div>
          <nav className="space-y-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#0F172A] text-white'
                      : 'text-slate-600 hover:bg-[#FFF0E6] hover:text-[#F97316]'
                  }`
                }
              >
                <item.icon className="w-4 h-4" />
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </aside>

      <main className="flex-1 p-8 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
}
