import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { InstanceGrid } from '../components/dashboard/InstanceGrid';
import { Instance } from '../types/platform';
import { Plus, Search, Filter } from 'lucide-react';

// Mock data
const mockInstances: Instance[] = [
  {
    id: '1',
    name: 'ODDY Market',
    domain: 'oddy-market.com',
    status: 'active',
    plan: 'pro',
    modules: ['ecommerce', 'marketing', 'logistics'],
    client: {
      id: '1',
      name: 'ODDY Market',
      country: 'España',
      createdAt: '2024-01-15',
    },
    createdAt: '2024-01-15',
    metrics: {
      revenue: 125000,
      orders: 3420,
      products: 1250,
      users: 850,
      lastActivity: '2024-01-20',
    },
  },
];

export const InstancesView = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');

  const filteredInstances = mockInstances.filter(
    (instance) =>
      instance.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      instance.domain.toLowerCase().includes(searchQuery.toLowerCase()) ||
      instance.client.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Instancias</h2>
          <p className="text-gray-600 mt-1">
            Gestiona todas tus instancias de clientes
          </p>
        </div>
        <button
          onClick={() => navigate('/instances/new')}
          className="flex items-center gap-2 bg-brand text-white px-4 py-2 rounded-lg font-medium hover:bg-brand/90 transition-colors"
        >
          <Plus className="w-5 h-5" />
          Nueva Instancia
        </button>
      </div>

      <div className="flex items-center gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Buscar instancias..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent"
          />
        </div>
        <button className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors">
          <Filter className="w-5 h-5" />
          Filtros
        </button>
      </div>

      <InstanceGrid instances={filteredInstances} />
    </div>
  );
};
