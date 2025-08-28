import { useState } from "react";
import { useUser } from "@/contexts/UserContext";
import Layout from "@/components/layout/Layout";
import Header from "@/components/layout/Header";
import PickupForm from "@/components/customer/PickupForm";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Clock, CheckCircle, Truck, Calendar, MapPin, AlertCircle } from "lucide-react";
import { PickupRequest, PickupStatus, PICKUP_STATUS_LABELS, BIN_SIZE_LABELS } from "@/types/biofield";
import { usePickups, useCreatePickup } from "@/hooks/usePickups";
import { useCustomerTemplates, useCreateTemplate, useDeleteTemplate } from "@/hooks/useTemplates";

// Helper function to get bin size label with fallback for 'xl'
const getBinSizeLabel = (binSize: string) => {
  if (binSize === 'xl') return 'Extra Large Bin (30+ kg)';
  return BIN_SIZE_LABELS[binSize as keyof typeof BIN_SIZE_LABELS] || `${binSize} bin`;
};

// Removed mock data - now using real API data

export default function CustomerDashboard() {
  const { currentUser } = useUser();
  const [showForm, setShowForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [filterStatus, setFilterStatus] = useState<PickupStatus | 'all'>('all');
  
  // Use real API data instead of mock data
  const { data: pickupRequests = [], isLoading, error } = usePickups({ customerId: currentUser?.id ? parseInt(currentUser.id) : undefined });
  const createPickupMutation = useCreatePickup();
  
  // Use database templates instead of localStorage
  const { data: draftTemplates = [], isLoading: templatesLoading } = useCustomerTemplates();
  const createTemplateMutation = useCreateTemplate();
  const deleteTemplateMutation = useDeleteTemplate();

  // Sort pickups by date (latest first)
  const sortedPickups = [...pickupRequests].sort((a, b) => 
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  // Filter pickups by status
  const filteredPickups = filterStatus === 'all' 
    ? sortedPickups 
    : sortedPickups.filter(pickup => pickup.status === filterStatus);

  // Get today's pickup if any
  const todayPickup = pickupRequests.find(pickup => {
    const pickupDate = new Date(pickup.pickupDate);
    const today = new Date();
    return pickupDate.toDateString() === today.toDateString();
  });

  const handleFormSubmit = async (data: any) => {
    setIsSubmitting(true);
    try {
      // Convert mapLocation to coordinates format for backend
      const apiData = {
        pickupDate: data.pickupDate,
        district: data.district,
        mukim: data.mukim,
        address: data.address,
        postalCode: data.postalCode,
        binSize: data.binSize,
        specialInstructions: data.specialInstructions,
        isAsap: data.isAsap,
        coordinates: data.mapLocation ? {
          lat: data.mapLocation.lat,
          lng: data.mapLocation.lng
        } : undefined
      };
      
      await createPickupMutation.mutateAsync(apiData);
      console.log('Pickup request submitted:', apiData);
      setShowForm(false);
    } catch (error) {
      console.error('Failed to submit pickup request:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveDraft = async (data: any) => {
    try {
      const templateData = {
        name: data.draftName || `Draft ${draftTemplates.length + 1}`,
        district: data.district,
        mukim: data.mukim,
        address: data.address,
        postalCode: data.postalCode || "",
        binSize: data.binSize,
        specialInstructions: data.specialInstructions || "",
        mapLocation: data.mapLocation
      };
      
      await createTemplateMutation.mutateAsync(templateData);
      console.log('Template saved to database');
    } catch (error) {
      console.error('Failed to save template:', error);
    }
  };

  const handleDeleteTemplate = async (templateId: number) => {
    try {
      await deleteTemplateMutation.mutateAsync(templateId);
      console.log('Template deleted from database');
    } catch (error) {
      console.error('Failed to delete template:', error);
    }
  };

  const loadDraftTemplate = (template: typeof draftTemplates[0]) => {
    // This will be passed to PickupForm to load the template
    console.log('Loading template:', template);
  };

  const getStatusColor = (status: PickupStatus) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-800 border-green-200';
      case 'in_progress': return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'assigned': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'scheduled': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'pending': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'cancelled': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusIcon = (status: PickupStatus) => {
    switch (status) {
      case 'completed': return <CheckCircle className="w-4 h-4" />;
      case 'in_progress': return <Truck className="w-4 h-4" />;
      case 'assigned': return <Truck className="w-4 h-4" />;
      case 'scheduled': return <Calendar className="w-4 h-4" />;
      case 'pending': return <Clock className="w-4 h-4" />;
      case 'cancelled': return <Clock className="w-4 h-4" />;
      default: return <Clock className="w-4 h-4" />;
    }
  };

  const getAmountLabel = (binSize: string) => {
    return getBinSizeLabel(binSize);
  };

  // Handle loading and error states
  if (isLoading) {
    return (
      <Layout>
        <Header 
          title="Customer Dashboard" 
          subtitle="Manage your waste pickup requests"
          onMenuClick={() => {}}
        />
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading your pickup history...</p>
          </div>
        </div>
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout>
        <Header 
          title="Customer Dashboard" 
          subtitle="Manage your waste pickup requests"
          onMenuClick={() => {}}
        />
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <AlertCircle className="h-8 w-8 text-red-500 mx-auto" />
            <p className="mt-2 text-red-600">Failed to load pickup data</p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <Header 
        title="Customer Dashboard" 
        subtitle="Manage your waste pickup requests"
        onMenuClick={() => {}}
      />
      
      <div className="p-6 space-y-6">
        {/* Today's Pickup Status */}
        {todayPickup && (
          <Card className="border-blue-200 bg-blue-50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-blue-800">
                <Calendar className="w-5 h-5" />
                Today's Pickup
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Badge className={getStatusColor(todayPickup.status)}>
                      {getStatusIcon(todayPickup.status)}
                      {PICKUP_STATUS_LABELS[todayPickup.status]}
                    </Badge>
                    <span className="text-sm text-gray-600">
                      {new Date(todayPickup.pickupDate).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="text-sm text-gray-700">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4" />
                      {todayPickup.address}
                    </div>
                    <div className="mt-1">
                      {todayPickup.district} • {todayPickup.mukim} • {getAmountLabel(todayPickup.binSize)}
                    </div>
                  </div>
                </div>
                {todayPickup.operatorId && (
                  <div className="text-right">
                    <div className="text-sm text-gray-600">Assigned to</div>
                    <div className="font-medium text-blue-800">Operator {todayPickup.operatorId}</div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Pickup Request Form */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Truck className="w-5 h-5 text-green-600" />
                Request New Pickup
              </CardTitle>
              {showForm && (
                <Button 
                  variant="outline" 
                  onClick={() => setShowForm(false)}
                  disabled={isSubmitting}
                  size="sm"
                >
                  Cancel
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {showForm ? (
              <div className="space-y-4">
                        <PickupForm
          onSubmit={handleFormSubmit}
          onSaveDraft={handleSaveDraft}
          isLoading={isSubmitting}
          draftTemplates={draftTemplates}
          onLoadTemplate={loadDraftTemplate}
          onDeleteTemplate={handleDeleteTemplate}
        />
              </div>
            ) : (
              <div className="text-center py-8">
                <Truck className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600 mb-4">Need a waste pickup? Create a new request</p>
                <Button onClick={() => setShowForm(true)}>
                  <Truck className="w-4 h-4 mr-2" />
                  Request Pickup
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Pickup History */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-blue-600" />
                Pickup History
              </CardTitle>
              <div className="flex items-center gap-2">
                <Select value={filterStatus} onValueChange={(value: PickupStatus | 'all') => setFilterStatus(value)}>
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="Filter by status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="scheduled">Scheduled</SelectItem>
                    <SelectItem value="assigned">Assigned</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {filteredPickups.length === 0 ? (
              <div className="text-center py-8">
                <Clock className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">No pickup requests found</p>
                <p className="text-sm text-gray-500 mt-1">Try adjusting your filters</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredPickups.map((pickup) => (
                  <div key={pickup.id} className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                    <div className="flex items-start justify-between mb-3">
                      <span className="text-green-600 font-bold text-lg">#{pickup.id}</span>
                      <Badge className={getStatusColor(pickup.status)}>
                        {getStatusIcon(pickup.status)}
                        {PICKUP_STATUS_LABELS[pickup.status]}
                      </Badge>
                    </div>
                    
                    <div className="space-y-2 text-sm">
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-gray-400" />
                        <span className="font-medium text-gray-900">{pickup.address}</span>
                      </div>
                      
                      <div className="flex items-center gap-4 text-gray-600">
                        <span>{pickup.district} • {pickup.mukim}</span>
                        <span>{getAmountLabel(pickup.binSize)}</span>
                      </div>
                      
                      <div className="flex items-center gap-4 text-gray-500">
                        <span>📅 Pickup: {new Date(pickup.pickupDate).toLocaleDateString()}</span>
                        <span>🕐 Created: {new Date(pickup.createdAt).toLocaleString()}</span>
                      </div>
                      
                      {pickup.operatorId && (
                        <div className="text-gray-600">
                          Operator: Operator {pickup.operatorId}
                        </div>
                      )}
                      
                      {pickup.specialInstructions && (
                        <div className="flex items-start gap-2 bg-yellow-50 p-2 rounded">
                          <AlertCircle className="w-4 h-4 text-yellow-600 mt-0.5 flex-shrink-0" />
                          <span className="text-sm text-yellow-800">{pickup.specialInstructions}</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
