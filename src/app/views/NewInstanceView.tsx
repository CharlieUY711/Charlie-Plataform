import { NewInstanceWizard } from '../components/wizard/NewInstanceWizard';
import { Module, Plan, ModuleId } from '../types/platform';
import { useNavigate } from 'react-router-dom';

// Mock data
const mockModules: Module[] = [
  {
    id: 'ecommerce',
    name: 'eCommerce',
    description: 'Tienda online completa con gestión de productos, carrito y pagos',
    icon: '🛒',
    category: 'commerce',
    pricing: { monthly: 99, per: 'instance' },
    status: 'stable',
  },
  {
    id: 'marketing',
    name: 'Marketing',
    description: 'Herramientas de marketing digital y automatización de campañas',
    icon: '📢',
    category: 'marketing',
    pricing: { monthly: 79, per: 'instance' },
    status: 'stable',
  },
  {
    id: 'erp',
    name: 'ERP',
    description: 'Sistema de planificación de recursos empresariales',
    icon: '📊',
    category: 'operations',
    pricing: { monthly: 149, per: 'instance' },
    status: 'stable',
  },
  {
    id: 'crm',
    name: 'CRM',
    description: 'Gestión de relaciones con clientes y pipeline de ventas',
    icon: '👥',
    category: 'operations',
    pricing: { monthly: 89, per: 'instance' },
    status: 'stable',
  },
  {
    id: 'logistics',
    name: 'Logistics',
    description: 'Gestión de inventario, almacén y envíos',
    icon: '📦',
    category: 'operations',
    pricing: { monthly: 119, per: 'instance' },
    status: 'stable',
  },
  {
    id: 'pos',
    name: 'POS',
    description: 'Punto de venta para tiendas físicas',
    icon: '💳',
    category: 'commerce',
    pricing: { monthly: 69, per: 'transaction' },
    status: 'beta',
  },
  {
    id: 'rrss',
    name: 'Redes Sociales',
    description: 'Gestión y programación de publicaciones en redes sociales',
    icon: '📱',
    category: 'marketing',
    pricing: { monthly: 59, per: 'instance' },
    status: 'stable',
  },
  {
    id: 'projects',
    name: 'Projects',
    description: 'Gestión de proyectos y equipos',
    icon: '📋',
    category: 'operations',
    pricing: { monthly: 79, per: 'instance' },
    status: 'beta',
  },
];

const mockPlans: Plan[] = [
  {
    id: 'starter',
    name: 'Starter',
    price: 199,
    maxModules: 3,
    maxProducts: 1000,
    support: 'Soporte por email',
  },
  {
    id: 'pro',
    name: 'Pro',
    price: 499,
    maxModules: 8,
    maxProducts: 10000,
    support: 'Soporte prioritario 24/7',
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    price: 999,
    maxModules: -1,
    maxProducts: -1,
    support: 'Soporte dedicado + Account Manager',
  },
];

export const NewInstanceView = () => {
  const navigate = useNavigate();

  const handleSubmit = (data: {
    clientName: string;
    domain: string;
    country: string;
    modules: ModuleId[];
    plan: string;
  }) => {
    console.log('Creating instance with data:', data);
    // Here you would make an API call to create the instance
    // For now, just navigate back to instances
    navigate('/instances');
  };

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Nueva Instancia</h2>
        <p className="text-gray-600 mt-1">
          Crea una nueva instancia para un cliente
        </p>
      </div>

      <NewInstanceWizard
        modules={mockModules}
        plans={mockPlans}
        onSubmit={handleSubmit}
      />
    </div>
  );
};
