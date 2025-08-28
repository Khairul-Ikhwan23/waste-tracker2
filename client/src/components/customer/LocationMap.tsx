import { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from 'react-leaflet';
import { Icon, LatLng } from 'leaflet';
import { MapPin, Navigation, Target } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

// Custom marker icons - beautiful and professional with #357e46 color
const selectedLocationIcon = new Icon({
  iconUrl: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHZpZXdCb3g9IjAgMCA0MCA0MCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHBhdGggZD0iTTIwIDBDMTIuNTM2IDAgNi41IDYuNTM2IDYuNSAxNEM2LjUgMjIuNDY0IDIwIDQwIDIwIDQwQzIwIDQwIDMzLjUgMjIuNDY0IDMzLjUgMTRDMzMuNSA2LjUzNiAyNy40NjQgMCAyMCAwWiIgZmlsbD0iIzM1N2U0NiIvPgo8Y2lyY2xlIGN4PSIyMCIgY3k9IjE0IiByPSI4IiBmaWxsPSJ3aGl0ZSIvPgo8Y2lyY2xlIGN4PSIyMCIgY3k9IjE0IiByPSI2IiBmaWxsPSIjMzU3ZTQ2Ii8+CjxjaXJjbGUgY3g9IjIwIiBjeT0iMTQiIHI9IjMiIGZpbGw9IndoaXRlIi8+Cjwvc3ZnPg==',
  iconSize: [40, 40],
  iconAnchor: [20, 40],
  popupAnchor: [0, -40]
});

const currentLocationIcon = new Icon({
  iconUrl: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHZpZXdCb3g9IjAgMCA0MCA0MCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPGNpcmNsZSBjeD0iMjAiIGN5PSIyMCIgcj0iMTYiIGZpbGw9IiM0Mjg1ZjQiIGZpbGwtb3BhY2l0eT0iMC4yIi8+CjxjaXJjbGUgY3g9IjIwIiBjeT0iMjAiIHI9IjgiIGZpbGw9IiM0Mjg1ZjQiLz4KPGNpcmNsZSBjeD0iMjAiIGN5PSIyMCIgcj0iNCIgZmlsbD0id2hpdGUiLz4KPC9zdmc+',
  iconSize: [40, 40],
  iconAnchor: [20, 20],
  popupAnchor: [0, -20]
});

// Brunei center coordinates
const BRUNEI_CENTER = { lat: 4.5353, lng: 114.7277 };

interface LocationMapProps {
  onLocationSelect: (location: {
    lat: number;
    lng: number;
    address: string;
    district: string;
    mukim: string;
  }) => void;
  selectedLocation?: {
    lat: number;
    lng: number;
    address: string;
    district: string;
    mukim: string;
  };
}

// Map click handler component
function MapClickHandler({ onLocationSelect }: { onLocationSelect: (lat: number, lng: number) => void }) {
  useMapEvents({
    click: (e) => {
      onLocationSelect(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

export default function LocationMap({ onLocationSelect, selectedLocation }: LocationMapProps) {
  const [currentLocation, setCurrentLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [isLoadingLocation, setIsLoadingLocation] = useState(false);
  const [mapCenter, setMapCenter] = useState(BRUNEI_CENTER);
  const mapRef = useRef<any>(null);

  // Get current location
  const getCurrentLocation = () => {
    setIsLoadingLocation(true);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          const newLocation = { lat: latitude, lng: longitude };
          setCurrentLocation(newLocation);
          setMapCenter(newLocation);
          
          // Auto-zoom to current location with smooth animation
          if (mapRef.current) {
            mapRef.current.flyTo(newLocation, 16, {
              duration: 1.5, // 1.5 seconds animation
              easeLinearity: 0.25
            });
          }
          
          setIsLoadingLocation(false);
        },
        (error) => {
          console.error('Error getting location:', error);
          setIsLoadingLocation(false);
        }
      );
    } else {
      setIsLoadingLocation(false);
    }
  };

  // Handle map click
  const handleMapClick = async (lat: number, lng: number) => {
    try {
      // Reverse geocoding to get address details
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`
      );
      const data = await response.json();
      
      // Extract address components
      const address = data.display_name || 'Selected Location';
      const district = data.address?.state || 'Unknown District';
      const mukim = data.address?.suburb || data.address?.city || 'Unknown Mukim';
      
      onLocationSelect({
        lat,
        lng,
        address,
        district,
        mukim
      });
    } catch (error) {
      console.error('Error getting address:', error);
      // Fallback with coordinates
      onLocationSelect({
        lat,
        lng,
        address: `Location (${lat.toFixed(6)}, ${lng.toFixed(6)})`,
        district: 'Unknown District',
        mukim: 'Unknown Mukim'
      });
    }
  };

  // Reset to Brunei center
  const resetToCenter = () => {
    setMapCenter(BRUNEI_CENTER);
    if (mapRef.current) {
      mapRef.current.setView(BRUNEI_CENTER, 10);
    }
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MapPin className="w-5 h-5 text-green-600" />
          Select Pickup Location
        </CardTitle>
        <p className="text-sm text-gray-600">
          Click on the map to select your exact pickup location. This helps us provide accurate service.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Map Controls */}
        <div className="flex gap-2 mb-4">
          <Button
            onClick={getCurrentLocation}
            disabled={isLoadingLocation}
            variant="outline"
            size="sm"
            className={`flex items-center gap-2 ${isLoadingLocation ? 'animate-pulse' : ''}`}
          >
            <Target className={`w-4 h-4 ${isLoadingLocation ? 'animate-spin' : ''}`} />
            {isLoadingLocation ? 'Detecting Location...' : 'Use My Location'}
          </Button>
          <Button
            onClick={resetToCenter}
            variant="outline"
            size="sm"
            className="flex items-center gap-2"
          >
            <Navigation className="w-4 h-4" />
            Reset View
          </Button>
        </div>

        {/* Map Container */}
        <div className="relative">
          <MapContainer
            center={mapCenter}
            zoom={10}
            className="h-96 w-full rounded-lg border border-gray-200"
            ref={mapRef}
          >
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            />
            
            {/* Current location marker */}
            {currentLocation && (
              <Marker
                position={currentLocation}
                icon={currentLocationIcon}
                interactive={false}
              />
            )}

            {/* Selected location marker */}
            {selectedLocation && (
              <Marker
                position={[selectedLocation.lat, selectedLocation.lng]}
                icon={selectedLocationIcon}
              >
                <Popup>
                  <div className="text-center">
                    <p className="font-semibold">Selected Pickup Location</p>
                    <p className="text-sm text-gray-600">{selectedLocation.address}</p>
                  </div>
                </Popup>
              </Marker>
            )}

            <MapClickHandler onLocationSelect={handleMapClick} />
          </MapContainer>

          {/* Map Instructions Overlay */}
          {!selectedLocation && (
            <div className="absolute top-4 left-4 bg-white/90 backdrop-blur-sm p-3 rounded-lg border border-gray-200 shadow-sm">
              <div className="flex items-center gap-2 text-sm text-gray-700">
                <MapPin className="w-4 h-4 text-green-600" />
                <span>Click anywhere on the map to select location</span>
              </div>
            </div>
          )}
        </div>

        {/* Selected Location Display */}
        {selectedLocation && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <h4 className="font-semibold text-green-800 mb-2">Selected Location</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-green-600" />
                    <span className="text-gray-700">{selectedLocation.address}</span>
                  </div>
                  <div className="flex gap-2">
                    <Badge variant="outline" className="text-xs">
                      {selectedLocation.district}
                    </Badge>
                    <Badge variant="outline" className="text-xs">
                      {selectedLocation.mukim}
                    </Badge>
                  </div>
                  <div className="text-xs text-gray-500">
                    Coordinates: {selectedLocation.lat.toFixed(6)}, {selectedLocation.lng.toFixed(6)}
                  </div>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => onLocationSelect({
                  lat: 0,
                  lng: 0,
                  address: '',
                  district: '',
                  mukim: ''
                })}
                className="text-red-600 hover:text-red-700 hover:bg-red-50"
              >
                Change
              </Button>
            </div>
          </div>
        )}

        {/* Help Text */}
        <div className="text-xs text-gray-500 bg-gray-50 p-3 rounded-lg">
          <p className="font-medium mb-1">💡 Tips for accurate location selection:</p>
          <ul className="list-disc list-inside space-y-1">
            <li>Zoom in to street level for precise location</li>
            <li>Click on your exact building or entrance</li>
            <li>Use "Use My Location" for automatic detection</li>
            <li>Verify the address details before proceeding</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}
