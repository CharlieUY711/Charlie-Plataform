import { 
  LayoutDashboard, 
  Boxes, 
  Package, 
  Bell, 
  CreditCard, 
  Settings,
  ChevronRight,
  Heart,
  Truck
} from 'lucide-react';
import { NavLink } from 'react-router-dom';

interface NavItem {
  path: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  section?: string;
}

const navItems: NavItem[] = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/instances', label: 'Instances', icon: Boxes },
  { path: '/modules', label: 'Modules', icon: Package },
  { path: '/emotiva', label: 'Emotiva', icon: Heart },
  { path: '/updates', label: 'Updates', icon: Bell },
  { path: '/billing', label: 'Billing', icon: CreditCard },
  { path: '/settings', label: 'Settings', icon: Settings },
];

const productItems: NavItem[] = [
  { path: '/logistics/demo', label: 'Logística', icon: Truck, section: 'Productos' },
];

export const PlatformSidebar = () => {
  return (
    <aside className="w-64 bg-white border-r border-gray-200 h-full flex flex-col">
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-brand rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-xl">C</span>
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900">Charlie</h1>
            <p className="text-xs text-gray-500">Platform</p>
          </div>
        </div>
      </div>
      
      <nav className="flex-1 p-4 overflow-y-auto">
        <ul className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.path}>
                <NavLink
                  to={item.path}
                  className={({ isActive }) =>
                    `flex items-center justify-between px-4 py-3 rounded-lg transition-colors ${
                      isActive
                        ? 'bg-brand text-white'
                        : 'text-gray-700 hover:bg-gray-100'
                    }`
                  }
                >
                  <div className="flex items-center gap-3">
                    <Icon className="w-5 h-5" />
                    <span className="font-medium">{item.label}</span>
                  </div>
                  <ChevronRight className="w-4 h-4" />
                </NavLink>
              </li>
            );
          })}
        </ul>

        {/* Sección Productos */}
        <div className="mt-6 pt-6 border-t border-gray-200">
          <h3 className="px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
            Productos
          </h3>
          <ul className="space-y-1">
            {productItems.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.path}>
                  <NavLink
                    to={item.path}
                    className={({ isActive }) =>
                      `flex items-center justify-between px-4 py-3 rounded-lg transition-colors ${
                        isActive
                          ? 'bg-brand text-white'
                          : 'text-gray-700 hover:bg-gray-100'
                      }`
                    }
                  >
                    <div className="flex items-center gap-3">
                      <Icon className="w-5 h-5" />
                      <span className="font-medium">{item.label}</span>
                    </div>
                    <ChevronRight className="w-4 h-4" />
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </div>
      </nav>
      
      <div className="p-4 border-t border-gray-200">
        <div className="bg-gray-50 rounded-lg p-4">
          <p className="text-sm font-medium text-gray-900 mb-1">¿Necesitas ayuda?</p>
          <p className="text-xs text-gray-600 mb-3">Contacta con nuestro equipo de soporte</p>
          <button className="w-full bg-brand text-white py-2 px-4 rounded-lg text-sm font-medium hover:bg-brand/90 transition-colors">
            Contactar Soporte
          </button>
        </div>
      </div>
    </aside>
  );
};
