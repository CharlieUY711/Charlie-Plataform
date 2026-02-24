import { Instance } from '../../types/platform';
import { CheckCircle2, XCircle, Clock, AlertCircle } from 'lucide-react';

interface InstanceCardProps {
  instance: Instance;
}

const statusConfig = {
  active: { icon: CheckCircle2, color: 'text-green-600', bg: 'bg-green-50', label: 'Activa' },
  inactive: { icon: XCircle, color: 'text-gray-600', bg: 'bg-gray-50', label: 'Inactiva' },
  suspended: { icon: AlertCircle, color: 'text-red-600', bg: 'bg-red-50', label: 'Suspendida' },
  pending: { icon: Clock, color: 'text-yellow-600', bg: 'bg-yellow-50', label: 'Pendiente' },
};

export const InstanceCard = ({ instance }: InstanceCardProps) => {
  const status = statusConfig[instance.status];
  const StatusIcon = status.icon;

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6 hover:shadow-lg transition-shadow">
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-gray-900 mb-1">{instance.name}</h3>
          <p className="text-sm text-gray-500">{instance.domain}</p>
        </div>
        <div className={`flex items-center gap-2 px-3 py-1 rounded-full ${status.bg}`}>
          <StatusIcon className={`w-4 h-4 ${status.color}`} />
          <span className={`text-xs font-medium ${status.color}`}>{status.label}</span>
        </div>
      </div>
      
      <div className="space-y-3 mb-4">
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-600">Cliente:</span>
          <span className="font-medium text-gray-900">{instance.client.name}</span>
        </div>
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-600">Plan:</span>
          <span className="font-medium text-gray-900 capitalize">{instance.plan}</span>
        </div>
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-600">Módulos:</span>
          <span className="font-medium text-gray-900">{instance.modules.length}</span>
        </div>
      </div>
      
      <div className="grid grid-cols-2 gap-3 pt-4 border-t border-gray-200">
        <div>
          <p className="text-xs text-gray-500 mb-1">Ingresos</p>
          <p className="text-sm font-semibold text-gray-900">
            ${instance.metrics.revenue.toLocaleString()}
          </p>
        </div>
        <div>
          <p className="text-xs text-gray-500 mb-1">Órdenes</p>
          <p className="text-sm font-semibold text-gray-900">
            {instance.metrics.orders.toLocaleString()}
          </p>
        </div>
      </div>
      
      <div className="mt-4 flex gap-2">
        <button className="flex-1 bg-brand text-white py-2 px-4 rounded-lg text-sm font-medium hover:bg-brand/90 transition-colors">
          Ver Detalles
        </button>
        <button className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">
          Config
        </button>
      </div>
    </div>
  );
};
