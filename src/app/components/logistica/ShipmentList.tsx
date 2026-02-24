import { useState, useEffect } from 'react';
import { Package, MapPin, Phone, Clock, CheckCircle, AlertCircle, Truck } from 'lucide-react';
import { getShipments, updateStatus } from '../../services/logisticaService';
import type { Shipment, ShipmentStatus } from '../../types/logistics';

interface ShipmentListProps {
  courierId: string;
  onShipmentClick?: (shipment: Shipment) => void;
}

const statusConfig: Record<ShipmentStatus, { label: string; color: string; icon: any }> = {
  recibido: { label: 'Recibido', color: 'bg-blue-100 text-blue-800', icon: Package },
  en_camino: { label: 'En Camino', color: 'bg-yellow-100 text-yellow-800', icon: Truck },
  entregado: { label: 'Entregado', color: 'bg-green-100 text-green-800', icon: CheckCircle },
  con_problema: { label: 'Con Problema', color: 'bg-red-100 text-red-800', icon: AlertCircle },
};

export const ShipmentList = ({ courierId, onShipmentClick }: ShipmentListProps) => {
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<ShipmentStatus | 'all'>('all');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkUpdating, setBulkUpdating] = useState(false);

  useEffect(() => {
    loadShipments();
  }, [courierId, filter]);

  const loadShipments = async () => {
    setLoading(true);
    const data = await getShipments(courierId, filter !== 'all' ? { status: filter } : undefined);
    setShipments(data);
    setLoading(false);
  };

  const handleStatusChange = async (shipmentId: string, newStatus: ShipmentStatus) => {
    const updated = await updateStatus(shipmentId, newStatus);
    if (updated) {
      loadShipments();
    }
  };

  const handleBulkStatusChange = async (newStatus: ShipmentStatus) => {
    if (selectedIds.size === 0) return;

    setBulkUpdating(true);
    try {
      // Actualizar cada envío individualmente
      const promises = Array.from(selectedIds).map(id => updateStatus(id, newStatus));
      await Promise.all(promises);
      setSelectedIds(new Set());
      loadShipments();
    } catch (error) {
      console.error('Error actualizando envíos:', error);
      alert('Error al actualizar algunos envíos');
    } finally {
      setBulkUpdating(false);
    }
  };

  const toggleSelection = (shipmentId: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(shipmentId)) {
      newSelected.delete(shipmentId);
    } else {
      newSelected.add(shipmentId);
    }
    setSelectedIds(newSelected);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Filtros - Mobile-first: tabs horizontales */}
      <div className="flex flex-wrap gap-2 border-b border-gray-200 pb-2">
        <button
          onClick={() => setFilter('all')}
          className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
            filter === 'all'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          Todos
        </button>
        {Object.entries(statusConfig).map(([status, config]) => {
          const Icon = config.icon;
          return (
            <button
              key={status}
              onClick={() => setFilter(status as ShipmentStatus)}
              className={`px-3 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors ${
                filter === status
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="hidden sm:inline">{config.label}</span>
            </button>
          );
        })}
      </div>

      {selectedIds.size > 0 && (
        <div className="flex items-center gap-2 bg-blue-50 p-3 rounded-lg">
          <span className="text-sm text-blue-800 font-medium">
            {selectedIds.size} seleccionado{selectedIds.size > 1 ? 's' : ''}
          </span>
          <select
            onChange={(e) => handleBulkStatusChange(e.target.value as ShipmentStatus)}
            disabled={bulkUpdating}
            className="flex-1 px-3 py-2 border border-blue-300 rounded-lg text-sm bg-white"
          >
            <option value="">Cambiar estado a...</option>
            <option value="en_camino">En Camino</option>
            <option value="entregado">Entregado</option>
            <option value="con_problema">Con Problema</option>
          </select>
        </div>
      )}

      {/* Lista de envíos - Mobile: cards, Desktop: puede ser tabla */}
      <div className="space-y-3">
        {shipments.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <Package className="w-12 h-12 mx-auto mb-4 text-gray-300" />
            <p>No hay envíos {filter !== 'all' ? `con estado "${statusConfig[filter as ShipmentStatus]?.label}"` : ''}</p>
          </div>
        ) : (
          shipments.map((shipment) => {
            const StatusIcon = statusConfig[shipment.status].icon;
            const isSelected = selectedIds.has(shipment.id);

            return (
              <div
                key={shipment.id}
                className={`bg-white border rounded-lg p-4 hover:shadow-md transition-shadow ${
                  isSelected ? 'border-blue-500 bg-blue-50' : 'border-gray-200'
                }`}
              >
                <div className="flex items-start gap-3">
                  {/* Checkbox para selección múltiple - solo en desktop */}
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => toggleSelection(shipment.id)}
                    className="hidden sm:block mt-1 w-5 h-5 text-blue-600 rounded focus:ring-blue-500"
                  />

                  {/* Contenido */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-4 mb-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <h3 className="font-semibold text-gray-900 truncate">
                            {shipment.recipientName || shipment.recipient_name}
                          </h3>
                          <span className="text-xs text-gray-500 font-mono">
                            #{shipment.trackingCode || shipment.tracking_code}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-sm text-gray-600">
                          <div className="flex items-center gap-1 min-w-0">
                            <MapPin className="w-4 h-4 flex-shrink-0" />
                            <span className="truncate max-w-xs">
                              {shipment.recipientAddress || shipment.recipient_address}
                            </span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Phone className="w-4 h-4" />
                            <span>{shipment.recipientPhone || shipment.recipient_phone}</span>
                          </div>
                          {(shipment.recipientCity || (shipment as any).recipient_city) && (
                            <div className="flex items-center gap-1">
                              <span className="text-xs text-gray-500">
                                {shipment.recipientCity || (shipment as any).recipient_city}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Estado */}
                      <div className={`px-2 py-1 rounded-full text-xs font-medium flex items-center gap-1 flex-shrink-0 ${statusConfig[shipment.status].color}`}>
                        <StatusIcon className="w-3 h-3" />
                        <span className="hidden sm:inline">{statusConfig[shipment.status].label}</span>
                      </div>
                    </div>

                    {/* Acciones rápidas */}
                    <div className="flex flex-wrap gap-2 mt-3">
                      {shipment.status !== 'entregado' && shipment.status !== 'con_problema' && (
                        <>
                          {shipment.status === 'recibido' && (
                            <button
                              onClick={() => handleStatusChange(shipment.id, 'en_camino')}
                              className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded text-sm font-medium hover:bg-yellow-200"
                            >
                              En Camino
                            </button>
                          )}
                          {shipment.status === 'en_camino' && (
                            <button
                              onClick={() => onShipmentClick?.(shipment)}
                              className="px-3 py-1 bg-green-100 text-green-800 rounded text-sm font-medium hover:bg-green-200"
                            >
                              Entregar
                            </button>
                          )}
                          <button
                            onClick={() => handleStatusChange(shipment.id, 'con_problema')}
                            className="px-3 py-1 bg-red-100 text-red-800 rounded text-sm font-medium hover:bg-red-200"
                          >
                            Problema
                          </button>
                        </>
                      )}
                      <button
                        onClick={() => onShipmentClick?.(shipment)}
                        className="px-3 py-1 bg-gray-100 text-gray-700 rounded text-sm font-medium hover:bg-gray-200"
                      >
                        Ver
                      </button>
                    </div>

                    {/* Timestamp */}
                    <div className="flex items-center gap-1 text-xs text-gray-400 mt-2">
                      <Clock className="w-3 h-3" />
                      <span>
                        {shipment.createdAt || shipment.created_at ? new Date(shipment.createdAt || shipment.created_at || '').toLocaleString('es-AR') : 'N/A'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
