import { GlobalMetrics } from '../components/dashboard/GlobalMetrics';
import { InstanceGrid } from '../components/dashboard/InstanceGrid';
import { Instance } from '../types/platform';

// Mock data - ODDY Market instance
const mockInstances: Instance[] = [
  {
    id: '1',
    name: 'ODDY Market',
    domain: 'oddy-market.com',
    status: 'active',
    plan: 'pro',
    modules: ['ecommerce', 'marketing', 'logistics'],
    client: {
      id: '1',
      name: 'ODDY Market',
      country: 'España',
      createdAt: '2024-01-15',
    },
    createdAt: '2024-01-15',
    metrics: {
      revenue: 125000,
      orders: 3420,
      products: 1250,
      users: 850,
      lastActivity: '2024-01-20',
    },
  },
];

const calculateGlobalMetrics = (instances: Instance[]) => {
  const totalInstances = instances.length;
  const totalRevenue = instances.reduce((sum, inst) => sum + inst.metrics.revenue, 0);
  const totalOrders = instances.reduce((sum, inst) => sum + inst.metrics.orders, 0);

  // Calculate module usage
  const moduleCounts: Record<string, number> = {};
  instances.forEach((inst) => {
    inst.modules.forEach((moduleId) => {
      moduleCounts[moduleId] = (moduleCounts[moduleId] || 0) + 1;
    });
  });

  const topModules = Object.entries(moduleCounts)
    .map(([id, count]) => ({
      id,
      name: id.charAt(0).toUpperCase() + id.slice(1),
      count,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  return { totalInstances, totalRevenue, totalOrders, topModules };
};

export const DashboardView = () => {
  const metrics = calculateGlobalMetrics(mockInstances);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Dashboard</h2>
        <p className="text-gray-600 mt-1">
          Visión general de todas tus instancias y métricas globales
        </p>
      </div>

      <GlobalMetrics
        totalInstances={metrics.totalInstances}
        totalRevenue={metrics.totalRevenue}
        totalOrders={metrics.totalOrders}
        topModules={metrics.topModules}
      />

      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-semibold text-gray-900">Instancias</h3>
        </div>
        <InstanceGrid instances={mockInstances} />
      </div>
    </div>
  );
};
