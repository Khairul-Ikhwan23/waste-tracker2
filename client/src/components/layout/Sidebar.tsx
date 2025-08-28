import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  X, 
  Home, 
  Truck, 
  Users, 
  Settings, 
  CreditCard,
  LogOut,
  User,
  Edit
} from "lucide-react";
import { useUser } from "@/contexts/UserContext";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  isMobile: boolean;
}

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  role?: string[];
}

const getNavItems = (currentUser: any): NavItem[] => [
  {
    label: "Dashboard",
    href: "/customer",
    icon: <Home className="w-5 h-5" />,
    role: ["customer"]
  },
  {
    label: "Dashboard",
    href: "/operator",
    icon: <Truck className="w-5 h-5" />,
    role: ["operator"]
  },
  {
    label: "Dashboard",
    href: "/biofield",
    icon: <Users className="w-5 h-5" />,
    role: ["biofield_staff"]
  },
  {
    label: "Dashboard",
    href: "/admin",
    icon: <Settings className="w-5 h-5" />,
    role: ["admin"]
  },
  {
    label: "Payments",
    href: "/payments",
    icon: <CreditCard className="w-5 h-5" />,
    role: ["customer", "admin"]
  },
  {
    label: "Payments",
    href: "/biofield-payments",
    icon: <CreditCard className="w-5 h-5" />,
    role: ["biofield_staff"]
  }
];

export default function Sidebar({ isOpen, onClose, isMobile }: SidebarProps) {
  const { currentUser, logout } = useUser();
  const [location] = useLocation();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [editingPhone, setEditingPhone] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState(currentUser?.phone || "");

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
    } catch (error) {
      console.error("Logout failed:", error);
    } finally {
      setIsLoggingOut(false);
    }
  };

  const handlePhoneUpdate = () => {
    // TODO: Implement phone update API call
    setEditingPhone(false);
  };

  const navItems = getNavItems(currentUser);
  const filteredNavItems = navItems.filter((item: NavItem) => {
    if (!item.role) return true;
    return item.role.includes(currentUser?.role || "");
  });

  const sidebarClasses = `
    fixed top-0 left-0 z-[60] h-screen transition-transform duration-300 ease-in-out
    ${isOpen ? "translate-x-0" : "-translate-x-full"}
    lg:fixed lg:translate-x-0 lg:inset-0
    w-[258px] bg-white shadow-lg
  `;

  return (
    <>
      <aside className={sidebarClasses}>
        <div className="flex flex-col h-screen bg-white">
          {/* Custom Green Header with Centered Logo - Smaller */}
          <div className="py-3.5 px-4 relative border-r-0" style={{ backgroundColor: '#357e46' }}>
            {/* Close Button for Mobile */}
            {isMobile && (
              <Button
                variant="ghost"
                size="icon"
                className="absolute top-1 right-2 text-white hover:bg-green-700 hover:text-white"
                onClick={onClose}
              >
                <X className="w-5 h-5" />
              </Button>
            )}
            
            <div className="flex items-center justify-center">
              <img
                src="/logo.png"
                alt="Kitar360 Logo"
                className="w-9 h-9 object-contain drop-shadow-lg"
              />
            </div>
          </div>

          {/* Profile Section - Clickable - Smaller */}
          <div className="p-4 border-b border-gray-100 bg-white">
            <div 
              className="flex items-center gap-3 cursor-pointer hover:bg-gray-50 p-2 rounded-xl transition-all duration-200 group"
              onClick={() => setShowProfile(!showProfile)}
            >
              <div className="w-10 h-10 bg-gradient-to-br from-gray-200 to-gray-300 rounded-full flex items-center justify-center shadow-sm">
                <User className="w-5 h-5 text-gray-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-900 truncate">
                  {currentUser?.name || "User"}
                </p>
                <p className="text-xs text-gray-500 capitalize font-medium">
                  {currentUser?.role?.replace('_', ' ') || "Role"}
                </p>
              </div>
              <Edit className="w-4 h-4 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>

            {/* Profile Details Dropdown */}
            {showProfile && (
              <div className="mt-4 p-4 bg-gray-50 rounded-xl border border-gray-100">
                <div className="space-y-3">
                  <div>
                    <label className="text-xs font-semibold text-gray-600 uppercase tracking-wide">Full Name</label>
                    <p className="text-sm text-gray-900 font-medium">{currentUser?.name || "N/A"}</p>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-600 uppercase tracking-wide">Email</label>
                    <p className="text-sm text-gray-900 font-medium">{currentUser?.email || "N/A"}</p>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-600 uppercase tracking-wide">Phone Number</label>
                    {editingPhone ? (
                      <div className="flex gap-2 mt-2">
                        <input
                          type="tel"
                          value={phoneNumber}
                          onChange={(e) => setPhoneNumber(e.target.value)}
                          className="flex-1 px-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                          placeholder="Enter phone number"
                        />
                        <Button size="sm" onClick={handlePhoneUpdate} className="bg-green-600 hover:bg-green-700">Save</Button>
                        <Button size="sm" variant="outline" onClick={() => setEditingPhone(false)}>Cancel</Button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <p className="text-sm text-gray-900 font-medium">{currentUser?.phone || "N/A"}</p>
                        <Button size="sm" variant="ghost" onClick={() => setEditingPhone(true)} className="text-green-600 hover:text-green-700 hover:bg-green-50">
                          <Edit className="w-3 h-3" />
                        </Button>
                      </div>
                    )}
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-600 uppercase tracking-wide">Role</label>
                    <p className="text-sm text-gray-900 font-medium capitalize">
                      {currentUser?.role?.replace('_', ' ') || "N/A"}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Navigation */}
          <ScrollArea className="flex-1 px-4 bg-white">
            <nav className="py-4 space-y-2">
              {filteredNavItems.map((item: NavItem) => {
                const isActive = location === item.href;
                return (
                  <Link key={item.href} href={item.href}>
                    <div
                      className={`
                        flex items-center gap-4 px-4 py-3 rounded-xl cursor-pointer transition-all duration-200 font-medium
                        ${isActive 
                          ? "bg-green-50 text-green-700 border border-green-200 shadow-sm" 
                          : "text-gray-700 hover:bg-gray-50 hover:text-gray-900"
                        }
                      `}
                    >
                      <div className={`${isActive ? 'text-green-600' : 'text-gray-500'}`}>
                        {item.icon}
                      </div>
                      <span className="text-sm">{item.label}</span>
                    </div>
                  </Link>
                );
              })}
            </nav>
          </ScrollArea>

          {/* Logout Button */}
          <div className="p-4 border-t border-gray-100 bg-white">
            <Button
              variant="ghost"
              className="w-full justify-start text-red-600 hover:text-red-700 hover:bg-red-50 rounded-xl py-3 font-medium"
              onClick={handleLogout}
              disabled={isLoggingOut}
            >
              <LogOut className="w-5 h-5 mr-3" />
              {isLoggingOut ? "Logging out..." : "Logout"}
            </Button>
          </div>
        </div>
      </aside>

      {/* Mobile overlay */}
      {isMobile && isOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-30 lg:hidden"
          onClick={onClose}
        />
      )}
    </>
  );
}
