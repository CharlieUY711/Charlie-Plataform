import { Plan } from '../../types/platform';
import { Check } from 'lucide-react';

interface PlanSelectorProps {
  plans: Plan[];
  selectedPlan: string | null;
  onSelectPlan: (planId: string) => void;
  selectedModules: string[];
  modules: Array<{ id: string; name: string; price: number }>;
}

export const PlanSelector = ({
  plans,
  selectedPlan,
  onSelectPlan,
  selectedModules,
  modules,
}: PlanSelectorProps) => {
  const selectedModulesData = modules.filter((m) => selectedModules.includes(m.id));
  const modulesTotal = selectedModulesData.reduce((sum, m) => sum + m.price, 0);
  const planPrice = selectedPlan
    ? plans.find((p) => p.id === selectedPlan)?.price || 0
    : 0;
  const total = planPrice + modulesTotal;

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          Selecciona un Plan
        </h3>
        <p className="text-sm text-gray-600">
          Elige el plan que mejor se adapte a las necesidades de tu cliente
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {plans.map((plan) => {
          const isSelected = selectedPlan === plan.id;
          return (
            <div
              key={plan.id}
              onClick={() => onSelectPlan(plan.id)}
              className={`
                relative border-2 rounded-lg p-6 cursor-pointer transition-all
                ${
                  isSelected
                    ? 'border-brand bg-brand/5'
                    : 'border-gray-200 hover:border-gray-300'
                }
              `}
            >
              {isSelected && (
                <div className="absolute top-4 right-4 w-6 h-6 bg-brand rounded-full flex items-center justify-center">
                  <Check className="w-4 h-4 text-white" />
                </div>
              )}

              <div className="mb-4">
                <h4 className="text-xl font-bold text-gray-900 mb-1 capitalize">
                  {plan.name}
                </h4>
                <div className="flex items-baseline gap-1">
                  <span className="text-3xl font-bold text-gray-900">
                    ${plan.price}
                  </span>
                  <span className="text-gray-600">/mes</span>
                </div>
              </div>

              <ul className="space-y-2 mb-4">
                <li className="flex items-center gap-2 text-sm text-gray-600">
                  <Check className="w-4 h-4 text-brand" />
                  Hasta {plan.maxModules} módulos
                </li>
                <li className="flex items-center gap-2 text-sm text-gray-600">
                  <Check className="w-4 h-4 text-brand" />
                  Hasta {plan.maxProducts.toLocaleString()} productos
                </li>
                <li className="flex items-center gap-2 text-sm text-gray-600">
                  <Check className="w-4 h-4 text-brand" />
                  {plan.support}
                </li>
              </ul>
            </div>
          );
        })}
      </div>

      {selectedPlan && (
        <div className="bg-gray-50 rounded-lg p-6 border border-gray-200">
          <h4 className="text-lg font-semibold text-gray-900 mb-4">Resumen</h4>
          
          <div className="space-y-3 mb-4">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Plan seleccionado:</span>
              <span className="font-medium text-gray-900 capitalize">
                {plans.find((p) => p.id === selectedPlan)?.name} - ${planPrice}/mes
              </span>
            </div>
            
            {selectedModulesData.length > 0 && (
              <div className="border-t border-gray-200 pt-3">
                <p className="text-sm font-medium text-gray-700 mb-2">Módulos:</p>
                <div className="space-y-1">
                  {selectedModulesData.map((module) => (
                    <div key={module.id} className="flex justify-between text-sm">
                      <span className="text-gray-600">{module.name}</span>
                      <span className="font-medium text-gray-900">
                        ${module.price}/mes
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            <div className="border-t border-gray-200 pt-3 flex justify-between">
              <span className="text-base font-semibold text-gray-900">Total:</span>
              <span className="text-base font-bold text-brand">${total}/mes</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
