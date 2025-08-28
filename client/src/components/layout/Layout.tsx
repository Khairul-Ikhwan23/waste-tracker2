import { ReactNode } from "react";
import Sidebar from "@/components/layout/Sidebar";
import { useIsMobile } from "@/hooks/use-mobile";

interface LayoutProps {
  children: ReactNode;
  sidebarOpen?: boolean;
  onSidebarClose?: () => void;
}

export default function Layout({ 
  children, 
  sidebarOpen = false, 
  onSidebarClose = () => {} 
}: LayoutProps) {
  const isMobile = useIsMobile();

  return (
    <div className="flex min-h-screen bg-gray-50">
      {/* Sidebar */}
      <Sidebar 
        isOpen={sidebarOpen} 
        onClose={onSidebarClose}
        isMobile={isMobile}
      />

      {/* Mobile Overlay */}
                  {isMobile && sidebarOpen && (
                <div
                  className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
                  onClick={onSidebarClose}
                />
              )}

      {/* Main Content */}
      <div className="flex-1 lg:ml-[258px] overflow-y-auto">
        {children}
      </div>
    </div>
  );
}
