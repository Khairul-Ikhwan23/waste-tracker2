// BioField Industries - Core Types

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  district?: string;
  mukim?: string;
  address?: string;
  phone?: string;
}

export type UserRole = 'customer' | 'operator' | 'biofield_staff' | 'admin';

export interface PickupRequest {
  id: string;
  customerId: string;
  customerName: string;
  district: string;
  mukim: string;
  address: string;
  postalCode?: string;
  estimatedAmount: BinSize;
  pickupDate: string;
  scheduledTime?: string;
  status: PickupStatus;
  operatorAssigned?: string;
  specialInstructions?: string;
  createdAt: string;
  updatedAt: string;
  coordinates?: {
    lat: number;
    lng: number;
  };
}

export type BinSize = 'small' | 'medium' | 'large' | 'xl';
export type PickupStatus = 'pending' | 'scheduled' | 'assigned' | 'in_progress' | 'picked_up' | 'completed' | 'cancelled';

export interface Operator {
  id: string;
  name: string;
  district: string;
  mukims: string[];
  currentPickups: number;
  maxPickups: number;
  status: OperatorStatus;
  phone?: string;
}

export type OperatorStatus = 'available' | 'busy' | 'offline';

export interface LocationData {
  district: string;
  mukims: string[];
}

// Brunei Location Data
export const BRUNEI_DISTRICTS = ["Brunei-Muara", "Belait", "Tutong", "Temburong"] as const;
export type BruneiDistrict = typeof BRUNEI_DISTRICTS[number];

export const MUKIMS_BY_DISTRICT: Record<BruneiDistrict, string[]> = {
  "Brunei-Muara": [
    "Berakas A", "Berakas B", "Burong Pingai Ayer", "Gadong A", "Gadong B",
    "Kianggeh", "Kilanas", "Kota Batu", "Lumapas", "Mentiri", "Pangkalan Batu",
    "Peramu", "Saba", "Sengkurong", "Serasa", "Sungai Kebun", "Sungai Kedayan", "Tamoi"
  ],
  "Belait": [
    "Bukit Sawat", "Kuala Balai", "Kuala Belait", "Labi", "Liang", "Melilas", "Seria", "Sukang"
  ],
  "Tutong": [
    "Keriam", "Kiudang", "Lamunin", "Pekan Tutong", "Rambai", "Tanjong Maya", "Telisai", "Ukong"
  ],
  "Temburong": [
    "Amo", "Bangar", "Batu Apoi", "Bokok", "Labu"
  ]
};

export const BIN_SIZE_LABELS: Record<BinSize, string> = {
  small: "Small Bin (5-10 kg)",
  medium: "Medium Bin (10-20 kg)",
  large: "Large Bin (20+ kg)",
  xl: "Extra Large Bin (50+ kg)"
};

export const PICKUP_STATUS_LABELS: Record<PickupStatus, string> = {
  pending: "Pending",
  scheduled: "Scheduled",
  assigned: "Assigned to Operator",
  in_progress: "In Progress",
  picked_up: "Picked Up",
  completed: "Completed",
  cancelled: "Cancelled"
};
