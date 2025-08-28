import { useQuery } from '@tanstack/react-query';

const API_BASE = 'http://localhost:5000/api';

// Subscription API functions
const subscriptionApi = {
  // Get subscriptions
  getSubscriptions: async (customerId?: number): Promise<any[]> => {
    const url = customerId ? `${API_BASE}/subscriptions?customerId=${customerId}` : `${API_BASE}/subscriptions`;
    const response = await fetch(url, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
      },
    });
    
    if (!response.ok) {
      throw new Error('Failed to fetch subscriptions');
    }
    
    return response.json();
  },
};

// Custom hooks
export const useSubscriptions = (customerId?: number) => {
  return useQuery({
    queryKey: ['subscriptions', customerId],
    queryFn: () => subscriptionApi.getSubscriptions(customerId),
    staleTime: 30000, // 30 seconds
  });
};
