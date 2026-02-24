import { TrendingUp, DollarSign, ShoppingCart, BarChart3 } from 'lucide-react';

interface GlobalMetricsProps {
  totalInstances: number;
  totalRevenue: number;
  totalOrders: number;
  topModules: Array<{ id: string; name: string; count: number }>;
}

export const GlobalMetrics = ({
  totalInstances,
  totalRevenue,
  totalOrders,
  topModules,
}: GlobalMetricsProps) => {
  const metricCards = [
    {
      label: 'Instancias Activas',
      value: totalInstances,
      icon: BarChart3,
      color: 'bg-blue-500',
    },
    {
      label: 'Ingresos del Mes',
      value: `$${totalRevenue.toLocaleString()}`,
      icon: DollarSign,
      color: 'bg-green-500',
    },
    {
      label: 'Órdenes Hoy',
      value: totalOrders,
      icon: ShoppingCart,
      color: 'bg-brand',
    },
    {
      label: 'Crecimiento',
      value: '+12.5%',
      icon: TrendingUp,
      color: 'bg-purple-500',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {metricCards.map((metric, index) => {
          const Icon = metric.icon;
          return (
            <div
              key={index}
              className="bg-white rounded-lg border border-gray-200 p-6"
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`${metric.color} p-3 rounded-lg`}>
                  <Icon className="w-6 h-6 text-white" />
                </div>
              </div>
              <p className="text-sm text-gray-600 mb-1">{metric.label}</p>
              <p className="text-2xl font-bold text-gray-900">{metric.value}</p>
            </div>
          );
        })}
      </div>

      {topModules.length > 0 && (
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Módulos Más Utilizados
          </h3>
          <div className="space-y-3">
            {topModules.map((module, index) => (
              <div key={module.id} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-brand/10 rounded-lg flex items-center justify-center">
                    <span className="text-brand font-bold text-sm">{index + 1}</span>
                  </div>
                  <span className="font-medium text-gray-900">{module.name}</span>
                </div>
                <div className="flex items-center gap-4">
                  <div className="w-32 bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-brand h-2 rounded-full"
                      style={{
                        width: `${(module.count / topModules[0].count) * 100}%`,
                      }}
                    />
                  </div>
                  <span className="text-sm font-semibold text-gray-700 w-8 text-right">
                    {module.count}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
