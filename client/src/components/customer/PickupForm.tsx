import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar, MapPin, Trash2 } from "lucide-react";
import { BinSize, BRUNEI_DISTRICTS, MUKIMS_BY_DISTRICT, BIN_SIZE_LABELS } from "@/types/biofield";
import LocationMap from "./LocationMap";

interface PickupFormData {
  pickupDate: string;
  district: string;
  mukim: string;
  address: string;
  postalCode?: string;
  binSize: BinSize; // Changed from estimatedAmount to match backend

  specialInstructions?: string;
  isAsap: boolean;
  mapLocation?: {
    lat: number;
    lng: number;
    address: string;
    district: string;
    mukim: string;
  };
}

interface PickupFormProps {
  onSubmit: (data: PickupFormData) => void;
  onSaveDraft?: (data: PickupFormData) => void;
  isLoading?: boolean;
  draftTemplates?: Array<{
    id: number;
    name: string;
    district: string;
    mukim: string;
    address: string;
    postalCode?: string;
    binSize: BinSize;
    specialInstructions?: string;
    mapLocation?: {
      lat: number;
      lng: number;
      address: string;
      district: string;
      mukim: string;
    };
  }>;
  onLoadTemplate?: (template: any) => void;
  onDeleteTemplate?: (templateId: number) => void;
}

