import { useState } from 'react';
import { CreditCard, AlertCircle } from 'lucide-react';

interface BalancePanelProps {
  currentCredits: number;
  onPurchase?: (packId: string, credits: number, price: number) => void;
}

interface CreditPack {
  id: string;
  credits: number;
  price: number;
  savings?: string;
}

const creditPacks: CreditPack[] = [
  { id: 'pack_1000', credits: 1000, price: 500, savings: '50%' },
  { id: 'pack_800', credits: 800, price: 440, savings: '45%' },
  { id: 'pack_500', credits: 500, price: 325, savings: '35%' },
  { id: 'pack_300', credits: 300, price: 225, savings: '25%' },
  { id: 'pack_100', credits: 100, price: 95, savings: '5%' },
  { id: 'pack_1', credits: 1, price: 1, savings: undefined },
];

export const BalancePanel = ({ currentCredits, onPurchase }: BalancePanelProps) => {
  const [selectedPack, setSelectedPack] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  const lowBalance = currentCredits < 10;

  const handlePurchase = async (pack: CreditPack) => {
    setSelectedPack(pack.id);
    setProcessing(true);

    try {
      // TODO: Integrar con MercadoPago/Stripe
      await new Promise(resolve => setTimeout(resolve, 1000));
      onPurchase?.(pack.id, pack.credits, pack.price);
    } catch (error) {
      console.error('Error purchasing credits:', error);
      alert('Error al procesar el pago. Por favor, intenta nuevamente.');
    } finally {
      setProcessing(false);
      setSelectedPack(null);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 md:p-6">
      {/* Current Balance */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-lg font-semibold text-gray-900">Créditos Disponibles</h3>
          {lowBalance && (
            <div className="flex items-center gap-2 px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-sm">
              <AlertCircle className="w-4 h-4" />
              Bajo balance
            </div>
          )}
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-4xl md:text-5xl font-bold text-gray-900">
            {currentCredits}
          </span>
          <span className="text-gray-600 text-lg">créditos</span>
        </div>
        {lowBalance && (
          <p className="text-sm text-yellow-700 mt-2">
            Te quedan pocos créditos. Considera comprar más para continuar procesando envíos.
          </p>
        )}
      </div>

      {/* Pack Selector */}
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Comprar Créditos</h3>
        <div className="space-y-3">
          {creditPacks.map((pack) => {
            const isSelected = selectedPack === pack.id;
            const pricePerCredit = pack.price / pack.credits;

            return (
              <div
                key={pack.id}
                className={`border-2 rounded-lg p-4 transition-all ${
                  isSelected
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 hover:border-blue-300 hover:shadow-md'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <div className="text-2xl font-bold text-gray-900">
                      {pack.credits}
                    </div>
                    <div>
                      <div className="text-sm text-gray-600">envíos</div>
                      {pack.savings && (
                        <div className="text-xs text-green-600 font-medium">
                          Ahorro {pack.savings}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xl font-bold text-gray-900">
                      ${pack.price}
                    </div>
                    {pack.credits > 1 && (
                      <div className="text-xs text-gray-500">
                        ${pricePerCredit.toFixed(3)} por envío
                      </div>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => handlePurchase(pack)}
                  disabled={processing}
                  className={`w-full py-2 px-4 rounded-lg font-medium transition-colors flex items-center justify-center gap-2 ${
                    isSelected && processing
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  } disabled:opacity-50 disabled:cursor-not-allowed`}
                >
                  {processing && isSelected ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Procesando...
                    </>
                  ) : (
                    <>
                      <CreditCard className="w-4 h-4" />
                      Comprar
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
        <p className="text-xs text-gray-500 mt-4 text-center">
          * La integración con MercadoPago/Stripe se agregará próximamente
        </p>
      </div>
    </div>
  );
};
