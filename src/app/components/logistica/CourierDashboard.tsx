import { useState, useEffect } from 'react';
import { Package, TrendingUp, Clock, AlertCircle, Plus, RefreshCw } from 'lucide-react';
import { getStats, getShipments, getBalance } from '../../services/logisticaService';
import { BalancePanel } from './BalancePanel';
import type { Shipment } from '../../types/logistics';

interface CourierDashboardProps {
  courierId: string;
  onNewShipment?: () => void;
  onUpdateStatus?: () => void;
}

export const CourierDashboard = ({ courierId, onNewShipment, onUpdateStatus }: CourierDashboardProps) => {
  const [stats, setStats] = useState<{
    total: number;
    recibido: number;
    en_camino: number;
    entregado: number;
    con_problema: number;
    successRate: number;
  } | null>(null);
  const [balance, setBalance] = useState<number | null>(null);
  const [recentShipments, setRecentShipments] = useState<Shipment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
  }, [courierId]);

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const [statsData, shipmentsData, balanceData] = await Promise.all([
        getStats(courierId),
        getShipments(courierId, { limit: 5 }),
        getBalance(courierId),
      ]);
      setStats(statsData);
      setRecentShipments(shipmentsData);
      setBalance(balanceData);
    } catch (error) {
      console.error('Error loading dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="text-center py-12 text-gray-500">
        <AlertCircle className="w-12 h-12 mx-auto mb-4 text-gray-300" />
        <p>No se pudieron cargar las métricas</p>
      </div>
    );
  }

  const statusConfig: Record<string, { label: string; color: string }> = {
    recibido: { label: 'Recibido', color: 'bg-blue-100 text-blue-800' },
    en_camino: { label: 'En Camino', color: 'bg-yellow-100 text-yellow-800' },
    entregado: { label: 'Entregado', color: 'bg-green-100 text-green-800' },
    con_problema: { label: 'Con Problema', color: 'bg-red-100 text-red-800' },
  };

  return (
    <div className="space-y-6">
      {/* Stats Row - Mobile: 2 cols, Desktop: 4 cols */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <MetricCard
          icon={Package}
          label="Total Envíos"
          value={stats.total}
          color="blue"
        />
        <MetricCard
          icon={TrendingUp}
          label="Entregados"
          value={stats.entregado}
          color="green"
        />
        <MetricCard
          icon={Clock}
          label="En Camino"
          value={stats.en_camino}
          color="yellow"
        />
        <MetricCard
          icon={TrendingUp}
          label="Tasa de Éxito"
          value={`${stats.successRate}%`}
          color="purple"
        />
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 md:p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Acciones Rápidas</h2>
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={onNewShipment}
            className="flex-1 bg-blue-600 text-white py-3 px-4 rounded-lg font-medium hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
          >
            <Plus className="w-5 h-5" />
            Nuevo Envío
          </button>
          <button
            onClick={onUpdateStatus}
            className="flex-1 bg-gray-100 text-gray-700 py-3 px-4 rounded-lg font-medium hover:bg-gray-200 transition-colors flex items-center justify-center gap-2"
          >
            <RefreshCw className="w-5 h-5" />
            Actualizar Estado
          </button>
        </div>
      </div>

      {/* Recent Shipments */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 md:p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Envíos Recientes</h2>
        {recentShipments.length === 0 ? (
          <p className="text-gray-500 text-sm text-center py-8">Aún no hay envíos registrados</p>
        ) : (
          <div className="space-y-3">
            {recentShipments.map((shipment) => {
              const status = statusConfig[shipment.status] || statusConfig.recibido;
              return (
                <div
                  key={shipment.id}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="font-medium text-gray-900 truncate">
                        {shipment.recipientName || shipment.recipient_name}
                      </span>
                      <span className="text-xs text-gray-500 font-mono">
                        #{shipment.trackingCode || shipment.tracking_code}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 truncate">
                      {shipment.recipientAddress || shipment.recipient_address}
                    </p>
                  </div>
                  <div className="ml-4 flex-shrink-0">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${status.color}`}>
                      {status.label}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Balance Panel */}
      {balance !== null && (
        <BalancePanel
          currentCredits={balance}
          onPurchase={(packId, credits, price) => {
            // TODO: Integrar con servicio de compra
            console.log('Purchase:', { packId, credits, price });
            loadDashboard();
          }}
        />
      )}

    </div>
  );
};

interface MetricCardProps {
  icon: any;
  label: string;
  value: string | number;
  color: 'blue' | 'green' | 'yellow' | 'purple';
}

const MetricCard = ({ icon: Icon, label, value, color }: MetricCardProps) => {
  const colorClasses = {
    blue: 'bg-blue-100 text-blue-600',
    green: 'bg-green-100 text-green-600',
    yellow: 'bg-yellow-100 text-yellow-600',
    purple: 'bg-purple-100 text-purple-600',
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 md:p-6">
      <div className="flex items-center justify-between mb-2">
        <div className={`p-2 rounded-lg ${colorClasses[color]}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
      <p className="text-2xl md:text-3xl font-bold text-gray-900 mb-1">{value}</p>
      <p className="text-xs md:text-sm text-gray-600">{label}</p>
    </div>
  );
};
