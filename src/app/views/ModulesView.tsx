import { Module } from '../types/platform';
import { CheckCircle2, Clock, AlertCircle } from 'lucide-react';

// Mock data
const mockModules: Module[] = [
  {
    id: 'ecommerce',
    name: 'eCommerce',
    description: 'Tienda online completa con gestión de productos, carrito y pagos',
    icon: '🛒',
    category: 'commerce',
    pricing: { monthly: 99, per: 'instance' },
    status: 'stable',
  },
  {
    id: 'marketing',
    name: 'Marketing',
    description: 'Herramientas de marketing digital y automatización de campañas',
    icon: '📢',
    category: 'marketing',
    pricing: { monthly: 79, per: 'instance' },
    status: 'stable',
  },
  {
    id: 'erp',
    name: 'ERP',
    description: 'Sistema de planificación de recursos empresariales',
    icon: '📊',
    category: 'operations',
    pricing: { monthly: 149, per: 'instance' },
    status: 'stable',
  },
  {
    id: 'crm',
    name: 'CRM',
    description: 'Gestión de relaciones con clientes y pipeline de ventas',
    icon: '👥',
    category: 'operations',
    pricing: { monthly: 89, per: 'instance' },
    status: 'stable',
  },
  {
    id: 'logistics',
    name: 'Logistics',
    description: 'Gestión de inventario, almacén y envíos',
    icon: '📦',
    category: 'operations',
    pricing: { monthly: 119, per: 'instance' },
    status: 'stable',
  },
  {
    id: 'pos',
    name: 'POS',
    description: 'Punto de venta para tiendas físicas',
    icon: '💳',
    category: 'commerce',
    pricing: { monthly: 69, per: 'transaction' },
    status: 'beta',
  },
  {
    id: 'rrss',
    name: 'Redes Sociales',
    description: 'Gestión y programación de publicaciones en redes sociales',
    icon: '📱',
    category: 'marketing',
    pricing: { monthly: 59, per: 'instance' },
    status: 'stable',
  },
  {
    id: 'projects',
    name: 'Projects',
    description: 'Gestión de proyectos y equipos',
    icon: '📋',
    category: 'operations',
    pricing: { monthly: 79, per: 'instance' },
    status: 'beta',
  },
];

const getCategoryLabel = (category: string) => {
  const labels: Record<string, string> = {
    commerce: 'Comercio',
    marketing: 'Marketing',
    operations: 'Operaciones',
    analytics: 'Analítica',
  };
  return labels[category] || category;
};

const getStatusConfig = (status: string) => {
  const configs: Record<string, { icon: typeof CheckCircle2; label: string; className: string }> = {
    stable: {
      icon: CheckCircle2,
      label: 'Estable',
      className: 'bg-green-100 text-green-700',
    },
    beta: {
      icon: Clock,
      label: 'Beta',
      className: 'bg-yellow-100 text-yellow-700',
    },
    'coming-soon': {
      icon: AlertCircle,
      label: 'Próximamente',
      className: 'bg-gray-100 text-gray-700',
    },
  };
  return configs[status] || configs.stable;
};

export const ModulesView = () => {
  const groupedModules = mockModules.reduce((acc, module) => {
    if (!acc[module.category]) {
      acc[module.category] = [];
    }
    acc[module.category].push(module);
    return acc;
  }, {} as Record<string, Module[]>);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Módulos</h2>
        <p className="text-gray-600 mt-1">
          Explora todos los módulos disponibles en la plataforma
        </p>
      </div>

      <div className="space-y-8">
        {Object.entries(groupedModules).map(([category, modules]) => {
          return (
            <div key={category}>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                {getCategoryLabel(category)}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {modules.map((module) => {
                  const statusConfig = getStatusConfig(module.status);
                  const StatusIcon = statusConfig.icon;
                  return (
                    <div
                      key={module.id}
                      className="bg-white rounded-lg border border-gray-200 p-6 hover:shadow-lg transition-shadow"
                    >
                      <div className="flex items-start justify-between mb-4">
                        <div className="w-12 h-12 bg-brand/10 rounded-lg flex items-center justify-center text-2xl">
                          {module.icon}
                        </div>
                        <div
                          className={`flex items-center gap-1 px-2 py-1 rounded-full ${statusConfig.className}`}
                        >
                          <StatusIcon className="w-3 h-3" />
                          <span className="text-xs font-medium">{statusConfig.label}</span>
                        </div>
                      </div>

                      <h4 className="text-lg font-semibold text-gray-900 mb-2">
                        {module.name}
                      </h4>
                      <p className="text-sm text-gray-600 mb-4">{module.description}</p>

                      <div className="flex items-center justify-between pt-4 border-t border-gray-200">
                        <div>
                          <p className="text-sm text-gray-500">Precio</p>
                          <p className="text-lg font-bold text-gray-900">
                            ${module.pricing.monthly}/mes
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm text-gray-500">Por</p>
                          <p className="text-sm font-medium text-gray-700">
                            {module.pricing.per === 'instance'
                              ? 'Instancia'
                              : module.pricing.per}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
