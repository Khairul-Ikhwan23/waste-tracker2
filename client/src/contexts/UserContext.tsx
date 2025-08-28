import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User, UserRole } from '@/types/biofield';
import { getApiUrl, getAuthToken } from '@/config/api';

interface UserContextType {
  currentUser: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  token: string | null;
  login: (username: string, password: string) => Promise<boolean>;
  register: (userData: any) => Promise<boolean>;
  logout: () => void;
  updateProfile: (updates: Partial<User>) => void;
  refreshUser: () => Promise<void>;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export function UserProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [token, setToken] = useState<string | null>(getAuthToken());

  // Check authentication status on mount
  useEffect(() => {
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    try {
      const token = getAuthToken();
      if (!token) {
        console.log('🔍 checkAuthStatus: No token found');
        setIsLoading(false);
        return;
      }

      console.log('🔍 checkAuthStatus: Checking auth with token');
      const response = await fetch(getApiUrl('/auth/me'), {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const userData = await response.json();
        console.log('🔍 checkAuthStatus: User data received:', userData);
        const user = mapUserDataToUser(userData);
        console.log('🔍 checkAuthStatus: Mapped user:', user);
        setCurrentUser(user);
        setIsAuthenticated(true);
      } else {
        console.log('❌ checkAuthStatus: Auth failed, removing token');
        localStorage.removeItem('authToken');
      }
    } catch (error) {
      console.error('Auth check failed:', error);
      localStorage.removeItem('authToken');
    } finally {
      setIsLoading(false);
    }
  };

  const mapUserDataToUser = (userData: any): User => {
    console.log('🔍 mapUserDataToUser: Input userData:', userData);
    // Map backend user data to BioField User type
    const mappedRole = mapDatabaseRoleToUserRole(userData.role);
    
    const mappedUser = {
      id: userData.id.toString(),
      name: userData.fullName || userData.username || 'User',
      email: userData.email || '',
      role: mappedRole,
      district: userData.district || undefined,
      mukim: userData.mukim || undefined,
      address: userData.address || undefined,
      phone: userData.phone || undefined
    };
    
    console.log('🔍 mapUserDataToUser: Final mapped user:', mappedUser);
    return mappedUser;
  };

  const mapDatabaseRoleToUserRole = (databaseRole: string): UserRole => {
    console.log('🔍 mapDatabaseRoleToUserRole: Input role:', databaseRole);
    const roleMapping: Record<string, UserRole> = {
      'customer': 'customer',
      'operator': 'operator',
      'biofield_staff': 'biofield_staff',
      'admin': 'admin',
      // Legacy role mappings
      'household': 'customer',
      'business': 'customer',
      'trucker': 'operator',
      'recycle_company': 'biofield_staff'
    };
    
    const mappedRole = roleMapping[databaseRole] || 'customer';
    console.log('🔍 mapDatabaseRoleToUserRole: Mapped to:', mappedRole);
    return mappedRole;
  };

  const login = async (email: string, password: string): Promise<boolean> => {
    try {
      const response = await fetch(getApiUrl('/auth/login'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, password })
      });

      if (response.ok) {
        const data = await response.json();
        console.log('🔍 login: Login response data:', data);
        localStorage.setItem('authToken', data.token);
        setToken(data.token);
        
        const user = mapUserDataToUser(data.user);
        console.log('🔍 login: Mapped user after login:', user);
        setCurrentUser(user);
        setIsAuthenticated(true);
        
        // Force redirect to root path so RoleBasedRedirect can handle routing
        console.log('🔍 login: Redirecting to root path for role-based routing');
        window.location.hash = '/';
        
        return true;
      } else {
        const errorData = await response.json();
        console.error('Login failed:', errorData.message);
        return false;
      }
    } catch (error) {
      console.error('Login error:', error);
      return false;
    }
  };

  const register = async (userData: any): Promise<boolean> => {
    try {
      const response = await fetch(getApiUrl('/auth/register'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(userData)
      });

      if (response.ok) {
        return true;
      } else {
        const errorData = await response.json();
        console.error('Registration failed:', errorData.message);
        return false;
      }
    } catch (error) {
      console.error('Registration error:', error);
      return false;
    }
  };

  const logout = () => {
    localStorage.removeItem('authToken');
    setToken(null);
    setCurrentUser(null);
    setIsAuthenticated(false);
  };

  const updateProfile = (updates: Partial<User>) => {
    if (currentUser) {
      setCurrentUser({
        ...currentUser,
        ...updates
      });
    }
  };

  const refreshUser = async () => {
    await checkAuthStatus();
  };

  return (
    <UserContext.Provider value={{ 
      currentUser, 
      isAuthenticated, 
      isLoading,
      token,
      login, 
      register,
      logout, 
      updateProfile,
      refreshUser
    }}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
}