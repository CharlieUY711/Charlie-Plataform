import { useState } from 'react';
import { Module, Plan, ModuleId } from '../../types/platform';
import { ModuleSelector } from './ModuleSelector';
import { PlanSelector } from './PlanSelector';
import { ChevronRight, ChevronLeft } from 'lucide-react';

interface NewInstanceWizardProps {
  modules: Module[];
  plans: Plan[];
  onSubmit: (data: {
    clientName: string;
    domain: string;
    country: string;
    modules: ModuleId[];
    plan: string;
  }) => void;
}

export const NewInstanceWizard = ({
  modules,
  plans,
  onSubmit,
}: NewInstanceWizardProps) => {
  const [step, setStep] = useState(1);
  const [clientName, setClientName] = useState('');
  const [domain, setDomain] = useState('');
  const [country, setCountry] = useState('');
  const [selectedModules, setSelectedModules] = useState<string[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);

  const handleToggleModule = (moduleId: string) => {
    setSelectedModules((prev) =>
      prev.includes(moduleId)
        ? prev.filter((id) => id !== moduleId)
        : [...prev, moduleId]
    );
  };

  const handleNext = () => {
    if (step === 1) {
      if (clientName && domain && country) {
        setStep(2);
      }
    } else if (step === 2) {
      if (selectedModules.length > 0) {
        setStep(3);
      }
    }
  };

  const handleBack = () => {
    if (step > 1) {
      setStep(step - 1);
    }
  };

  const handleSubmit = () => {
    if (selectedPlan) {
      onSubmit({
        clientName,
        domain,
        country,
        modules: selectedModules as ModuleId[],
        plan: selectedPlan,
      });
    }
  };

  const selectedModulesData = modules
    .filter((m) => selectedModules.includes(m.id))
    .map((m) => ({ id: m.id, name: m.name, price: m.pricing.monthly }));

  return (
    <div className="max-w-4xl mx-auto">
      {/* Progress Steps */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          {[1, 2, 3].map((s) => (
            <div key={s} className="flex items-center flex-1">
              <div className="flex flex-col items-center flex-1">
                <div
                  className={`
                    w-10 h-10 rounded-full flex items-center justify-center font-semibold
                    ${
                      step >= s
                        ? 'bg-brand text-white'
                        : 'bg-gray-200 text-gray-600'
                    }
                  `}
                >
                  {s}
                </div>
                <span className="mt-2 text-xs font-medium text-gray-600">
                  {s === 1 && 'Cliente'}
                  {s === 2 && 'Módulos'}
                  {s === 3 && 'Plan'}
                </span>
              </div>
              {s < 3 && (
                <div
                  className={`flex-1 h-1 mx-2 ${
                    step > s ? 'bg-brand' : 'bg-gray-200'
                  }`}
                />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Step Content */}
      <div className="bg-white rounded-lg border border-gray-200 p-8">
        {step === 1 && (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Información del Cliente
              </h3>
              <p className="text-sm text-gray-600">
                Ingresa los datos básicos del cliente para la nueva instancia
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Nombre del Cliente *
                </label>
                <input
                  type="text"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Ej: ODDY Market"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Dominio *
                </label>
                <input
                  type="text"
                  value={domain}
                  onChange={(e) => setDomain(e.target.value)}
                  placeholder="Ej: oddy-market.com"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  País *
                </label>
                <input
                  type="text"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  placeholder="Ej: España"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent"
                />
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <ModuleSelector
            modules={modules}
            selectedModules={selectedModules}
            onToggleModule={handleToggleModule}
          />
        )}

        {step === 3 && (
          <PlanSelector
            plans={plans}
            selectedPlan={selectedPlan}
            onSelectPlan={setSelectedPlan}
            selectedModules={selectedModules}
            modules={selectedModulesData}
          />
        )}
      </div>

      {/* Navigation Buttons */}
      <div className="flex justify-between mt-6">
        <button
          onClick={handleBack}
          disabled={step === 1}
          className={`
            flex items-center gap-2 px-6 py-2 rounded-lg font-medium transition-colors
            ${
              step === 1
                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
            }
          `}
        >
          <ChevronLeft className="w-4 h-4" />
          Atrás
        </button>

        {step < 3 ? (
          <button
            onClick={handleNext}
            disabled={
              (step === 1 && (!clientName || !domain || !country)) ||
              (step === 2 && selectedModules.length === 0)
            }
            className={`
              flex items-center gap-2 px-6 py-2 rounded-lg font-medium transition-colors
              ${
                (step === 1 && (!clientName || !domain || !country)) ||
                (step === 2 && selectedModules.length === 0)
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  : 'bg-brand text-white hover:bg-brand/90'
              }
            `}
          >
            Siguiente
            <ChevronRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            onClick={handleSubmit}
            disabled={!selectedPlan}
            className={`
              px-6 py-2 rounded-lg font-medium transition-colors
              ${
                !selectedPlan
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  : 'bg-brand text-white hover:bg-brand/90'
              }
            `}
          >
            Crear Instancia
          </button>
        )}
      </div>
    </div>
  );
};
