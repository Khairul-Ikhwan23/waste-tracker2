import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Clock, CheckCircle, Truck, MapPin, Phone, AlertCircle, Navigation, RefreshCw, History, Calendar } from "lucide-react";
import { PICKUP_STATUS_LABELS, BIN_SIZE_LABELS } from "@/types/biofield";
import { usePickups, useUpdatePickupStatus, type PickupRequest } from "@/hooks/usePickups";
import { useUser } from "@/contexts/UserContext";
import OperatorMap from "./OperatorMap";

// Helper function to get customer name from ID (temporary until we have user lookup)
const getCustomerName = (customerId: number): string => {
  return `Customer ${customerId}`;
};

// Helper function to get coordinates from pickup (use stored coordinates or fallback to district)
const getPickupCoordinates = (pickup: PickupRequest) => {
  // Use stored coordinates if available (from customer's map pin)
  if (pickup.coordinates && pickup.coordinates.lat && pickup.coordinates.lng) {
    return pickup.coordinates;
  }
  
  // Fallback: Simple coordinate mapping for Brunei areas based on district
  // This is a simplified approach - in production you'd use a proper geocoding service
  const coordinateMap: Record<string, { lat: number; lng: number }> = {
    'belait': { lat: 4.5833, lng: 114.1833 }, // Kuala Belait area
    'tutong': { lat: 4.8000, lng: 114.6500 }, // Tutong area
    'brunei-muara': { lat: 4.8903, lng: 114.9422 }, // Bandar Seri Begawan area
    'temburong': { lat: 4.6167, lng: 115.1333 } // Temburong area
  };
  
  const district = pickup.district.toLowerCase();
  const coordinates = coordinateMap[district] || { lat: 4.5353, lng: 114.7277 }; // Default to Brunei center
  
  return coordinates;
};

interface OperatorInterfaceProps {
  operatorId: string;
  operatorName: string;
}

