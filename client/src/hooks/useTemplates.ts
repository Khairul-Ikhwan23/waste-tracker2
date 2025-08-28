import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

const API_BASE = 'http://localhost:5000/api';

export interface CustomerTemplate {
  id: number;
  customerId: number;
  name: string;
  district: string;
  mukim: string;
  address: string;
  postalCode?: string;
  binSize: 'small' | 'medium' | 'large' | 'xl';
  specialInstructions?: string;
  mapLocation?: {
    lat: number;
    lng: number;
    address: string;
    district: string;
    mukim: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface CreateTemplateData {
  name: string;
  district: string;
  mukim: string;
  address: string;
  postalCode?: string;
  binSize: 'small' | 'medium' | 'large' | 'xl';
  specialInstructions?: string;
  mapLocation?: {
    lat: number;
    lng: number;
    address: string;
    district: string;
    mukim: string;
  };
}

export interface UpdateTemplateData extends Partial<CreateTemplateData> {
  id: number;
}

// Fetch customer templates
export const useCustomerTemplates = () => {
  return useQuery({
    queryKey: ['customer-templates'],
    queryFn: async (): Promise<CustomerTemplate[]> => {
      const token = localStorage.getItem('authToken');
      if (!token) throw new Error('No auth token');

      const response = await fetch(`${API_BASE}/customer-templates`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch templates');
      }

      return response.json();
    },
  });
};

// Create new template
export const useCreateTemplate = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateTemplateData): Promise<CustomerTemplate> => {
      const token = localStorage.getItem('authToken');
      if (!token) throw new Error('No auth token');

      const response = await fetch(`${API_BASE}/customer-templates`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        throw new Error('Failed to create template');
      }

      return response.json();
    },
    onMutate: async (newTemplate: CreateTemplateData) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: ['customer-templates'] });

      // Snapshot the previous value
      const previousTemplates = queryClient.getQueryData(['customer-templates']) as CustomerTemplate[];

      // Create a temporary template with a temporary ID
      const tempTemplate: CustomerTemplate = {
        id: Date.now(), // Temporary ID
        customerId: 0, // Will be set by backend
        ...newTemplate,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      // Optimistically update to the new value
      queryClient.setQueryData(['customer-templates'], (old: CustomerTemplate[] | undefined) => {
        if (!old) return [tempTemplate];
        return [...old, tempTemplate];
      });

      // Return a context object with the snapshotted value
      return { previousTemplates };
    },
    onError: (err, newTemplate, context) => {
      // If the mutation fails, use the context returned from onMutate to roll back
      if (context?.previousTemplates) {
        queryClient.setQueryData(['customer-templates'], context.previousTemplates);
      }
    },
    onSettled: () => {
      // Always refetch after error or success to ensure cache is in sync
      queryClient.invalidateQueries({ queryKey: ['customer-templates'] });
    },
  });
};

// Update existing template
export const useUpdateTemplate = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: UpdateTemplateData): Promise<CustomerTemplate> => {
      const token = localStorage.getItem('authToken');
      if (!token) throw new Error('No auth token');

      const { id, ...updateData } = data;
      const response = await fetch(`${API_BASE}/customer-templates/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(updateData),
      });

      if (!response.ok) {
        throw new Error('Failed to update template');
      }

      return response.json();
    },
    onSuccess: () => {
      // Invalidate and refetch templates
      queryClient.invalidateQueries({ queryKey: ['customer-templates'] });
    },
  });
};

// Delete template
export const useDeleteTemplate = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (templateId: number): Promise<void> => {
      const token = localStorage.getItem('authToken');
      if (!token) throw new Error('No auth token');

      const response = await fetch(`${API_BASE}/customer-templates/${templateId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to delete template');
      }
    },
    onMutate: async (templateId: number) => {
      // Cancel any outgoing refetches (so they don't overwrite our optimistic update)
      await queryClient.cancelQueries({ queryKey: ['customer-templates'] });

      // Snapshot the previous value
      const previousTemplates = queryClient.getQueryData(['customer-templates']) as CustomerTemplate[];

      // Optimistically update to the new value
      queryClient.setQueryData(['customer-templates'], (old: CustomerTemplate[] | undefined) => {
        if (!old) return old;
        return old.filter(template => template.id !== templateId);
      });

      // Return a context object with the snapshotted value
      return { previousTemplates };
    },
    onError: (err, templateId, context) => {
      // If the mutation fails, use the context returned from onMutate to roll back
      if (context?.previousTemplates) {
        queryClient.setQueryData(['customer-templates'], context.previousTemplates);
      }
    },
    onSettled: () => {
      // Always refetch after error or success to ensure cache is in sync
      queryClient.invalidateQueries({ queryKey: ['customer-templates'] });
    },
  });
};
