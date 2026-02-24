export type ModuleId = 
  | 'ecommerce' 
  | 'marketing' 
  | 'erp' 
  | 'crm' 
  | 'logistics' 
  | 'pos' 
  | 'rrss' 
  | 'projects';

export type ModuleCategory = 
  | 'commerce' 
  | 'marketing' 
  | 'operations' 
  | 'analytics';

export type ModuleStatus = 
  | 'stable' 
  | 'beta' 
  | 'coming-soon';

export type PricingType = 
  | 'instance' 
  | 'transaction' 
  | 'volume';

export type PlanId = 
  | 'starter' 
  | 'pro' 
  | 'enterprise';

export type InstanceStatus = 
  | 'active' 
  | 'inactive' 
  | 'suspended' 
  | 'pending';

export interface Client {
  id: string;
  name: string;
  email?: string;
  country: string;
  createdAt: string;
}

export interface InstanceMetrics {
  revenue: number;
  orders: number;
  products: number;
  users: number;
  lastActivity?: string;
}

export interface Instance {
  id: string;
  name: string;
  domain: string;
  status: InstanceStatus;
  plan: PlanId;
  modules: ModuleId[];
  client: Client;
  createdAt: string;
  metrics: InstanceMetrics;
}

export interface Module {
  id: ModuleId;
  name: string;
  description: string;
  icon: string;
  category: ModuleCategory;
  pricing: {
    monthly: number;
    per: PricingType;
  };
  status: ModuleStatus;
}

export interface Plan {
  id: PlanId;
  name: string;
  price: number;
  maxModules: number;
  maxProducts: number;
  support: string;
}
