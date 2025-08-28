import { useEffect } from 'react';
import { useUser } from '@/contexts/UserContext';

interface RoleBasedRedirectProps {
  children: React.ReactNode;
}

export default function RoleBasedRedirect({ children }: RoleBasedRedirectProps) {
  const { currentUser, isAuthenticated, isLoading } = useUser();

  useEffect(() => {
    console.log('🔍 RoleBasedRedirect useEffect triggered with:', {
      isLoading,
      isAuthenticated,
      currentUser: currentUser ? { id: currentUser.id, role: currentUser.role } : null
    });
    
    if (!isLoading && isAuthenticated && currentUser) {
      const role = currentUser.role;
      const currentPath = window.location.hash.slice(1);
      
      console.log('🔍 RoleBasedRedirect Debug:');
      console.log('  - User role:', role);
      console.log('  - Current path:', currentPath);
      console.log('  - User object:', currentUser);
      
      // Define role-based routes
      const roleRoutes: Record<string, string> = {
        'customer': '/customer',
        'operator': '/operator',
        'biofield_staff': '/biofield',
        'admin': '/admin'
      };

      const targetRoute = roleRoutes[role];
      console.log('  - Target route:', targetRoute);
      
      // Check if user is on a valid route for their role
      const validRoutes = [targetRoute];
      
      // Add payment routes based on role
      if (role === 'customer') {
        validRoutes.push('/payments');
      } else if (role === 'biofield_staff') {
        validRoutes.push('/biofield-payments');
      } else if (role === 'admin') {
        validRoutes.push('/payments', '/biofield-payments');
      }
      
      console.log('  - Valid routes for role:', validRoutes);
      
      // Check if current path is valid for the user's role
      if (!validRoutes.includes(currentPath)) {
        console.log('🚀 Redirecting to:', targetRoute);
        console.log('  - Old hash:', window.location.hash);
        console.log('  - Current path:', currentPath, 'is not in valid routes:', validRoutes);
        window.location.hash = targetRoute;
        console.log('  - New hash:', window.location.hash);
        return; // Ensure immediate exit
      } else {
        console.log('✅ User on valid route for their role');
      }
    } else {
      console.log('🔍 RoleBasedRedirect Debug:');
      console.log('  - isLoading:', isLoading);
      console.log('  - isAuthenticated:', isAuthenticated);
      console.log('  - currentUser:', currentUser);
    }
  }, [currentUser, isAuthenticated, isLoading]);

  // Show loading while determining redirect
  if (isLoading) {
    console.log('⏳ RoleBasedRedirect: Loading...');
    return <div className="flex items-center justify-center p-8">
      <div className="text-gray-600">Loading...</div>
    </div>;
  }

  // If not authenticated, don't render children
  if (!isAuthenticated) {
    console.log('❌ RoleBasedRedirect: Not authenticated');
    return null;
  }

  // If we have a user but are on root path, show loading while redirecting
  if (currentUser) {
    const currentPath = window.location.hash.slice(1);
    if (currentPath === '/' || currentPath === '') {
      console.log('🔄 RoleBasedRedirect: On root path, redirecting...');
      return <div className="flex items-center justify-center p-8">
        <div className="text-gray-600">Redirecting to your dashboard...</div>
      </div>;
    }
  }

  console.log('✅ RoleBasedRedirect: Rendering children');
  return <>{children}</>;
}
