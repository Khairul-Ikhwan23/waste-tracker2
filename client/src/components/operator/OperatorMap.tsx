import { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap, ZoomControl } from 'react-leaflet';
import { Icon, LatLng } from 'leaflet';
import { MapPin, Navigation, Truck } from 'lucide-react';
import { Button } from '@/components/ui/button';

// Constants
const BRUNEI_CENTER = { lat: 4.5353, lng: 114.7277 }; // Brunei center coordinates
const DEFAULT_ZOOM = 13;
const MAX_ZOOM = 20;
const MIN_ZOOM = 10;

// Custom Icons
const operatorLocationIcon = new Icon({
  iconUrl: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHZpZXdCb3g9IjAgMCA0MCA0MCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPGNpcmNsZSBjeD0iMjAiIGN5PSIyMCIgcj0iMTYiIGZpbGw9IiM0Mjg1ZjQiIGZpbGwtb3BhY2l0eT0iMC4yIi8+CjxjaXJjbGUgY3g9IjIwIiBjeT0iMjAiIHI9IjgiIGZpbGw9IiM0Mjg1ZjQiLz4KPGNpcmNsZSBjeD0iMjAiIGN5PSIyMCIgcj0iNCIgZmlsbD0id2hpdGUiLz4KPC9zdmc+',
  iconSize: [40, 40],
  iconAnchor: [20, 20],
  popupAnchor: [0, -20]
});

const customerPickupIcon = new Icon({
  iconUrl: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHZpZXdCb3g9IjAgMCA0MCA0MCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPGNpcmNsZSBjeD0iMjAiIGN5PSIyMCIgcj0iMTYiIGZpbGw9IiMzNTdlNDYiIHN0cm9rZT0id2hpdGUiIHN0cm9rZS13aWR0aD0iNCIvPgo8Y2lyY2xlIGN4PSIyMCIgY3k9IjIwIiByPSI2IiBmaWxsPSJ3aGl0ZSIvPgo8L3N2Zz4=',
  iconSize: [35, 35],
  iconAnchor: [17.5, 35],
  popupAnchor: [0, -35]
});

// Types
interface Coordinate {
  lat: number;
  lng: number;
}

interface RouteData {
  coordinates: [number, number][];
  distance: number;
  duration: number;
  instructions: string[];
}

interface OperatorMapProps {
  operatorLocation: Coordinate | null;
  customerLocation: Coordinate | null;
  onRouteCalculated?: (route: RouteData) => void;
}

// Auto-center component
function MapAutoCenter({ center, zoom }: { center: Coordinate; zoom: number }) {
  const map = useMap();
  
  useEffect(() => {
    if (center && isValidCoordinate(center)) {
      try {
        map.flyTo(center, zoom, { duration: 1.5, easeLinearity: 0.25 });
      } catch (error) {
        console.warn('Map flyTo failed, using setView:', error);
        map.setView(center, zoom);
      }
    }
  }, [center, zoom, map]);
  
  return null;
}

// Coordinate validation utility
function isValidCoordinate(coord: any): coord is Coordinate {
  return coord && 
         typeof coord.lat === 'number' && 
         typeof coord.lng === 'number' && 
         !isNaN(coord.lat) && 
         !isNaN(coord.lng) &&
         coord.lat !== 0 && 
         coord.lng !== 0 &&
         coord.lat >= -90 && coord.lat <= 90 &&
         coord.lng >= -180 && coord.lng <= 180;
}

// Safe coordinate getter with fallback
function getSafeCoordinate(location: any): Coordinate {
  if (isValidCoordinate(location)) {
    return location;
  }
  console.warn('Invalid coordinates detected, using fallback:', location);
  return BRUNEI_CENTER;
}

