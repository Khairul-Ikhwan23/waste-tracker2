import { useState, useEffect, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

export interface PickupRequest {
  id: number;
  customerId: number;
  operatorId?: number;
  pickupDate: string;
  isAsap: boolean;
  district: string;
  mukim: string;
  address: string;
  postalCode?: string;
  binSize: 'small' | 'medium' | 'large' | 'xl';
  estimatedWeight?: string;
  specialInstructions?: string;
  status: 'pending' | 'scheduled' | 'in_progress' | 'picked_up' | 'completed' | 'cancelled';
  assignedAt?: string;
  completedAt?: string;
  actualWeight?: string;
  notes?: string;
  coordinates?: { lat: number; lng: number }; // Store actual map coordinates
  createdAt: string;
  updatedAt: string;
}

export interface Operator {
  id: number;
  username: string;
  fullName?: string;
  district?: string;
  mukim?: string;
  isActive: boolean;
}

interface PickupFilters {
  customerId?: number;
  operatorId?: number;
  status?: string;
  district?: string;
  mukim?: string;
}

// API functions
const API_BASE = '/api';

export const pickupApi = {
  // Get all pickup requests with optional filters
  getPickups: async (filters?: PickupFilters): Promise<PickupRequest[]> => {
    const params = new URLSearchParams();
    if (filters?.customerId) params.append('customerId', filters.customerId.toString());
    if (filters?.operatorId) params.append('operatorId', filters.operatorId.toString());
    if (filters?.status) params.append('status', filters.status);
    if (filters?.district) params.append('district', filters.district);
    if (filters?.mukim) params.append('mukim', filters.mukim);
    
    const response = await fetch(`${API_BASE}/pickup-requests?${params.toString()}`, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
      },
    });
    
    if (!response.ok) {
      throw new Error('Failed to fetch pickup requests');
    }
    
    return response.json();
  },

  // Create new pickup request
  createPickup: async (data: Omit<PickupRequest, 'id' | 'customerId' | 'status' | 'createdAt' | 'updatedAt'>): Promise<PickupRequest> => {
    const response = await fetch(`${API_BASE}/pickup-requests`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
      },
      body: JSON.stringify(data),
    });
    
    if (!response.ok) {
      throw new Error('Failed to create pickup request');
    }
    
    return response.json();
  },

  // Assign pickup to operator
  assignPickup: async (pickupId: number, operatorId: number): Promise<PickupRequest> => {
    const response = await fetch(`${API_BASE}/pickup-requests/${pickupId}/assign`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
      },
      body: JSON.stringify({ operatorId }),
    });
    
    if (!response.ok) {
      throw new Error('Failed to assign pickup to operator');
    }
    
    return response.json();
  },

  // Update pickup status (for operators to mark in_progress or complete)
  updatePickupStatus: async (pickupId: number, updates: { status: string; notes?: string; actualWeight?: number }): Promise<PickupRequest> => {
    if (updates.status === 'completed' && updates.actualWeight) {
      // Use the specialized complete endpoint for operators
      const response = await fetch(`${API_BASE}/pickup-requests/${pickupId}/complete`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
        },
        body: JSON.stringify({ 
          actualWeight: updates.actualWeight,
          notes: updates.notes 
        }),
      });
      
      if (!response.ok) {
        throw new Error('Failed to complete pickup');
      }
      
      return response.json();
    } else {
      // Use the general status update endpoint for other status changes (like in_progress)
      const response = await fetch(`${API_BASE}/pickups/${pickupId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
        },
        body: JSON.stringify(updates),
      });
      
      if (!response.ok) {
        throw new Error('Failed to update pickup status');
      }
      
      return response.json();
    }
  },

  // Schedule pickup (for BioField staff)
  schedulePickup: async (pickupId: number, data: { pickupDate: string; scheduledTime?: string }): Promise<PickupRequest> => {
    // Use the pickup-requests endpoint since that's where the data is stored
    const response = await fetch(`${API_BASE}/pickup-requests/${pickupId}/schedule`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
      },
      body: JSON.stringify(data),
    });
    
    if (!response.ok) {
      throw new Error('Failed to schedule pickup');
    }
    
    return response.json();
  },

  // Get all operators
  getOperators: async (): Promise<Operator[]> => {
    const response = await fetch(`${API_BASE}/operators`, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
      },
    });
    
    if (!response.ok) {
      throw new Error('Failed to fetch operators');
    }
    
    return response.json();
  },
};

// Custom hooks
export const usePickups = (filters?: PickupFilters) => {
  return useQuery({
    queryKey: ['pickups', filters],
    queryFn: () => pickupApi.getPickups(filters),
    staleTime: 30000, // 30 seconds
  });
};

export const useOperators = () => {
  return useQuery({
    queryKey: ['operators'],
    queryFn: () => pickupApi.getOperators(),
    staleTime: 60000, // 1 minute
  });
};

export const useCreatePickup = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: pickupApi.createPickup,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pickups'] });
    },
  });
};

export const useAssignPickup = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ pickupId, operatorId }: { pickupId: number; operatorId: number }) =>
      pickupApi.assignPickup(pickupId, operatorId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pickups'] });
    },
  });
};

export const useUpdatePickupStatus = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ pickupId, updates }: { pickupId: number; updates: { status: string; notes?: string; actualWeight?: number } }) =>
      pickupApi.updatePickupStatus(pickupId, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pickups'] });
    },
  });
};

export const useSchedulePickup = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ pickupId, data }: { pickupId: number; data: { pickupDate: string; scheduledTime?: string } }) =>
      pickupApi.schedulePickup(pickupId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pickups'] });
    },
  });
};