export default function PickupForm({ 
  onSubmit, 
  onSaveDraft, 
  isLoading = false, 
  draftTemplates = [],
  onLoadTemplate,
  onDeleteTemplate
}: PickupFormProps) {
  const [formData, setFormData] = useState<PickupFormData>({
    pickupDate: new Date().toISOString().split('T')[0],
    district: "",
    mukim: "",
    address: "",
    postalCode: "",
    binSize: "medium", // Changed from estimatedAmount to match backend
    specialInstructions: "",
    isAsap: false
  });

  const [mapLocation, setMapLocation] = useState<{
    lat: number;
    lng: number;
    address: string;
    district: string;
    mukim: string;
  } | undefined>(undefined);

  const [errors, setErrors] = useState<Partial<PickupFormData>>({});
  const [showDraftTemplates, setShowDraftTemplates] = useState(false);
  const [draftName, setDraftName] = useState("");
  const [showSaveDraftDialog, setShowSaveDraftDialog] = useState(false);
  const [showDeleteConfirmDialog, setShowDeleteConfirmDialog] = useState(false);
  const [templateToDelete, setTemplateToDelete] = useState<{id: number, name: string} | null>(null);

  // Use draft templates from props or empty array as fallback

  const loadTemplate = (template: typeof draftTemplates[0]) => {
    // First set the district to trigger mukim options update
    setFormData(prev => ({
      ...prev,
      district: template.district,
      mukim: "", // Clear mukim first
      address: template.address,
      postalCode: template.postalCode || "",
      binSize: template.binSize,
      specialInstructions: template.specialInstructions
    }));
    
    // Set mukim after a brief delay to ensure district is processed
    setTimeout(() => {
      setFormData(prev => ({
        ...prev,
        mukim: template.mukim
      }));
    }, 100);
    
    // Set map location if template has it
    if (template.mapLocation) {
      setMapLocation(template.mapLocation);
    }
    
    setShowDraftTemplates(false);
    
    // Call parent handler if provided
    if (onLoadTemplate) {
      onLoadTemplate(template);
    }
  };

  const handleSaveDraft = () => {
    if (!draftName.trim()) return;
    
    const draftData = {
      ...formData,
      mapLocation: mapLocation,
      draftName: draftName.trim()
    };
    
    if (onSaveDraft) {
      onSaveDraft(draftData);
    }
    
    setDraftName("");
    setShowSaveDraftDialog(false);
  };

  const handleDeleteTemplate = (templateId: number, templateName: string) => {
    setTemplateToDelete({id: templateId, name: templateName});
    setShowDeleteConfirmDialog(true);
  };

  const confirmDeleteTemplate = () => {
    if (templateToDelete && onDeleteTemplate) {
      onDeleteTemplate(templateToDelete.id);
    }
    setShowDeleteConfirmDialog(false);
    setTemplateToDelete(null);
  };

  const cancelDeleteTemplate = () => {
    setShowDeleteConfirmDialog(false);
    setTemplateToDelete(null);
  };

  const validateForm = (): boolean => {
    const newErrors: Partial<PickupFormData> = {};

    if (!formData.district) newErrors.district = "District is required";
    if (!formData.mukim) newErrors.mukim = "Mukim is required";
    if (!formData.address) newErrors.address = "Address is required";
    if (!formData.pickupDate && !formData.isAsap) newErrors.pickupDate = "Pickup date or ASAP is required";
    if (!mapLocation) newErrors.address = "Please select your location on the map";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validateForm()) {
      // Include map location in submission
      const submissionData = {
        ...formData,
        mapLocation: mapLocation || undefined
      };
      onSubmit(submissionData);
    }
  };

  const handleDistrictChange = (district: string) => {
    setFormData(prev => ({ ...prev, district, mukim: "" }));
    setErrors(prev => ({ ...prev, district: undefined, mukim: undefined }));
    
    // Don't clear map location when district changes - let user keep the pin
    // This prevents the pin from disappearing when just changing form fields
    // Only clear if the district is completely different and user wants to reset
    if (mapLocation && mapLocation.district !== district) {
      console.log('District changed to:', district, 'but keeping map pin for now');
      // Don't clear the pin - let user decide if they want to keep it
    }
  };

  const handleMukimChange = (mukim: string) => {
    setFormData(prev => ({ ...prev, mukim }));
    setErrors(prev => ({ ...prev, mukim: undefined }));
  };

  const handleMapLocationSelect = (location: {
    lat: number;
    lng: number;
    address: string;
    district: string;
    mukim: string;
  }) => {
    setMapLocation(location);
    // Auto-fill form with map data
    setFormData(prev => ({
      ...prev,
      district: location.district,
      mukim: location.mukim,
      address: location.address
    }));
    setErrors(prev => ({ 
      ...prev, 
      district: undefined, 
      mukim: undefined, 
      address: undefined 
    }));
  };

  const handleAsapChange = (isAsap: boolean) => {
    setFormData(prev => ({ 
      ...prev, 
      isAsap,
      pickupDate: isAsap ? "" : new Date().toISOString().split('T')[0]
    }));
    setErrors(prev => ({ ...prev, pickupDate: undefined }));
  };

  const availableMukims = formData.district ? MUKIMS_BY_DISTRICT[formData.district as keyof typeof MUKIMS_BY_DISTRICT] || [] : [];

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-xl">
          <Trash2 className="w-6 h-6 text-green-600" />
          Request Food Waste Pickup
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Draft Templates */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Draft Templates</Label>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowSaveDraftDialog(true)}
                  disabled={!formData.district || !formData.mukim || !formData.address}
                >
                  Save as Draft
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowDraftTemplates(!showDraftTemplates)}
                >
                  {showDraftTemplates ? 'Hide' : 'Show'} Templates
                </Button>
              </div>
            </div>
            {showDraftTemplates && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3 bg-gray-50 rounded-lg">
                {draftTemplates.map((template) => (
                  <div key={template.id} className="p-3 bg-white border border-gray-200 rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-medium text-gray-900">{template.name}</h4>
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => loadTemplate(template)}
                        >
                          Use Template
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleDeleteTemplate(template.id, template.name)}
                          className="text-red-600 hover:text-red-700 border-red-200 hover:border-red-300"
                        >
                          Delete
                        </Button>
                      </div>
                    </div>
                    <div className="text-sm text-gray-600 space-y-1">
                      <div>{template.district} • {template.mukim}</div>
                      <div>{template.address}</div>
                      <div>{BIN_SIZE_LABELS[template.binSize]}</div>
                      {template.specialInstructions && (
                        <div className="text-xs text-gray-500">{template.specialInstructions}</div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* ASAP Option */}
          <div className="flex items-center space-x-2">
            <input
              type="checkbox"
              id="asap"
              checked={formData.isAsap}
              onChange={(e) => handleAsapChange(e.target.checked)}
              className="rounded border-gray-300 text-green-600 focus:ring-green-500"
            />
            <Label htmlFor="asap" className="text-sm font-medium">
              ASAP Pickup (within 2 hours)
            </Label>
          </div>

          {/* Pickup Date */}
          {!formData.isAsap && (
            <div>
              <Label htmlFor="pickupDate" className="text-sm font-medium">
                Pickup Date *
              </Label>
              <Input
                id="pickupDate"
                type="date"
                value={formData.pickupDate}
                onChange={(e) => setFormData(prev => ({ ...prev, pickupDate: e.target.value }))}
                min={new Date().toISOString().split('T')[0]}
                className={`mt-1 ${errors.pickupDate ? 'border-red-500' : ''}`}
              />
              {errors.pickupDate && (
                <p className="text-red-500 text-sm mt-1">{errors.pickupDate}</p>
              )}
            </div>
          )}

          {/* Location Selection */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium flex items-center gap-2">
              <MapPin className="w-5 h-5 text-blue-600" />
              Location Details
            </h3>

            {/* District Selection */}
            <div>
              <Label htmlFor="district" className="text-sm font-medium">
                District *
              </Label>
              <Select value={formData.district} onValueChange={handleDistrictChange}>
                <SelectTrigger className={`mt-1 ${errors.district ? 'border-red-500' : ''}`}>
                  <SelectValue placeholder="Select your district" />
                </SelectTrigger>
                <SelectContent>
                  {BRUNEI_DISTRICTS.map((district) => (
                    <SelectItem key={district} value={district}>
                      {district}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.district && (
                <p className="text-red-500 text-sm mt-1">{errors.district}</p>
              )}
            </div>

            {/* Mukim Selection */}
            <div>
              <Label htmlFor="mukim" className="text-sm font-medium">
                Mukim (Subdistrict) *
              </Label>
              <Select 
                value={formData.mukim} 
                onValueChange={handleMukimChange}
                disabled={!formData.district}
              >
                <SelectTrigger className={`mt-1 ${errors.mukim ? 'border-red-500' : ''}`}>
                  <SelectValue placeholder={formData.district ? "Select your mukim" : "Select district first"} />
                </SelectTrigger>
                <SelectContent>
                  {availableMukims.map((mukim) => (
                    <SelectItem key={mukim} value={mukim}>
                      {mukim}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.mukim && (
                <p className="text-red-500 text-sm mt-1">{errors.mukim}</p>
              )}
            </div>

            {/* Address */}
            <div className="space-y-2">
              <Label htmlFor="address">Address</Label>
              <Input
                id="address"
                name="address"
                type="text"
                value={formData.address}
                onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
                placeholder="Enter your address"
                required
                className={`mt-1 ${errors.address ? 'border-red-500' : ''}`}
              />
              {errors.address && (
                <p className="text-red-500 text-sm mt-1">{errors.address}</p>
              )}
            </div>

            {/* Interactive Map Location Picker */}
            <div className="space-y-2">
              <Label htmlFor="mapLocation" className="text-sm font-medium">
                Map Location *
              </Label>
              <LocationMap 
                onLocationSelect={handleMapLocationSelect}
                selectedLocation={mapLocation}
              />
              {errors.address && !mapLocation && (
                <p className="text-red-500 text-sm mt-1">Please select your location on the map</p>
              )}
            </div>

            {/* Postal Code */}
            <div>
              <Label htmlFor="postalCode" className="text-sm font-medium">
                Postal Code (Optional)
              </Label>
              <Input
                id="postalCode"
                value={formData.postalCode}
                onChange={(e) => setFormData(prev => ({ ...prev, postalCode: e.target.value }))}
                placeholder="e.g., BN1234"
                className="mt-1"
              />
            </div>
          </div>

          {/* Waste Details */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium">Waste Details</h3>

            {/* Estimated Amount */}
            <div className="space-y-2">
              <Label htmlFor="estimatedAmount">Estimated Amount</Label>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {Object.entries(BIN_SIZE_LABELS).map(([size, label]) => (
                  <div key={size} className="relative">
                    <input
                      type="radio"
                      id={`amount-${size}`}
                      name="binSize"
                      value={size}
                      checked={formData.binSize === size}
                      onChange={(e) => setFormData(prev => ({ ...prev, binSize: e.target.value as BinSize }))}
                      className="sr-only"
                    />
                    <label
                      htmlFor={`amount-${size}`}
                      className={`block p-3 border-2 rounded-lg cursor-pointer transition-all ${
                        formData.binSize === size
                          ? 'border-green-500 bg-green-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="text-center">
                        <div className="w-12 h-12 mx-auto mb-2 flex items-center justify-center">
                          {size === 'small' && (
                            <Trash2 className="w-8 h-8 text-gray-600" />
                          )}
                          {size === 'medium' && (
                            <Trash2 className="w-10 h-10 text-gray-600" />
                          )}
                          {size === 'large' && (
                            <Trash2 className="w-12 h-12 text-gray-600" />
                          )}
                                        {size === 'xl' && (
                <Trash2 className="w-16 h-16 text-gray-600" />
              )}
                        </div>
                        <div className="text-sm font-medium text-gray-900">{label}</div>
                        <div className="text-xs text-gray-500">
                          {size === 'small' && '1-2 bags'}
                          {size === 'medium' && '3-5 bags'}
                          {size === 'large' && '6+ bags'}
                          {size === 'xl' && '10+ bags'}
                        </div>
                      </div>
                    </label>
                  </div>
                ))}
              </div>
            </div>

            {/* Special Instructions */}
            <div>
              <Label htmlFor="specialInstructions" className="text-sm font-medium">
                Special Instructions (Optional)
              </Label>
              <Textarea
                id="specialInstructions"
                value={formData.specialInstructions}
                onChange={(e) => setFormData(prev => ({ ...prev, specialInstructions: e.target.value }))}
                placeholder="Any special instructions for pickup..."
                className="mt-1"
                rows={3}
              />
            </div>
          </div>

          {/* Action Button */}
          <div className="flex justify-center">
            <Button 
              type="submit" 
              className="w-full max-w-md bg-green-600 hover:bg-green-700"
              disabled={isLoading}
            >
              {isLoading ? (
                <div className="flex items-center gap-2">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  Submitting...
                </div>
              ) : (
                "Submit Pickup Request"
              )}
            </Button>
          </div>

          {/* Important Note */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <p className="text-sm text-blue-800">
              <strong>Note:</strong> BioField will assign a specific pickup time based on your location and schedule. 
              You will receive a notification when an operator is assigned.
            </p>
          </div>
        </form>

        {/* Save Draft Dialog */}
        {showSaveDraftDialog && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
              <h3 className="text-lg font-semibold mb-4">Save as Draft Template</h3>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="draftName">Template Name</Label>
                  <Input
                    id="draftName"
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    placeholder="e.g., Weekly Kitchen Waste"
                    className="mt-1"
                  />
                </div>
                <div className="flex gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowSaveDraftDialog(false)}
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    onClick={handleSaveDraft}
                    disabled={!draftName.trim()}
                    className="flex-1 bg-green-600 hover:bg-green-700"
                  >
                    Save Draft
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Delete Template Confirmation Dialog */}
        {showDeleteConfirmDialog && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
              <h3 className="text-lg font-semibold mb-4 text-red-600">Delete Template</h3>
              <div className="space-y-4">
                <div className="text-gray-700">
                  <p>Are you sure you want to delete this template?</p>
                  {templateToDelete && (
                    <p className="font-medium text-red-600 mt-2">"{templateToDelete.name}"</p>
                  )}
                  <p className="text-sm text-gray-500 mt-1">This action cannot be undone.</p>
                </div>
                <div className="flex gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={cancelDeleteTemplate}
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    onClick={confirmDeleteTemplate}
                    className="flex-1 bg-red-600 hover:bg-red-700"
                  >
                    Delete Template
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