// Distance calculation utility
function calculateDistance(point1: Coordinate, point2: Coordinate): number {
  if (!isValidCoordinate(point1) || !isValidCoordinate(point2)) {
    return Infinity;
  }
  
  const R = 6371; // Earth's radius in kilometers
  const dLat = (point2.lat - point1.lat) * Math.PI / 180;
  const dLng = (point2.lng - point1.lng) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(point1.lat * Math.PI / 180) * Math.cos(point2.lat * Math.PI / 180) *
            Math.sin(dLng/2) * Math.sin(dLng/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

// Main component
export default function OperatorMap({ 
  operatorLocation, 
  customerLocation, 
  onRouteCalculated 
}: OperatorMapProps) {
  // State
  const [routeData, setRouteData] = useState<RouteData | null>(null);
  const [isLoadingRoute, setIsLoadingRoute] = useState(false);
  const [mapCenter, setMapCenter] = useState<Coordinate>(BRUNEI_CENTER);
  const [mapZoom, setMapZoom] = useState(DEFAULT_ZOOM);
  const [hasArrived, setHasArrived] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Refs
  const mapRef = useRef<any>(null);

  // Safe coordinate getters
  const safeOperatorLocation = operatorLocation ? getSafeCoordinate(operatorLocation) : null;
  const safeCustomerLocation = customerLocation ? getSafeCoordinate(customerLocation) : null;

  // Update map center when operator location changes
  useEffect(() => {
    if (safeOperatorLocation) {
      setMapCenter(safeOperatorLocation);
      setMapZoom(18); // Street level zoom
      setError(null); // Clear any previous errors
    }
  }, [safeOperatorLocation]);

  // Auto-calculate route when both locations are available
  useEffect(() => {
    if (safeOperatorLocation && safeCustomerLocation) {
      calculateRoute(safeOperatorLocation, safeCustomerLocation);
    }
  }, [safeOperatorLocation, safeCustomerLocation]);

  // Check arrival status
  useEffect(() => {
    if (safeOperatorLocation && safeCustomerLocation && !hasArrived) {
      const distance = calculateDistance(safeOperatorLocation, safeCustomerLocation);
      if (distance <= 0.05) { // 50 meters
        setHasArrived(true);
        handleArrival();
      }
    }
  }, [safeOperatorLocation, safeCustomerLocation, hasArrived]);

  // Route calculation function
  const calculateRoute = async (start: Coordinate, end: Coordinate) => {
    if (!isValidCoordinate(start) || !isValidCoordinate(end)) {
      console.warn('Invalid coordinates for route calculation');
      return;
    }

    setIsLoadingRoute(true);
    setError(null);
    
    try {
      console.log('Calculating route:', { start, end });
      
      const apiKey = import.meta.env.VITE_OPENROUTE_API_KEY;
      if (!apiKey) {
        throw new Error('API key not found');
      }

      const response = await fetch(
        `https://api.openrouteservice.org/v2/directions/driving-car?api_key=${apiKey}&start=${start.lng},${start.lat}&end=${end.lng},${end.lat}`,
        { method: 'GET' }
      );
      
      if (!response.ok) {
        throw new Error(`API failed: ${response.status}`);
      }

      const data = await response.json();
      
      if (data.features && data.features[0]) {
        const route = data.features[0];
        const coordinates = route.geometry.coordinates.map((coord: number[]) => [coord[1], coord[0]]);
        const properties = route.properties;
        
        const routeInfo: RouteData = {
          coordinates: coordinates as [number, number][],
          distance: properties.summary.distance / 1000,
          duration: Math.round(properties.summary.duration / 60),
          instructions: properties.segments.flatMap((segment: any) => 
            segment.steps.map((step: any) => step.instruction)
          )
        };
        
        setRouteData(routeInfo);
        onRouteCalculated?.(routeInfo);
        console.log('Route calculated successfully:', routeInfo);
      } else {
        throw new Error('No route data received');
      }
    } catch (error) {
      console.error('Route calculation failed:', error);
      setError(error instanceof Error ? error.message : 'Route calculation failed');
      
      // Create fallback route
      const fallbackRoute = createFallbackRoute(start, end);
      setRouteData(fallbackRoute);
      onRouteCalculated?.(fallbackRoute);
    } finally {
      setIsLoadingRoute(false);
    }
  };

  // Fallback route creation
  const createFallbackRoute = (start: Coordinate, end: Coordinate): RouteData => {
    const distance = calculateDistance(start, end);
    const duration = Math.round(distance * 2); // Rough estimate
    
    return {
      coordinates: [[start.lat, start.lng], [end.lat, end.lng]],
      distance,
      duration,
      instructions: ['Follow main roads to destination']
    };
  };

  // Arrival handler
  const handleArrival = () => {
    console.log('🚚 Operator has arrived at pickup location!');
    
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('Kitar360 - Arrival Alert', {
        body: 'You have arrived at the pickup location!',
        icon: '/logo.png'
      });
    }
  };

  // Map control functions
  const goToOperator = () => {
    if (safeOperatorLocation) {
      setMapCenter(safeOperatorLocation);
      setMapZoom(18);
    }
  };

  const goToCustomer = () => {
    if (safeCustomerLocation) {
      setMapCenter(safeCustomerLocation);
      setMapZoom(16);
    }
  };

  const recalculateRoute = () => {
    if (safeOperatorLocation && safeCustomerLocation) {
      calculateRoute(safeOperatorLocation, safeCustomerLocation);
    }
  };

  // Render map only when we have valid coordinates
  if (!safeOperatorLocation && !safeCustomerLocation) {
    return (
      <div className="h-full flex items-center justify-center bg-gray-50">
        <div className="text-center p-6">
          <MapPin className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600 font-medium">Waiting for location...</p>
          <p className="text-gray-500 text-sm">Please enable GPS to continue</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Map Container */}
      <div className="flex-1 relative z-0">
        <MapContainer
          center={mapCenter}
          zoom={mapZoom}
          className="h-full w-full"
          ref={mapRef}
          maxZoom={MAX_ZOOM}
          minZoom={MIN_ZOOM}
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          />
          
          <MapAutoCenter center={mapCenter} zoom={mapZoom} />
          
          {/* Operator Location Marker */}
          {safeOperatorLocation && (
            <Marker position={safeOperatorLocation} icon={operatorLocationIcon}>
              <Popup>
                <div className="text-center">
                  <p className="font-semibold">Your Location</p>
                  <p className="text-sm text-gray-600">Operator</p>
                </div>
              </Popup>
            </Marker>
          )}
          
          {/* Customer Pickup Location Marker */}
          {safeCustomerLocation && (
            <Marker position={safeCustomerLocation} icon={customerPickupIcon}>
              <Popup>
                <div className="text-center">
                  <p className="font-semibold text-green-700 text-lg">WASTE PICKUP</p>
                  <p className="text-sm text-gray-600">Customer Location</p>
                  {hasArrived && (
                    <div className="mt-2 p-2 bg-green-100 rounded-lg border border-green-300">
                      <p className="text-green-800 font-bold text-sm">✓ ARRIVED!</p>
                      <p className="text-green-700 text-xs">Ready for pickup</p>
                    </div>
                  )}
                </div>
              </Popup>
            </Marker>
          )}
          
          {/* Route Line */}
          {routeData && (
            <Polyline
              positions={routeData.coordinates}
              color="#1e40af"
              weight={4}
              opacity={0.8}
              dashArray="10, 5"
            />
          )}
        </MapContainer>
      </div>
      
      {/* Map Controls */}
      <div className="p-4 bg-gray-50 border-t border-gray-200 min-h-[160px]">
        <div className="flex flex-col gap-4">
          {/* Error Display */}
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-red-800 text-sm font-medium">⚠️ {error}</p>
            </div>
          )}
          
          {/* Route Information */}
          {routeData && (
            <div className="grid grid-cols-2 gap-4 text-sm bg-white p-4 rounded-lg border border-gray-200 shadow-sm">
              <div className="text-center p-3 bg-blue-50 rounded-lg">
                <div className="font-bold text-blue-700 text-lg">{routeData.distance.toFixed(1)}</div>
                <div className="text-blue-600 text-xs font-medium">KILOMETERS</div>
              </div>
              <div className="text-center p-3 bg-green-50 rounded-lg">
                <div className="font-bold text-green-700 text-lg">{routeData.duration}</div>
                <div className="text-green-600 text-xs font-medium">MINUTES</div>
              </div>
            </div>
          )}
          
          {/* Action Buttons */}
          <div className="grid grid-cols-3 gap-3">
            <Button
              onClick={goToOperator}
              size="lg"
              variant="outline"
              className="text-sm text-green-600 border-green-300 h-14"
              disabled={!safeOperatorLocation}
            >
              <MapPin className="w-5 h-5 mr-2" />
              <span className="hidden sm:inline">Go to Me</span>
              <span className="sm:hidden">Me</span>
            </Button>
            <Button
              onClick={goToCustomer}
              size="lg"
              variant="outline"
              className="text-sm text-blue-600 border-blue-300 h-14"
              disabled={!safeCustomerLocation}
            >
              <Navigation className="w-5 h-5 mr-2" />
              <span className="hidden sm:inline">Go to Customer</span>
              <span className="sm:hidden">Customer</span>
            </Button>
            <Button
              onClick={recalculateRoute}
              size="lg"
              variant="outline"
              className="text-sm text-orange-600 border-orange-300 h-14"
              disabled={!safeOperatorLocation || !safeCustomerLocation}
            >
              <Truck className="w-5 h-5 mr-2" />
              <span className="sm:hidden">Route</span>
              <span className="hidden sm:inline">Recalculate</span>
            </Button>
          </div>
          
          {/* Status Indicator */}
          <div className="text-center">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-white rounded-full border border-gray-200 shadow-sm">
              <div className={`w-2 h-2 rounded-full ${
                isLoadingRoute ? 'bg-yellow-400' : 
                hasArrived ? 'bg-green-500' : 
                routeData ? 'bg-blue-500' : 'bg-gray-400'
              }`}></div>
              <span className="text-sm text-gray-700 font-medium">
                {isLoadingRoute ? 'Calculating route...' : 
                 hasArrived ? '🚚 ARRIVED at pickup location!' :
                 routeData ? 'Route ready' : 'Waiting for locations...'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

