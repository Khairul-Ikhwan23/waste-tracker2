import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

const API_BASE = 'http://localhost:5000/api';

// Payment API functions
const paymentApi = {
  // Get payments
  getPayments: async (customerId?: number): Promise<any[]> => {
    const url = customerId ? `${API_BASE}/payments?customerId=${customerId}` : `${API_BASE}/payments`;
    const response = await fetch(url, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
      },
    });
    
    if (!response.ok) {
      throw new Error('Failed to fetch payments');
    }
    
    return response.json();
  },

  // Get payment submissions
  getPaymentSubmissions: async (customerId?: number): Promise<any[]> => {
    const url = customerId ? `${API_BASE}/payment-submissions?customerId=${customerId}` : `${API_BASE}/payment-submissions`;
    const response = await fetch(url, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
      },
    });
    
    if (!response.ok) {
      throw new Error('Failed to fetch payment submissions');
    }
    
    return response.json();
  },

  // Create payment submission
  createPaymentSubmission: async (submission: {
    paymentId: number;
    amount: number;
    billingMonth: string;
    bankTransferScreenshot: string;
    reference?: string;
  }): Promise<any> => {
    const response = await fetch(`${API_BASE}/payment-submissions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
      },
      body: JSON.stringify(submission),
    });
    
    if (!response.ok) {
      throw new Error('Failed to create payment submission');
    }
    
    return response.json();
  },

  // Approve payment submission
  approvePaymentSubmission: async (submissionId: number): Promise<any> => {
    const response = await fetch(`${API_BASE}/payment-submissions/${submissionId}/approve`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
      },
    });
    
    if (!response.ok) {
      throw new Error('Failed to approve payment submission');
    }
    
    return response.json();
  },

  // Reject payment submission
  rejectPaymentSubmission: async (submissionId: number, reason: string): Promise<any> => {
    const response = await fetch(`${API_BASE}/payment-submissions/${submissionId}/reject`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
      },
      body: JSON.stringify({ reason }),
    });
    
    if (!response.ok) {
      throw new Error('Failed to reject payment submission');
    }
    
    return response.json();
  },

  // Get monthly bills
  getMonthlyBills: async (customerId?: number): Promise<any[]> => {
    const url = customerId ? `${API_BASE}/monthly-bills?customerId=${customerId}` : `${API_BASE}/monthly-bills`;
    const response = await fetch(url, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
      },
    });
    
    if (!response.ok) {
      throw new Error('Failed to fetch monthly bills');
    }
    
    return response.json();
  },

  // Generate monthly bills
  generateMonthlyBills: async (): Promise<any> => {
    const response = await fetch(`${API_BASE}/monthly-bills/generate`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
      },
    });
    
    if (!response.ok) {
      throw new Error('Failed to generate monthly bills');
    }
    
    return response.json();
  },
};

// Custom hooks
export const usePayments = (customerId?: number) => {
  return useQuery({
    queryKey: ['payments', customerId],
    queryFn: () => paymentApi.getPayments(customerId),
    staleTime: 30000, // 30 seconds
  });
};

export const usePaymentSubmissions = (customerId?: number) => {
  return useQuery({
    queryKey: ['payment-submissions', customerId],
    queryFn: () => paymentApi.getPaymentSubmissions(customerId),
    staleTime: 30000, // 30 seconds
  });
};

export const useMonthlyBills = (customerId?: number) => {
  return useQuery({
    queryKey: ['monthly-bills', customerId],
    queryFn: () => paymentApi.getMonthlyBills(customerId),
    staleTime: 30000, // 30 seconds
  });
};

export const useCreatePaymentSubmission = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: paymentApi.createPaymentSubmission,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payment-submissions'] });
      queryClient.invalidateQueries({ queryKey: ['payments'] });
    },
  });
};

export const useApprovePaymentSubmission = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: paymentApi.approvePaymentSubmission,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payment-submissions'] });
      queryClient.invalidateQueries({ queryKey: ['payments'] });
    },
  });
};

export const useRejectPaymentSubmission = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ submissionId, reason }: { submissionId: number; reason: string }) =>
      paymentApi.rejectPaymentSubmission(submissionId, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payment-submissions'] });
      queryClient.invalidateQueries({ queryKey: ['payments'] });
    },
  });
};

export const useGenerateMonthlyBills = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: paymentApi.generateMonthlyBills,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['monthly-bills'] });
      queryClient.invalidateQueries({ queryKey: ['payments'] });
    },
  });
};
