import { useState } from 'react';
import { Check, Upload, MapPin, Package, Gift, Loader2 } from 'lucide-react';
import { createCourier, updateCourier, addCourierZone } from '../../services/logisticsService';
import { supabase } from '../../lib/supabase';
import { ShipmentIntake } from './ShipmentIntake';
import type { Courier } from '../../types/logistics';

interface OnboardingFlowProps {
  tenantId: string;
  onComplete: (courier: Courier) => void;
}

const steps = [
  { number: 1, title: 'Información Básica', icon: Upload },
  { number: 2, title: 'Zonas de Cobertura', icon: MapPin },
  { number: 3, title: 'Primer Envío', icon: Package },
  { number: 4, title: '¡Bienvenido!', icon: Gift },
];

export const OnboardingFlow = ({ tenantId, onComplete }: OnboardingFlowProps) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [courier, setCourier] = useState<Courier | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    logo: null as File | null,
    logoUrl: '',
    phone: '',
    email: '',
  });
  const [zones, setZones] = useState<Array<{ city: string; neighborhood?: string }>>([
    { city: '', neighborhood: '' },
  ]);

  const handleStep1Submit = async () => {
    if (!formData.name.trim()) {
      alert('Por favor ingresa el nombre del courier');
      return;
    }

    setLoading(true);

    try {
      // Subir logo si existe
      let logoUrl = '';
      if (formData.logo) {
        if (!supabase) {
          throw new Error('Supabase no está inicializado');
        }
        const fileExt = formData.logo.name.split('.').pop();
        const fileName = `${Date.now()}.${fileExt}`;
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('courier-logos')
          .upload(fileName, formData.logo);

        if (!uploadError && uploadData) {
          const { data: urlData } = supabase.storage
            .from('courier-logos')
            .getPublicUrl(fileName);
          logoUrl = urlData.publicUrl;
        }
      }

      // Crear courier
      const newCourier = await createCourier({
        name: formData.name,
        logo_url: logoUrl || undefined,
        phone: formData.phone || undefined,
        email: formData.email || undefined,
        credits: 0,
      });

      if (newCourier) {
        setCourier(newCourier);
        setCurrentStep(2);
      }
    } catch (error) {
      console.error('Error creating courier:', error);
      alert('Error al crear el courier. Por favor, intenta nuevamente.');
    } finally {
      setLoading(false);
    }
  };

  const handleStep2Submit = async () => {
    if (!courier) return;

    setLoading(true);

    try {
      // Agregar zonas
      for (const zone of zones) {
        if (zone.city.trim()) {
          await addCourierZone({
            courier_id: courier.id,
            city: zone.city,
            neighborhood: zone.neighborhood || undefined,
          });
        }
      }

      setCurrentStep(3);
    } catch (error) {
      console.error('Error adding zones:', error);
      alert('Error al agregar zonas. Por favor, intenta nuevamente.');
    } finally {
      setLoading(false);
    }
  };

  const handleStep3Complete = async () => {
    if (!courier) return;

    setLoading(true);

    try {
      // Agregar 5 créditos de bienvenida
      const currentCredits = courier.credits || 0;
      const updated = await updateCourier(courier.id, {
        credits: Math.max(currentCredits, 5), // Asegurar al menos 5 créditos
      });

      if (updated) {
        // Registrar transacción de bonus
        if (!supabase) {
          throw new Error('Supabase no está inicializado');
        }
        await supabase.from('credit_transactions').insert({
          courier_id: courier.id,
          type: 'bonus',
          amount: 5,
          description: 'Créditos de bienvenida',
          balance_after: updated.credits || 5,
        });

        // Marcar onboarding como completado en localStorage
        const onboardingKey = `logistics_onboarding_${tenantId}`;
        localStorage.setItem(onboardingKey, 'completed');

        setCourier(updated);
        setCurrentStep(4);
      }
    } catch (error) {
      console.error('Error completing onboarding:', error);
      alert('Error al completar el onboarding.');
    } finally {
      setLoading(false);
    }
  };

  const handleFinish = () => {
    if (courier) {
      onComplete(courier);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      {/* Progress bar */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          {steps.map((step, index) => {
            const StepIcon = step.icon;
            const isActive = currentStep >= step.number;
            const isCurrent = currentStep === step.number;

            return (
              <div key={step.number} className="flex items-center flex-1">
                <div className="flex flex-col items-center flex-1">
                  <div
                    className={`w-12 h-12 rounded-full flex items-center justify-center border-2 ${
                      isActive
                        ? 'bg-blue-600 border-blue-600 text-white'
                        : 'bg-white border-gray-300 text-gray-400'
                    }`}
                  >
                    {isActive && currentStep > step.number ? (
                      <Check className="w-6 h-6" />
                    ) : (
                      <StepIcon className="w-6 h-6" />
                    )}
                  </div>
                  <span
                    className={`mt-2 text-sm font-medium ${
                      isCurrent ? 'text-blue-600' : isActive ? 'text-gray-600' : 'text-gray-400'
                    }`}
                  >
                    {step.title}
                  </span>
                </div>
                {index < steps.length - 1 && (
                  <div
                    className={`h-1 flex-1 mx-2 ${
                      currentStep > step.number ? 'bg-blue-600' : 'bg-gray-300'
                    }`}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Step content */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
        {currentStep === 1 && (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Información Básica</h2>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Nombre del Courier *
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Ej: Envíos Rápidos"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Logo (opcional)
              </label>
              <div className="flex items-center gap-4">
                {formData.logoUrl && (
                  <img
                    src={formData.logoUrl}
                    alt="Logo preview"
                    className="w-20 h-20 object-contain rounded-lg border border-gray-300"
                  />
                )}
                <label className="cursor-pointer">
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setFormData({ ...formData, logo: file });
                        const reader = new FileReader();
                        reader.onload = (e) => {
                          setFormData((prev) => ({
                            ...prev,
                            logoUrl: e.target?.result as string,
                          }));
                        };
                        reader.readAsDataURL(file);
                      }
                    }}
                  />
                  <div className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200">
                    {formData.logoUrl ? 'Cambiar logo' : 'Subir logo'}
                  </div>
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Teléfono
                </label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            <button
              onClick={handleStep1Submit}
              disabled={loading || !formData.name.trim()}
              className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin mr-2" />
                  Creando...
                </>
              ) : (
                'Continuar'
              )}
            </button>
          </div>
        )}

        {currentStep === 2 && (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Zonas de Cobertura</h2>
            <p className="text-gray-600 mb-6">
              Indica las ciudades y barrios donde realizas entregas
            </p>

            <div className="space-y-4">
              {zones.map((zone, index) => (
                <div key={index} className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Ciudad *
                    </label>
                    <input
                      type="text"
                      value={zone.city}
                      onChange={(e) => {
                        const newZones = [...zones];
                        newZones[index].city = e.target.value;
                        setZones(newZones);
                      }}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Ej: Buenos Aires"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Barrio (opcional)
                    </label>
                    <input
                      type="text"
                      value={zone.neighborhood}
                      onChange={(e) => {
                        const newZones = [...zones];
                        newZones[index].neighborhood = e.target.value;
                        setZones(newZones);
                      }}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Ej: Palermo"
                    />
                  </div>
                </div>
              ))}
            </div>

            <button
              onClick={() => setZones([...zones, { city: '', neighborhood: '' }])}
              className="text-blue-600 hover:text-blue-700 text-sm font-medium"
            >
              + Agregar otra zona
            </button>

            <div className="flex gap-4">
              <button
                onClick={() => setCurrentStep(1)}
                className="flex-1 bg-gray-100 text-gray-700 py-3 px-4 rounded-lg font-medium hover:bg-gray-200"
              >
                Atrás
              </button>
              <button
                onClick={handleStep2Submit}
                disabled={loading}
                className="flex-1 bg-blue-600 text-white py-3 px-4 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin mr-2" />
                    Guardando...
                  </>
                ) : (
                  'Continuar'
                )}
              </button>
            </div>
          </div>
        )}

        {currentStep === 3 && courier && (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Crea tu Primer Envío</h2>
            <p className="text-gray-600 mb-6">
              Sube una foto del remito y el sistema extraerá automáticamente los datos.
              Luego podrás revisar y corregir si es necesario.
            </p>

            <ShipmentIntake
              courierId={courier.id}
              onShipmentCreated={() => {
                handleStep3Complete();
              }}
            />
          </div>
        )}

        {currentStep === 4 && (
          <div className="text-center space-y-6">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto">
              <Gift className="w-10 h-10 text-green-600" />
            </div>
            <h2 className="text-3xl font-bold text-gray-900">¡Bienvenido a Charlie Platform!</h2>
            <p className="text-lg text-gray-600">
              Tu cuenta está lista. Se han agregado <strong>5 créditos de bienvenida</strong> a tu cuenta.
            </p>
            <p className="text-gray-600">
              Ya puedes comenzar a procesar envíos. Cada envío cuesta 1 crédito.
            </p>
            <button
              onClick={handleFinish}
              className="bg-blue-600 text-white py-3 px-8 rounded-lg font-medium hover:bg-blue-700"
            >
              Comenzar
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

