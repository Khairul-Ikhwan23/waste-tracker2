import { Button } from "@/components/ui/button";
import { Menu } from "lucide-react";
import { useUser } from "@/contexts/UserContext";
import NotificationBell from "@/components/ui/NotificationBell";

interface HeaderProps {
  title: string;
  subtitle?: string;
  onMenuClick: () => void;
}

export default function Header({ title, subtitle, onMenuClick }: HeaderProps) {
  const { currentUser } = useUser();
  
  // Create dynamic welcome message for operator dashboard
  const displayTitle = title === "Operator Dashboard" 
    ? `Welcome ${currentUser?.name?.split(' ')[0] || 'User'}`
    : title;
    
  return (
    <header className="bg-white border-b border-gray-200 px-4 sm:px-6 lg:px-8 py-1">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={onMenuClick}
          >
            <Menu className="w-5 h-5" />
          </Button>
          
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{displayTitle}</h1>
            {subtitle && (
              <p className="text-sm text-gray-600 mt-1">{subtitle}</p>
            )}
          </div>
        </div>

        {/* Notification Bell - Only show for operators */}
        {currentUser?.role === 'operator' && <NotificationBell />}
      </div>
    </header>
  );
}