export default function OperatorInterface({ operatorId, operatorName }: OperatorInterfaceProps) {
  const { currentUser } = useUser();
  const [currentPickupId, setCurrentPickupId] = useState<number | null>(null);
  const [pickupNotes, setPickupNotes] = useState<Record<number, string>>({});
  const [operatorLocation, setOperatorLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [routeData, setRouteData] = useState<{
    coordinates: [number, number][];
    distance: number;
    duration: number;
    instructions: string[];
  } | null>(null);

  // Get operator's pickup requests from API
  const { data: allPickups = [], isLoading: pickupsLoading, error: pickupsError } = usePickups();
  const updatePickupStatusMutation = useUpdatePickupStatus();
  const isUpdating = updatePickupStatusMutation.isPending;

  // Filter pickups assigned to this operator and add coordinates
  const operatorPickups = allPickups
    .filter(pickup => {
      const pickupOperatorId = Number(pickup.operatorId);
      const currentUserId = Number(currentUser?.id);
      return pickupOperatorId === currentUserId;
    })
    .map(pickup => ({
      ...pickup,
      coordinates: getPickupCoordinates(pickup)
    }));

  const handleStartPickup = async (pickupId: number) => {
    try {
      await updatePickupStatusMutation.mutateAsync({
        pickupId,
        updates: { status: 'in_progress' }
      });
      setCurrentPickupId(pickupId);
    } catch (error) {
      console.error('Failed to start pickup:', error);
    }
  };

  const handleMarkPickedUp = async (pickupId: number) => {
    try {
      const notes = pickupNotes[pickupId] || '';
      
      await updatePickupStatusMutation.mutateAsync({
        pickupId,
        updates: { 
          status: 'picked_up',
          notes: notes
        }
      });
      setCurrentPickupId(null);
    } catch (error) {
      console.error('Failed to mark pickup as picked up:', error);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-800 border-green-200';
      case 'picked_up': return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'in_progress': return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'assigned': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'scheduled': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'pending': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'cancelled': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return <CheckCircle className="w-4 h-4" />;
      case 'picked_up': return <Truck className="w-4 h-4" />;
      case 'in_progress': return <Truck className="w-4 h-4" />;
      case 'assigned': return <Truck className="w-4 h-4" />;
      case 'scheduled': return <Clock className="w-4 h-4" />;
      case 'pending': return <Clock className="w-4 h-4" />;
      case 'cancelled': return <Clock className="w-4 h-4" />;
      default: return <Clock className="w-4 h-4" />;
    }
  };

  const getAmountLabel = (binSize: string) => {
    return BIN_SIZE_LABELS[binSize as keyof typeof BIN_SIZE_LABELS] || binSize;
  };

  // Get operator's current location
  const getCurrentLocation = () => {
    console.log('Getting current location...');
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          const newLocation = { lat: latitude, lng: longitude };
          console.log('Operator location obtained:', newLocation);
          setOperatorLocation(newLocation);
        },
        (error) => {
          console.error('Error getting location:', error);
          // Show user-friendly error message
          switch (error.code) {
            case error.PERMISSION_DENIED:
              console.error('Location permission denied. Please enable location access.');
              break;
            case error.POSITION_UNAVAILABLE:
              console.error('Location information unavailable.');
              break;
            case error.TIMEOUT:
              console.error('Location request timed out.');
              break;
            default:
              console.error('Unknown location error occurred.');
          }
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000
        }
      );
    } else {
      console.log('Geolocation not supported by this browser');
    }
  };

  // Get operator location on mount
  useEffect(() => {
    console.log('Component mounted, getting location...');
    getCurrentLocation();
  }, []);

  // Categorize pickups properly
  const sortedPickups = [...operatorPickups].sort((a, b) => {
    // Sort by pickup date, then by status priority
    return new Date(a.pickupDate).getTime() - new Date(b.pickupDate).getTime();
  });

  // Get the next pickup to focus on (only scheduled or in_progress - NOT picked_up)
  const nextPickup = sortedPickups.find(p => p.status === 'scheduled' || p.status === 'in_progress');
  
  // Separate pickups by category
  const upcomingPickups = sortedPickups.filter(p => 
    p.status === 'scheduled' || p.status === 'in_progress'
  );
  
  const pickupHistory = sortedPickups.filter(p => 
    p.status === 'picked_up' || p.status === 'completed' || p.status === 'cancelled'
  );

  // Handle route calculation from map
  const handleRouteCalculated = (route: {
    coordinates: [number, number][];
    distance: number;
    duration: number;
    instructions: string[];
  }) => {
    setRouteData(route);
    console.log('Route received from map:', route);
  };

  // Show loading state
  if (pickupsLoading) {
    return (
      <div className="space-y-4 lg:space-y-6">
        <Card>
          <CardContent className="p-8 text-center">
            <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-4 text-blue-600" />
            <p className="text-gray-600">Loading your pickup assignments...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Show error state
  if (pickupsError) {
    return (
      <div className="space-y-4 lg:space-y-6">
        <Card>
          <CardContent className="p-8 text-center">
            <AlertCircle className="w-8 h-8 mx-auto mb-4 text-red-600" />
            <p className="text-red-600 mb-4">Failed to load pickup assignments</p>
            <Button onClick={() => window.location.reload()}>Try Again</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4 lg:space-y-6">
      {/* Mobile: Map-First Layout */}
      <div className="lg:hidden">
        {/* Full-Screen Map Section */}
        {nextPickup && (
          <div className="bg-white rounded-lg border border-blue-200 overflow-hidden">
            <div className="p-3 bg-blue-50 border-b border-blue-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Truck className="w-5 h-5 text-blue-600" />
                <span className="font-semibold text-blue-800">Navigation</span>
              </div>
              <Button
                onClick={getCurrentLocation}
                size="sm"
                variant="outline"
                className="text-xs px-3 py-1"
              >
                <RefreshCw className="w-3 h-3 mr-1" />
                Refresh
              </Button>
            </div>
            <div className="h-[500px] relative z-0">
              <OperatorMap
                operatorLocation={operatorLocation}
                customerLocation={nextPickup.coordinates || null}
                onRouteCalculated={handleRouteCalculated}
              />
            </div>
          </div>
        )}

        {/* Mobile: Quick Pickup Info */}
        {nextPickup && (
          <Card className="border border-blue-200">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <span className="text-blue-600 font-bold text-2xl">#{nextPickup.id}</span>
                  <Badge className={`${getStatusColor(nextPickup.status)} text-sm px-3 py-1`}>
                    {getStatusIcon(nextPickup.status)}
                    {PICKUP_STATUS_LABELS[nextPickup.status]}
                  </Badge>
                </div>
                <span className="text-sm font-semibold text-blue-600 bg-blue-100 px-3 py-1 rounded-full">
                  {new Date(nextPickup.pickupDate).toLocaleDateString()}
                </span>
              </div>
              
              <div className="space-y-3">
                <div className="flex items-center gap-3 p-2 bg-gray-50 rounded-lg">
                  <span className="font-semibold text-gray-900">{getCustomerName(nextPickup.customerId)}</span>
                  <Phone className="w-4 h-4 text-blue-600" />
                </div>
                
                <div className="flex items-start gap-3 p-2 bg-gray-50 rounded-lg">
                  <MapPin className="w-4 h-4 text-blue-600 mt-1 flex-shrink-0" />
                  <span className="text-sm text-gray-700">{nextPickup.address}</span>
                </div>
                
                <div className="text-sm text-gray-600 p-2 bg-gray-50 rounded-lg">
                  {nextPickup.district} • {nextPickup.mukim} • {getAmountLabel(nextPickup.binSize)}
                </div>
                
                {nextPickup.specialInstructions && (
                  <div className="flex items-start gap-3 bg-yellow-50 p-3 rounded-lg border border-yellow-200">
                    <AlertCircle className="w-4 h-4 text-yellow-600 mt-0.5 flex-shrink-0" />
                    <span className="text-yellow-800 text-sm">{nextPickup.specialInstructions}</span>
                  </div>
                )}
              </div>

              {/* Mobile Action Buttons */}
              <div className="flex gap-3 mt-4 pt-4 border-t border-gray-200">
                {nextPickup.status === 'scheduled' && (
                  <Button
                    onClick={() => handleStartPickup(nextPickup.id)}
                    disabled={isUpdating}
                    className="flex-1 bg-green-600 hover:bg-green-700 h-12"
                  >
                    <Truck className="w-4 h-4 mr-2" />
                    Start Pickup
                  </Button>
                )}
                
                {nextPickup.status === 'in_progress' && (
                  <Button
                    onClick={() => handleMarkPickedUp(nextPickup.id)}
                    disabled={isUpdating}
                    className="flex-1 bg-blue-600 hover:bg-blue-700 h-12"
                  >
                    <Truck className="w-4 h-4 mr-2" />
                    Mark as Picked Up
                  </Button>
                )}

                <div className="flex-1">
                  <Input
                    value={pickupNotes[nextPickup.id] || ""}
                    onChange={(e) => setPickupNotes(prev => ({ ...prev, [nextPickup.id]: e.target.value }))}
                    placeholder="Add notes..."
                    className="h-12 text-sm"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Desktop: Original Layout */}
      <div className="hidden lg:block">
        {/* Next Pickup - Map First on Desktop */}
        {nextPickup ? (
          <Card className="border-2 border-blue-200 bg-blue-50">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-3 text-blue-800 text-xl">
                <Truck className="w-7 h-7" />
                Next Pickup - Navigation
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-2 gap-6">
                {/* Map Section - Full Width on Desktop */}
                <div className="bg-white rounded-lg border border-blue-200 overflow-hidden order-1 lg:order-1 min-h-[700px] lg:min-h-[800px]">
                  <div className="p-4 bg-gray-50 border-b border-blue-200 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <MapPin className="w-5 h-5 text-blue-600" />
                    </div>
                    <Button
                      onClick={getCurrentLocation}
                      size="sm"
                      variant="outline"
                      className="text-sm px-4 py-2"
                    >
                      <RefreshCw className="w-4 h-4 mr-2" />
                      Refresh
                    </Button>
                  </div>
                  <div className="h-[650px] lg:h-[750px] relative z-0">
                    <OperatorMap
                      operatorLocation={operatorLocation}
                      customerLocation={nextPickup.coordinates || null}
                      onRouteCalculated={handleRouteCalculated}
                    />
                  </div>
                </div>

                {/* Pickup Details Section - Side by Side on Desktop */}
                <div className="bg-white rounded-lg p-6 border border-blue-200 order-2 lg:order-2 space-y-6">
                  <div className="flex items-center gap-4 mb-6">
                    <span className="text-blue-600 font-bold text-3xl">#{nextPickup.id}</span>
                    <Badge className={`${getStatusColor(nextPickup.status)} text-base px-4 py-2`}>
                      {getStatusIcon(nextPickup.status)}
                      {PICKUP_STATUS_LABELS[nextPickup.status]}
                    </Badge>
                    <span className="text-lg font-semibold text-blue-600 bg-blue-100 px-4 py-2 rounded-full">
                      {new Date(nextPickup.pickupDate).toLocaleDateString()}
                    </span>
                  </div>
                  
                  <div className="space-y-4 text-base">
                    <div className="flex items-center gap-4 p-3 bg-gray-50 rounded-lg">
                      <span className="font-semibold text-gray-900 text-lg">{getCustomerName(nextPickup.customerId)}</span>
                      <Phone className="w-6 h-6 text-blue-600" />
                    </div>
                    
                    <div className="flex items-start gap-4 p-3 bg-gray-50 rounded-lg">
                      <MapPin className="w-6 h-6 text-blue-600 mt-1 flex-shrink-0" />
                      <span className="font-medium text-lg">{nextPickup.address}</span>
                    </div>
                    
                    <div className="flex items-center gap-6 text-gray-600 p-3 bg-gray-50 rounded-lg">
                      <span className="text-base">{nextPickup.district} • {nextPickup.mukim}</span>
                      <span className="text-base font-medium">{getAmountLabel(nextPickup.binSize)}</span>
                    </div>
                    
                    {nextPickup.specialInstructions && (
                      <div className="flex items-start gap-4 bg-yellow-50 p-4 rounded-lg border border-yellow-200">
                        <AlertCircle className="w-6 h-6 text-yellow-600 mt-1 flex-shrink-0" />
                        <span className="text-yellow-800 font-medium">{nextPickup.specialInstructions}</span>
                      </div>
                    )}
                  </div>

                  {/* Action Buttons - Desktop Optimized */}
                  <div className="flex flex-col gap-4 pt-6 border-t border-blue-200">
                    {nextPickup.status === 'scheduled' && (
                      <Button
                        onClick={() => handleStartPickup(nextPickup.id)}
                        disabled={isUpdating}
                        size="lg"
                        className="bg-green-600 hover:bg-green-700 text-lg px-8 py-4 h-14"
                      >
                        <Truck className="w-6 h-6 mr-3" />
                        Start Pickup
                      </Button>
                    )}
                    
                    {nextPickup.status === 'in_progress' && (
                      <Button
                        onClick={() => handleMarkPickedUp(nextPickup.id)}
                        disabled={isUpdating}
                        size="lg"
                        className="bg-blue-600 hover:bg-blue-700 text-lg px-8 py-4 h-14"
                      >
                        <Truck className="w-6 h-6 mr-3" />
                        Mark as Picked Up
                      </Button>
                    )}

                    {/* Notes Input - Desktop Enhanced */}
                    <div className="space-y-2">
                      <Label htmlFor={`notes-${nextPickup.id}`} className="text-sm text-gray-600 font-medium">
                        Add Notes
                      </Label>
                      <Input
                        id={`notes-${nextPickup.id}`}
                        value={pickupNotes[nextPickup.id] || ""}
                        onChange={(e) => setPickupNotes(prev => ({ ...prev, [nextPickup.id]: e.target.value }))}
                        placeholder="Add pickup notes..."
                        className="text-base p-3 h-12"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className="border-2 border-gray-200 bg-gray-50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-gray-600">
                <Clock className="w-6 h-6" />
                No Active Pickups
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600 text-center py-8">
                {operatorPickups.length > 0 
                  ? "All assigned pickups have been completed or picked up. Check back later for new assignments."
                  : "No pickups assigned for today. Check back later or contact your supervisor."
                }
              </p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Operator Status - Below Map on Mobile */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Truck className="w-5 h-5 text-blue-600" />
            Operator Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center p-4 bg-blue-50 rounded-lg border border-blue-200 hover:bg-blue-100 transition-colors cursor-pointer">
              <p className="text-sm font-medium text-gray-600">Active Pickups</p>
              <p className="text-3xl font-bold text-blue-600">
                {upcomingPickups.length}
              </p>
            </div>
            <div className="text-center p-4 bg-green-50 rounded-lg border border-green-200 hover:bg-green-100 transition-colors cursor-pointer">
              <p className="text-sm font-medium text-gray-600">Assigned Today</p>
              <p className="text-3xl font-bold text-green-600">
                {operatorPickups.filter(p => p.status === 'scheduled').length}
              </p>
            </div>
            <div className="text-center p-4 bg-purple-50 rounded-lg border border-purple-200 hover:bg-purple-100 transition-colors cursor-pointer">
              <p className="text-sm font-medium text-gray-600">Picked Up Today</p>
              <p className="text-3xl font-bold text-purple-600">
                {operatorPickups.filter(p => p.status === 'picked_up').length}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Upcoming Pickups - Only show if there are multiple upcoming */}
      {upcomingPickups.length > 1 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-blue-600" />
              Upcoming Pickups
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {upcomingPickups
                .filter(pickup => pickup.id !== nextPickup?.id) // Exclude the main pickup
                .map((pickup) => (
                <div key={pickup.id} className="bg-white border border-gray-200 rounded-lg p-3 hover:shadow-sm transition-shadow">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-blue-600 font-bold text-sm">#{pickup.id}</span>
                        <Badge className={`${getStatusColor(pickup.status)} text-xs`}>
                          {getStatusIcon(pickup.status)}
                          {PICKUP_STATUS_LABELS[pickup.status]}
                        </Badge>
                        <span className="text-xs font-medium text-gray-600">
                          {new Date(pickup.pickupDate).toLocaleDateString()}
                        </span>
                      </div>
                      
                      <div className="space-y-1 text-xs">
                        <div className="font-medium text-gray-900">{getCustomerName(pickup.customerId)}</div>
                        <div className="text-gray-600 truncate">{pickup.address}</div>
                        <div className="text-gray-500">{pickup.district} • {pickup.mukim}</div>
                      </div>
                    </div>
                  </div>

                  {/* Show status info only - no actions for upcoming pickups */}
                  <div className="pt-2 border-t border-gray-100">
                    <div className="text-xs text-gray-500">
                      {pickup.status === 'scheduled' ? 'Waiting to start' : 'Currently in progress'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Pickup History - Completed/Picked Up Pickups */}
      {pickupHistory.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <History className="w-5 h-5 text-gray-600" />
              Pickup History
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {pickupHistory.map((pickup) => (
                <div key={pickup.id} className="bg-white border border-gray-200 rounded-lg p-3 hover:shadow-sm transition-shadow">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-green-600 font-bold text-sm">#{pickup.id}</span>
                        <Badge className={`${getStatusColor(pickup.status)} text-xs`}>
                          {getStatusIcon(pickup.status)}
                          {PICKUP_STATUS_LABELS[pickup.status]}
                        </Badge>
                        <span className="text-xs font-medium text-gray-600">
                          {new Date(pickup.pickupDate).toLocaleDateString()}
                        </span>
                      </div>
                      
                      <div className="space-y-1 text-xs">
                        <div className="font-medium text-gray-900">{getCustomerName(pickup.customerId)}</div>
                        <div className="text-gray-600 truncate">{pickup.address}</div>
                        <div className="text-gray-500">{pickup.district} • {pickup.mukim}</div>
                      </div>
                      
                      {/* Show notes if they exist */}
                      {pickup.notes && (
                        <div className="mt-2 p-2 bg-gray-50 rounded text-xs text-gray-600">
                          <strong>Notes:</strong> {pickup.notes}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
