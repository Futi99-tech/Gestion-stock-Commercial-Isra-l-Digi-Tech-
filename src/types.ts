import { Timestamp } from 'firebase/firestore';

export type UserRole = 'admin' | 'staff';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface Category {
  id: string;
  name: string;
  description?: string;
  isArchived?: boolean;
}

export interface Supplier {
  id: string;
  name: string;
  contact?: string;
  email?: string;
  phone?: string;
  isArchived?: boolean;
}

export interface Product {
  id: string;
  name: string;
  sku: string;
  category: string;
  price: number;
  quantity: number;
  minStockLevel: number;
  supplierId?: string;
  description?: string;
  updatedAt: Timestamp;
  isArchived?: boolean;
}

export type MovementType = 'IN' | 'OUT';

export interface Movement {
  id: string;
  productId: string;
  type: MovementType;
  quantity: number;
  reason: string;
  timestamp: Timestamp;
  userId: string;
}
