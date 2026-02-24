import { Instance } from '../../types/platform';
import { InstanceCard } from './InstanceCard';

interface InstanceGridProps {
  instances: Instance[];
}

export const InstanceGrid = ({ instances }: InstanceGridProps) => {
  if (instances.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">No hay instancias disponibles</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {instances.map((instance) => (
        <InstanceCard key={instance.id} instance={instance} />
      ))}
    </div>
  );
};
