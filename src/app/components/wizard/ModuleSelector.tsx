import { Module } from '../../types/platform';
import { Check } from 'lucide-react';

interface ModuleSelectorProps {
  modules: Module[];
  selectedModules: string[];
  onToggleModule: (moduleId: string) => void;
}

export const ModuleSelector = ({
  modules,
  selectedModules,
  onToggleModule,
}: ModuleSelectorProps) => {
  const getCategoryLabel = (category: string) => {
    const labels: Record<string, string> = {
      commerce: 'Comercio',
      marketing: 'Marketing',
      operations: 'Operaciones',
      analytics: 'Analítica',
    };
    return labels[category] || category;
  };

  const getStatusBadge = (status: string) => {
    const badges: Record<string, { label: string; className: string }> = {
      stable: { label: 'Estable', className: 'bg-green-100 text-green-700' },
      beta: { label: 'Beta', className: 'bg-yellow-100 text-yellow-700' },
      'coming-soon': { label: 'Próximamente', className: 'bg-gray-100 text-gray-700' },
    };
    return badges[status] || badges.stable;
  };

  const groupedModules = modules.reduce((acc, module) => {
    if (!acc[module.category]) {
      acc[module.category] = [];
    }
    acc[module.category].push(module);
    return acc;
  }, {} as Record<string, Module[]>);

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          Selecciona los Módulos
        </h3>
        <p className="text-sm text-gray-600">
          Elige los módulos que deseas activar para esta instancia
        </p>
      </div>

      <div className="space-y-6">
        {Object.entries(groupedModules).map(([category, categoryModules]) => (
          <div key={category}>
            <h4 className="text-sm font-semibold text-gray-700 mb-3 uppercase tracking-wide">
              {getCategoryLabel(category)}
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {categoryModules.map((module) => {
                const isSelected = selectedModules.includes(module.id);
                const isDisabled = module.status === 'coming-soon';
                const statusBadge = getStatusBadge(module.status);

                return (
                  <div
                    key={module.id}
                    onClick={() => !isDisabled && onToggleModule(module.id)}
                    className={`
                      relative border-2 rounded-lg p-4 cursor-pointer transition-all
                      ${
                        isSelected
                          ? 'border-brand bg-brand/5'
                          : 'border-gray-200 hover:border-gray-300'
                      }
                      ${isDisabled ? 'opacity-50 cursor-not-allowed' : ''}
                    `}
                  >
                    {isSelected && (
                      <div className="absolute top-2 right-2 w-6 h-6 bg-brand rounded-full flex items-center justify-center">
                        <Check className="w-4 h-4 text-white" />
                      </div>
                    )}

                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 bg-brand/10 rounded-lg flex items-center justify-center flex-shrink-0">
                        <span className="text-brand font-bold text-lg">
                          {module.icon}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h5 className="font-semibold text-gray-900">{module.name}</h5>
                          <span
                            className={`text-xs px-2 py-0.5 rounded-full ${statusBadge.className}`}
                          >
                            {statusBadge.label}
                          </span>
                        </div>
                        <p className="text-sm text-gray-600 mb-2">{module.description}</p>
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-gray-900">
                            ${module.pricing.monthly}/mes
                          </span>
                          <span className="text-xs text-gray-500">
                            por {module.pricing.per === 'instance' ? 'instancia' : module.pricing.per}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {selectedModules.length > 0 && (
        <div className="bg-brand/5 border border-brand/20 rounded-lg p-4">
          <p className="text-sm text-gray-700">
            <span className="font-semibold">{selectedModules.length}</span> módulo(s)
            seleccionado(s)
          </p>
        </div>
      )}
    </div>
  );
};
