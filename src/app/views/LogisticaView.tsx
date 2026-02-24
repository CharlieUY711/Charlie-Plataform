import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Package, Plus, BarChart3, CreditCard } from 'lucide-react';
import { getCourier, createCourier, updateCourier } from '../services/logisticsService';
import { addCredits } from '../services/logisticaService';
import { ShipmentForm } from '../components/logistica/ShipmentForm';
import { ShipmentList } from '../components/logistica/ShipmentList';
import { CourierDashboard } from '../components/logistica/CourierDashboard';
import { DeliveryConfirmation } from '../components/logistica/DeliveryConfirmation';
import { BalancePanel } from '../components/logistica/BalancePanel';
import { generateShipmentLabel, downloadLabel } from '../services/labelGenerator';
import { supabase } from '../lib/supabase';
import type { Courier, Shipment } from '../types/logistics';

type Tab = 'dashboard' | 'shipments' | 'new' | 'credits';

// Onboarding steps
type OnboardingStep = 1 | 2 | 3 | 4;

export const LogisticaView = () => {
  const { tenantId } = useParams<{ tenantId: string }>();
  const [courier, setCourier] = useState<Courier | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [showDeliveryConfirmation, setShowDeliveryConfirmation] = useState<string | null>(null);
  const [_selectedShipment, setSelectedShipment] = useState<Shipment | null>(null);
  
  // Onboarding state
  const [onboardingStep, setOnboardingStep] = useState<OnboardingStep | null>(null);
  const [onboardingData, setOnboardingData] = useState({
    name: '',
    logo: null as File | null,
    logoUrl: '',
  });
  const [onboardingError, setOnboardingError] = useState<string | null>(null);

  useEffect(() => {
    if (tenantId) {
      loadCourier();
    }
  }, [tenantId]);

  const loadCourier = async () => {
    if (!tenantId) return;
    setLoading(true);
    
    // Verificar si hay onboarding pendiente en localStorage
    const onboardingKey = `logistics_onboarding_${tenantId}`;
    const onboardingCompleted = localStorage.getItem(onboardingKey);
    
    const data = await getCourier(tenantId);
    
    if (!data) {
      // No existe courier, iniciar onboarding
      setOnboardingStep(1);
      setLoading(false);
      return;
    }
    
    setCourier(data);
    
    // Si no completó onboarding y no está en localStorage, mostrar onboarding
    if (!onboardingCompleted) {
      setOnboardingStep(1);
    }
    
    setLoading(false);
  };

  // Onboarding Step 1: Nombre del courier
  const handleOnboardingStep1 = async () => {
    if (!onboardingData.name.trim()) {
      alert('Por favor ingresa el nombre de tu fletes');
      return;
    }
    setOnboardingError(null); // Limpiar errores previos
    setOnboardingStep(2);
  };

  // Onboarding Step 2: Logo (opcional)
  const handleOnboardingStep2 = async () => {
    if (!tenantId) {
      setOnboardingError('No se encontró el ID del tenant. Por favor, recarga la página.');
      return;
    }

    setLoading(true);
    setOnboardingError(null);
    
    console.log('Step 2: Iniciando creación de courier...');
    console.log('Tenant ID:', tenantId);
    console.log('Datos del onboarding:', onboardingData);

    try {
      // Verificar que Supabase esté inicializado
      if (!supabase) {
        throw new Error('Supabase no está configurado. Verifica las variables de entorno VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY.');
      }

      // Subir logo si existe
      let logoUrl = '';
      if (onboardingData.logo) {
        console.log('Subiendo logo...');
        const fileExt = onboardingData.logo.name.split('.').pop();
        const fileName = `logo_${tenantId}_${Date.now()}.${fileExt}`;
        
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('courier-logos')
          .upload(fileName, onboardingData.logo);

        if (uploadError) {
          console.error('Error subiendo logo:', uploadError);
          // No fallar si el logo falla, es opcional
          console.warn('Continuando sin logo debido a error en upload');
        } else if (uploadData) {
          const { data: urlData } = supabase.storage
            .from('courier-logos')
            .getPublicUrl(fileName);
          logoUrl = urlData.publicUrl;
          console.log('Logo subido exitosamente:', logoUrl);
        }
      }

      // Crear courier
      console.log('Creando courier en base de datos...');
      const courierData = {
        name: onboardingData.name,
        logo_url: logoUrl || undefined,
        credits: 5, // Créditos iniciales según la migración
      };
      
      console.log('Datos a insertar:', courierData);
      
      const newCourier = await createCourier(courierData);

      if (!newCourier) {
        throw new Error('No se pudo crear el courier. No se recibieron datos.');
      }

      console.log('Courier creado exitosamente:', newCourier.id);
      setCourier(newCourier);
      setOnboardingStep(3);
    } catch (error: any) {
      console.error('Error en handleOnboardingStep2:', error);
      const errorMessage = error?.message || 'Error desconocido al crear el courier. Por favor, intenta nuevamente.';
      setOnboardingError(errorMessage);
      console.error('Error completo:', {
        message: errorMessage,
        stack: error?.stack,
        error: error,
      });
    } finally {
      setLoading(false);
    }
  };

  // Onboarding Step 3: Primer envío
  const handleOnboardingStep3Complete = async () => {
    if (!courier) return;
    
    setLoading(true);
    try {
      // Agregar 5 créditos de bienvenida (si no tiene suficientes)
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
        setOnboardingStep(4);
      }
    } catch (error) {
      console.error('Error completing onboarding:', error);
      alert('Error al completar el onboarding.');
    } finally {
      setLoading(false);
    }
  };

  // Onboarding Step 4: Finalizar
  const handleOnboardingFinish = () => {
    setOnboardingStep(null);
    setActiveTab('dashboard');
    loadCourier();
  };

  const handleShipmentCreated = async (shipment: Shipment) => {
    if (courier) {
      // Si estamos en onboarding step 3, completar onboarding
      if (onboardingStep === 3) {
        await handleOnboardingStep3Complete();
      }
      
      // Generar etiqueta automáticamente
      try {
        const trackingCode = shipment.trackingCode || shipment.tracking_code || '';
        const labelUrl = await generateShipmentLabel(shipment, courier);
        downloadLabel(labelUrl, `envio_${trackingCode}.pdf`);
      } catch (error) {
        console.error('Error generating label:', error);
      }
    }
    setActiveTab('shipments');
    loadCourier(); // Recargar para actualizar créditos
  };

  const handleShipmentClick = (shipment: Shipment) => {
    setSelectedShipment(shipment);
    if (shipment.status === 'en_camino') {
      setShowDeliveryConfirmation(shipment.id);
    }
  };

  const handleDeliveryConfirmed = () => {
    setShowDeliveryConfirmation(null);
    setSelectedShipment(null);
    loadCourier();
  };

  if (loading && !courier && !onboardingStep) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  // Onboarding UI
  if (onboardingStep) {
    return (
      <div className="max-w-4xl mx-auto p-4 md:p-6">
        {/* Progress indicator */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            {[1, 2, 3, 4].map((step) => {
              const isActive = onboardingStep >= step;
              const isCurrent = onboardingStep === step;
              
              return (
                <div key={step} className="flex items-center flex-1">
                  <div className="flex flex-col items-center flex-1">
                    <div
                      className={`w-10 h-10 md:w-12 md:h-12 rounded-full flex items-center justify-center border-2 ${
                        isActive
                          ? 'bg-blue-600 border-blue-600 text-white'
                          : 'bg-white border-gray-300 text-gray-400'
                      }`}
                    >
                      {isActive && onboardingStep > step ? (
                        <span className="text-lg">✓</span>
                      ) : (
                        <span className="text-lg font-bold">{step}</span>
                      )}
                    </div>
                    <span
                      className={`mt-2 text-xs md:text-sm font-medium text-center ${
                        isCurrent ? 'text-blue-600' : isActive ? 'text-gray-600' : 'text-gray-400'
                      }`}
                    >
                      {step === 1 && 'Nombre'}
                      {step === 2 && 'Logo'}
                      {step === 3 && 'Primer Envío'}
                      {step === 4 && '¡Bienvenido!'}
                    </span>
                  </div>
                  {step < 4 && (
                    <div
                      className={`h-1 flex-1 mx-2 ${
                        onboardingStep > step ? 'bg-blue-600' : 'bg-gray-300'
                      }`}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Step content */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 md:p-8">
          {onboardingStep === 1 && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">Bienvenido — ingresá el nombre de tu fletes</h2>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Nombre del Courier *
                </label>
                <input
                  type="text"
                  value={onboardingData.name}
                  onChange={(e) => setOnboardingData({ ...onboardingData, name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Ej: Fletes Express"
                  required
                />
              </div>
              <button
                onClick={handleOnboardingStep1}
                disabled={!onboardingData.name.trim()}
                className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Continuar
              </button>
            </div>
          )}

          {onboardingStep === 2 && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">Tu logo</h2>
              <p className="text-gray-600 mb-4">Sube tu logo (opcional). Puedes hacerlo más tarde.</p>
              
              {/* Error message */}
              {onboardingError && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0">
                      <svg className="w-5 h-5 text-red-600" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                      </svg>
                    </div>
                    <div className="flex-1">
                      <h3 className="text-sm font-medium text-red-800 mb-1">Error al guardar</h3>
                      <p className="text-sm text-red-700">{onboardingError}</p>
                      {onboardingError.includes('tabla') && (
                        <p className="text-xs text-red-600 mt-2">
                          Por favor, ejecuta la migración SQL <code className="bg-red-100 px-1 rounded">002_logistics.sql</code> en tu base de datos Supabase.
                        </p>
                      )}
                    </div>
                    <button
                      onClick={() => setOnboardingError(null)}
                      className="flex-shrink-0 text-red-400 hover:text-red-600"
                    >
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                      </svg>
                    </button>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-4">
                {onboardingData.logoUrl && (
                  <img
                    src={onboardingData.logoUrl}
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
                        setOnboardingData({ ...onboardingData, logo: file });
                        setOnboardingError(null); // Limpiar error al cambiar logo
                        const reader = new FileReader();
                        reader.onload = (e) => {
                          setOnboardingData((prev) => ({
                            ...prev,
                            logoUrl: e.target?.result as string,
                          }));
                        };
                        reader.readAsDataURL(file);
                      }
                    }}
                  />
                  <div className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200">
                    {onboardingData.logoUrl ? 'Cambiar logo' : 'Subir logo'}
                  </div>
                </label>
              </div>
              <div className="flex gap-4">
                <button
                  onClick={() => {
                    setOnboardingStep(1);
                    setOnboardingError(null);
                  }}
                  className="flex-1 bg-gray-100 text-gray-700 py-3 px-4 rounded-lg font-medium hover:bg-gray-200"
                >
                  Atrás
                </button>
                <button
                  onClick={handleOnboardingStep2}
                  disabled={loading}
                  className="flex-1 bg-blue-600 text-white py-3 px-4 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Guardando...
                    </>
                  ) : (
                    'Continuar'
                  )}
                </button>
              </div>
            </div>
          )}

          {onboardingStep === 3 && courier && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">Cargá tu primer envío</h2>
              <p className="text-gray-600 mb-6">
                Completa el formulario para crear tu primer envío. Recibirás 5 créditos de bienvenida al finalizar.
              </p>
              <ShipmentForm
                courierId={courier.id}
                onShipmentCreated={handleShipmentCreated}
              />
            </div>
          )}

          {onboardingStep === 4 && (
            <div className="text-center space-y-6">
              <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                <span className="text-4xl">🎉</span>
              </div>
              <h2 className="text-3xl font-bold text-gray-900">¡Bienvenido a Charlie Platform!</h2>
              <p className="text-lg text-gray-600">
                Tu cuenta está lista. Se han agregado <strong>5 créditos de bienvenida</strong> a tu cuenta.
              </p>
              <p className="text-gray-600">
                Ya puedes comenzar a procesar envíos. Cada envío cuesta 1 crédito.
              </p>
              <button
                onClick={handleOnboardingFinish}
                className="bg-blue-600 text-white py-3 px-8 rounded-lg font-medium hover:bg-blue-700"
              >
                Comenzar
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (!courier) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600">No se encontró información del courier</p>
      </div>
    );
  }

  if (showDeliveryConfirmation) {
    return (
      <DeliveryConfirmation
        shipmentId={showDeliveryConfirmation}
        onConfirmed={handleDeliveryConfirmed}
        onCancel={() => setShowDeliveryConfirmation(null)}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-4">
          {courier.logo_url && (
            <img
              src={courier.logo_url}
              alt={courier.name}
              className="w-12 h-12 object-contain rounded-lg"
            />
          )}
          <div>
            <h1 className="text-xl md:text-2xl font-bold text-gray-900">{courier.name}</h1>
            <p className="text-sm text-gray-600">
              {courier.credits || courier.credits_balance || 0} créditos disponibles
            </p>
          </div>
        </div>
      </div>

      {/* Tabs - Mobile-first */}
      <div className="border-b border-gray-200 overflow-x-auto">
        <nav className="flex space-x-4 min-w-max">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`py-4 px-1 border-b-2 font-medium text-sm whitespace-nowrap ${
              activeTab === 'dashboard'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4" />
              Dashboard
            </div>
          </button>
          <button
            onClick={() => setActiveTab('shipments')}
            className={`py-4 px-1 border-b-2 font-medium text-sm whitespace-nowrap ${
              activeTab === 'shipments'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <div className="flex items-center gap-2">
              <Package className="w-4 h-4" />
              Envíos
            </div>
          </button>
          <button
            onClick={() => setActiveTab('new')}
            className={`py-4 px-1 border-b-2 font-medium text-sm whitespace-nowrap ${
              activeTab === 'new'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <div className="flex items-center gap-2">
              <Plus className="w-4 h-4" />
              Nuevo Envío
            </div>
          </button>
          <button
            onClick={() => setActiveTab('credits')}
            className={`py-4 px-1 border-b-2 font-medium text-sm whitespace-nowrap ${
              activeTab === 'credits'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <div className="flex items-center gap-2">
              <CreditCard className="w-4 h-4" />
              Créditos
            </div>
          </button>
        </nav>
      </div>

      {/* Tab content */}
      <div>
        {activeTab === 'dashboard' && (
          <CourierDashboard
            courierId={courier.id}
            onNewShipment={() => setActiveTab('new')}
            onUpdateStatus={() => setActiveTab('shipments')}
          />
        )}
        {activeTab === 'shipments' && (
          <ShipmentList
            courierId={courier.id}
            onShipmentClick={handleShipmentClick}
          />
        )}
        {activeTab === 'new' && (
          <ShipmentForm
            courierId={courier.id}
            onShipmentCreated={handleShipmentCreated}
          />
        )}
        {activeTab === 'credits' && (
          <div className="space-y-4">
            <BalancePanel
              currentCredits={courier.credits || courier.credits_balance || 0}
              onPurchase={async (_packId, credits, _price) => {
                if (!courier?.id) {
                  alert('Error: No se pudo identificar el courier');
                  return;
                }
                
                try {
                  const success = await addCredits(courier.id, credits, `Compra de ${credits} créditos`);
                  if (success) {
                    alert(`¡Se agregaron ${credits} créditos a tu cuenta!`);
                    loadCourier();
                  } else {
                    alert('Error al agregar créditos. Por favor, intenta nuevamente.');
                  }
                } catch (error: any) {
                  console.error('Error adding credits:', error);
                  alert(`Error: ${error.message || 'No se pudieron agregar los créditos'}`);
                }
              }}
            />
            
            {/* Botón para agregar créditos de prueba (solo en desarrollo) */}
            {import.meta.env.DEV && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <h3 className="text-sm font-semibold text-yellow-900 mb-2">
                  🧪 Modo Desarrollo - Agregar Créditos de Prueba
                </h3>
                <div className="flex gap-2 flex-wrap">
                  <button
                    onClick={async () => {
                      if (!courier?.id) {
                        alert('Error: No se pudo identificar el courier');
                        return;
                      }
                      const success = await addCredits(courier.id, 10, 'Créditos de prueba (desarrollo)');
                      if (success) {
                        alert('¡Se agregaron 10 créditos de prueba!');
                        loadCourier();
                      }
                    }}
                    className="px-3 py-1 bg-yellow-600 text-white rounded text-sm hover:bg-yellow-700"
                  >
                    +10 créditos
                  </button>
                  <button
                    onClick={async () => {
                      if (!courier?.id) {
                        alert('Error: No se pudo identificar el courier');
                        return;
                      }
                      const success = await addCredits(courier.id, 50, 'Créditos de prueba (desarrollo)');
                      if (success) {
                        alert('¡Se agregaron 50 créditos de prueba!');
                        loadCourier();
                      }
                    }}
                    className="px-3 py-1 bg-yellow-600 text-white rounded text-sm hover:bg-yellow-700"
                  >
                    +50 créditos
                  </button>
                  <button
                    onClick={async () => {
                      if (!courier?.id) {
                        alert('Error: No se pudo identificar el courier');
                        return;
                      }
                      const success = await addCredits(courier.id, 100, 'Créditos de prueba (desarrollo)');
                      if (success) {
                        alert('¡Se agregaron 100 créditos de prueba!');
                        loadCourier();
                      }
                    }}
                    className="px-3 py-1 bg-yellow-600 text-white rounded text-sm hover:bg-yellow-700"
                  >
                    +100 créditos
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
