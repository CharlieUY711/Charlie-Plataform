import { useState, useEffect } from 'react';
import { CreditCard, AlertCircle, CheckCircle, Loader2 } from 'lucide-react';
import { getCreditPacks, getCreditTransactions, addCredits } from '../../services/logisticsService';
import { getCourier } from '../../services/logisticsService';
import type { CreditPack, CreditTransaction, Courier } from '../../types/logistics';

interface CreditsManagerProps {
  courierId: string;
  tenantId: string;
  onCreditsUpdated?: () => void;
}

export const CreditsManager = ({ courierId, tenantId, onCreditsUpdated }: CreditsManagerProps) => {
  const [courier, setCourier] = useState<Courier | null>(null);
  const [packs, setPacks] = useState<CreditPack[]>([]);
  const [transactions, setTransactions] = useState<CreditTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPack, setSelectedPack] = useState<CreditPack | null>(null);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    loadData();
  }, [courierId, tenantId]);

  const loadData = async () => {
    setLoading(true);
    const [courierData, packsData, transactionsData] = await Promise.all([
      getCourier(tenantId),
      getCreditPacks(),
      getCreditTransactions(courierId),
    ]);
    setCourier(courierData);
    setPacks(packsData);
    setTransactions(transactionsData);
    setLoading(false);
  };

  const handlePurchase = async (pack: CreditPack) => {
    setSelectedPack(pack);
    setProcessing(true);

    try {
      // TODO: Integrar con Stripe o MercadoPago
      // Por ahora, simulamos el pago
      const paymentIntentId = `pi_${Date.now()}`;
      const provider = 'stripe'; // o 'mercadopago'

      const success = await addCredits(courierId, pack.credits, {
        provider,
        payment_intent_id: paymentIntentId,
      });

      if (success) {
        await loadData();
        onCreditsUpdated?.();
        alert(`¡Compra exitosa! Se agregaron ${pack.credits} créditos a tu cuenta.`);
      } else {
        alert('Error al procesar el pago. Por favor, intenta nuevamente.');
      }
    } catch (error) {
      console.error('Error purchasing credits:', error);
      alert('Error al procesar el pago.');
    } finally {
      setProcessing(false);
      setSelectedPack(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const lowBalance = courier && (courier.credits || courier.credits_balance || 0) <= 10;

  return (
    <div className="space-y-6">
      {/* Balance actual */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-900">Créditos Disponibles</h2>
          {lowBalance && (
            <div className="flex items-center gap-2 px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-sm">
              <AlertCircle className="w-4 h-4" />
              Bajo balance
            </div>
          )}
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-4xl font-bold text-gray-900">
            {courier?.credits || courier?.credits_balance || 0}
          </span>
          <span className="text-gray-600">créditos</span>
        </div>
        {lowBalance && (
          <p className="text-sm text-yellow-700 mt-2">
            Te quedan pocos créditos. Considera comprar más para continuar procesando envíos.
          </p>
        )}
      </div>

      {/* Packs de créditos */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Comprar Créditos</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {packs.map((pack) => {
            const pricePerCredit = pack.price_usd / pack.credits;
            const isSelected = selectedPack?.id === pack.id;

            return (
              <div
                key={pack.id}
                className={`border-2 rounded-lg p-4 transition-all ${
                  isSelected
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 hover:border-blue-300 hover:shadow-md'
                }`}
              >
                <div className="text-center mb-4">
                  <div className="text-3xl font-bold text-gray-900 mb-1">
                    {pack.credits}
                  </div>
                  <div className="text-sm text-gray-600">créditos</div>
                </div>
                <div className="text-center mb-4">
                  <div className="text-2xl font-bold text-gray-900">
                    ${pack.price_usd.toFixed(2)}
                  </div>
                  <div className="text-xs text-gray-500">
                    ${pricePerCredit.toFixed(3)} por crédito
                  </div>
                </div>
                {pack.credits >= 100 && (
                  <div className="text-center mb-4">
                    <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">
                      Mejor precio
                    </span>
                  </div>
                )}
                <button
                  onClick={() => handlePurchase(pack)}
                  disabled={processing}
                  className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {processing && isSelected ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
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
      </div>

      {/* Historial de transacciones */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Historial de Transacciones</h2>
        {transactions.length === 0 ? (
          <p className="text-gray-500 text-center py-8">No hay transacciones aún</p>
        ) : (
          <div className="space-y-3">
            {transactions.map((transaction) => {
              const isPositive = transaction.amount > 0;
              const typeLabels = {
                purchase: 'Compra',
                deduction: 'Deducción',
                bonus: 'Bonificación',
                refund: 'Reembolso',
              };

              return (
                <div
                  key={transaction.id}
                  className="flex items-center justify-between p-4 bg-gray-50 rounded-lg"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-gray-900">
                        {typeLabels[transaction.type]}
                      </span>
                      {transaction.status === 'completed' && (
                        <CheckCircle className="w-4 h-4 text-green-600" />
                      )}
                      {transaction.status === 'pending' && (
                        <Loader2 className="w-4 h-4 text-yellow-600 animate-spin" />
                      )}
                    </div>
                    {transaction.description && (
                      <p className="text-sm text-gray-600">{transaction.description}</p>
                    )}
                    <p className="text-xs text-gray-500 mt-1">
                      {transaction.created_at ? new Date(transaction.created_at).toLocaleString('es-AR') : 'N/A'}
                    </p>
                  </div>
                  <div className={`text-lg font-bold ${isPositive ? 'text-green-600' : 'text-red-600'}`}>
                    {isPositive ? '+' : ''}
                    {transaction.amount} créditos
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
