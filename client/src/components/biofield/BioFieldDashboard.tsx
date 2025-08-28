import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Clock, CheckCircle, Truck, MapPin, Users, Calendar, BarChart3, AlertCircle, TrendingUp, Activity } from "lucide-react";
import { PICKUP_STATUS_LABELS, BIN_SIZE_LABELS, BRUNEI_DISTRICTS, MUKIMS_BY_DISTRICT, type PickupStatus } from "@/types/biofield";
import { useToast } from "@/hooks/use-toast";
import { useNotifications } from "@/contexts/NotificationContext";
import { usePickups, useOperators, useAssignPickup, useUpdatePickupStatus, useSchedulePickup, type PickupRequest, type Operator } from "@/hooks/usePickups";
import { useMutation, useQueryClient } from "@tanstack/react-query";

// Helper functions for BioField staff view
// Helper function to get customer display name
const getCustomerName = (customerId: number): string => {
  return `Customer ${customerId}`;
};

// Helper function to get operator name from operator ID
const getOperatorName = (operatorId: number, operators: Operator[]): string => {
  const operator = operators.find(op => op.id === operatorId);
  return operator?.fullName || operator?.username || `Operator ${operatorId}`;
};


export default function BioFieldDashboard() {
  const [activeTab, setActiveTab] = useState<'operations' | 'operators'>('operations');
  const [selectedDistrict, setSelectedDistrict] = useState<string>("all");
  const [selectedMukim, setSelectedMukim] = useState<string>("all");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [showUnifiedModal, setShowUnifiedModal] = useState(false);
  const [selectedPickupForUnified, setSelectedPickupForUnified] = useState<PickupRequest | null>(null);
  const [selectedOperatorForUnified, setSelectedOperatorForUnified] = useState<string>("");
  const [scheduleDate, setScheduleDate] = useState("");
  const [scheduleTime, setScheduleTime] = useState("");
  const [operatorDetailsView, setOperatorDetailsView] = useState<string | null>(null);
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [selectedPickupForCompletion, setSelectedPickupForCompletion] = useState<PickupRequest | null>(null);
  const [completionWeight, setCompletionWeight] = useState("");
  const { toast } = useToast();
  const { addNotification } = useNotifications();
  // Use real API data instead of mock data
  const { data: pickupRequests = [], isLoading: pickupsLoading, error: pickupsError } = usePickups();
  const { data: operators = [], isLoading: operatorsLoading, error: operatorsError } = useOperators();
  
  // API mutations
  const assignPickupMutation = useAssignPickup();
  const updatePickupStatusMutation = useUpdatePickupStatus();
  const schedulePickupMutation = useSchedulePickup();
  
  // Query client for cache invalidation
  const queryClient = useQueryClient();
  
  // User update mutation
  const updateUserMutation = useMutation({
    mutationFn: async ({ userId, updates }: { userId: number; updates: any }) => {
      const token = localStorage.getItem('authToken');
      console.log('Updating user:', userId, 'with:', updates);
      
      const response = await fetch(`http://localhost:5000/api/users/${userId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(updates),
      });
      
      console.log('Response status:', response.status);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('Update failed:', errorText);
        throw new Error(`Failed to update user: ${response.status} ${errorText}`);
      }
      
      const result = await response.json();
      console.log('Update successful:', result);
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['operators'] });
      toast({
        title: "Success",
        description: "Operator location updated successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Update Error", 
        description: "There's a temporary issue with the user update API. Please use the database directly for now.",
        variant: "destructive",
      });
      console.error('Error updating operator:', error);
    },
  });

  // Function to reset daily counts (would be called at midnight in production)
  // Note: This would need to be handled on the backend in a real implementation
  const resetDailyCounts = () => {
    console.log('Daily counts reset would be handled on the backend');
    // In a real implementation, this would call an API endpoint to reset counts
  };

  // Handle operator location updates
  const handleUpdateOperatorLocation = async (operatorId: number, district: string, mukim: string) => {
    try {
      // If district changed and mukim is empty, only update district
      // If mukim is provided, update both district and mukim
      const updates: any = { district };
      if (mukim) {
        updates.mukim = mukim;
      }
      
      await updateUserMutation.mutateAsync({
        userId: operatorId,
        updates
      });
    } catch (error) {
      console.error('Failed to update operator location:', error);
    }
  };

  const handleUnifiedAction = (pickup: PickupRequest) => {
    setSelectedPickupForUnified(pickup);
    // Pre-fill with current schedule if rescheduling
    if (pickup.pickupDate) {
      const currentDate = new Date(pickup.pickupDate);
      setScheduleDate(currentDate.toISOString().split('T')[0]);
      setScheduleTime(currentDate.toTimeString().slice(0, 5)); // HH:MM format
    } else {
      setScheduleDate("");
      setScheduleTime("");
    }
    setShowUnifiedModal(true);
  };

  const handleCompletePickup = (pickup: PickupRequest) => {
    setSelectedPickupForCompletion(pickup);
    setCompletionWeight("");
    setShowCompleteModal(true);
  };

  const handleConfirmCompletion = async () => {
    if (!selectedPickupForCompletion || !completionWeight) return;
    
    try {
      await updatePickupStatusMutation.mutateAsync({
        pickupId: selectedPickupForCompletion.id,
        updates: { 
          status: 'completed',
          actualWeight: parseFloat(completionWeight)
        }
      });
      
      setShowCompleteModal(false);
      setSelectedPickupForCompletion(null);
      setCompletionWeight("");
      
      toast({
        title: "Success",
        description: `Pickup #${selectedPickupForCompletion.id} completed successfully with weight: ${completionWeight} kg`,
      });
      
      addNotification({
        title: "Pickup Completed",
        message: `Pickup #${selectedPickupForCompletion.id} has been completed with weight: ${completionWeight} kg`,
        type: "pickup_completed",
      });
      
    } catch (error) {
      console.error('Failed to complete pickup:', error);
      toast({
        title: "Error",
        description: "Failed to complete pickup. Please try again.",
        variant: "destructive",
      });
    }
  };

    const handleConfirmUnified = async () => {
    if (!selectedPickupForUnified || !scheduleDate || !selectedOperatorForUnified) return;
    
    try {
      // Combine date and time into a single timestamp
      let combinedDateTime = scheduleDate;
      if (scheduleTime) {
        combinedDateTime = `${scheduleDate}T${scheduleTime}`;
      }
      
      // First schedule the pickup
      await schedulePickupMutation.mutateAsync({
        pickupId: selectedPickupForUnified.id,
        data: { pickupDate: combinedDateTime, scheduledTime: scheduleTime }
      });
      
      // Then assign the operator
      await assignPickupMutation.mutateAsync({
        pickupId: selectedPickupForUnified.id,
        operatorId: parseInt(selectedOperatorForUnified)
      });
      
      setShowUnifiedModal(false);
      setSelectedPickupForUnified(null);
      setSelectedOperatorForUnified("");
      setScheduleDate("");
      setScheduleTime("");
      
      // Send notification about pickup scheduling/rescheduling and assignment
      const isRescheduling = selectedPickupForUnified.pickupDate;
      const operatorName = getOperatorName(parseInt(selectedOperatorForUnified), operators);
      
      // Notification for BioField staff
      addNotification({
        type: 'pickup_updated',
        title: isRescheduling ? 'Pickup Rescheduled & Reassigned' : 'Pickup Scheduled & Assigned',
        message: `Pickup #${selectedPickupForUnified.id} has been ${isRescheduling ? 'rescheduled' : 'scheduled'} for ${scheduleDate}${scheduleTime ? ` at ${scheduleTime}` : ''} and assigned to ${operatorName}`,
        data: {
          pickupId: selectedPickupForUnified.id,
          scheduledDate: scheduleDate,
          scheduledTime: scheduleTime,
          operatorId: selectedOperatorForUnified
        }
      });

      // Notification for the assigned operator
      addNotification({
        type: 'pickup_assigned',
        title: 'New Pickup Assigned',
        message: `You have been assigned pickup #${selectedPickupForUnified.id} in ${selectedPickupForUnified.mukim} for ${scheduleDate}${scheduleTime ? ` at ${scheduleTime}` : ''}`,
        data: {
          pickupId: selectedPickupForUnified.id,
          mukim: selectedPickupForUnified.mukim,
          scheduledDate: scheduleDate,
          scheduledTime: scheduleTime,
          operatorName: operatorName
        }
      });

      toast({ 
        title: "Success", 
        description: `Pickup ${isRescheduling ? 'rescheduled' : 'scheduled'} and assigned to ${operatorName}` 
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to schedule and assign pickup",
        variant: "destructive"
      });
    }
  };



    const handleMarkCompleted = async (pickupId: number) => {
    try {
      // Find the pickup
      const pickup = pickupRequests.find(p => p.id === pickupId);
      if (!pickup || !pickup.operatorId) {
        toast({ title: "Error", description: "Pickup or operator not found", variant: "destructive" });
        return;
      }

      // Find the operator
      const operator = operators.find(op => op.id === pickup.operatorId);
      if (!operator) {
        toast({ title: "Error", description: "Operator not found", variant: "destructive" });
        return;
      }

      // Update pickup status using API
      await updatePickupStatusMutation.mutateAsync({
        pickupId,
        updates: { status: 'completed' }
      });

      // Send notification about pickup completion
      addNotification({
        type: 'pickup_completed',
        title: 'Pickup Completed',
        message: `Pickup #${pickupId} has been completed by ${operator.fullName || operator.username}`,
        data: {
          pickupId,
          operatorName: operator.fullName || operator.username
        }
      });

      toast({ 
        title: "Success", 
        description: "Pickup marked as completed" 
      });
    } catch (error) {
      toast({ 
        title: "Error", 
        description: "Failed to mark pickup as completed", 
        variant: "destructive" 
      });
    }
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

  const getAmountLabel = (binSize: PickupRequest['binSize']) => {
    if (binSize === 'xl') return 'Extra Large Bin (30+ kg)';
    return BIN_SIZE_LABELS[binSize as keyof typeof BIN_SIZE_LABELS] || `${binSize} bin`;
  };

  // Enhanced filtering with search
  const filteredPickups = pickupRequests.filter(pickup => {
    const customerName = getCustomerName(pickup.customerId);
    const matchesSearch = customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         pickup.address.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         pickup.id.toString().includes(searchQuery);
    const matchesDistrict = selectedDistrict === "all" || pickup.district === selectedDistrict;
    const matchesMukim = selectedMukim === "all" || pickup.mukim === selectedMukim;
    const matchesStatus = selectedStatus === "all" || pickup.status === selectedStatus;
    return matchesSearch && matchesDistrict && matchesMukim && matchesStatus;
  });

  const availableMukims = selectedDistrict !== "all" ? MUKIMS_BY_DISTRICT[selectedDistrict as keyof typeof MUKIMS_BY_DISTRICT] || [] : [];

  // Calculate simple metrics
  const totalRequests = pickupRequests.length;
  const pendingRequests = pickupRequests.filter(r => r.status === 'pending').length;
  const inProgressRequests = pickupRequests.filter(r => r.status === 'in_progress').length;
  const completedRequests = pickupRequests.filter(r => r.status === 'completed').length;
  
  // Calculate total weight from completed pickups
  const totalWeightCollected = pickupRequests
    .filter(r => r.status === 'completed' && r.actualWeight)
    .reduce((total, pickup) => total + parseFloat(pickup.actualWeight || '0'), 0);

  return (
    <div className="space-y-6">
      {/* Simple Overview Stats */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-blue-600">Total Requests</p>
                <p className="text-2xl font-bold text-blue-900">{totalRequests}</p>
                <p className="text-xs text-blue-600 mt-1">All time</p>
              </div>
              <div className="p-2 bg-blue-200 rounded-full">
                <Calendar className="w-6 h-6 text-blue-700" />
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-gradient-to-br from-yellow-50 to-yellow-100 border-yellow-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-yellow-600">Pending</p>
                <p className="text-2xl font-bold text-yellow-700">{pendingRequests}</p>
                <p className="text-xs text-yellow-600 mt-1">Awaiting assignment</p>
              </div>
              <div className="p-2 bg-yellow-200 rounded-full">
                <Clock className="w-6 h-6 text-yellow-700" />
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-gradient-to-br from-orange-50 to-orange-100 border-orange-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-orange-600">In Progress</p>
                <p className="text-2xl font-bold text-orange-700">{inProgressRequests}</p>
                <p className="text-xs text-orange-600 mt-1">Currently active</p>
              </div>
              <div className="p-2 bg-orange-200 rounded-full">
                <Truck className="w-6 h-6 text-orange-700" />
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-green-600">Completed</p>
                <p className="text-2xl font-bold text-green-700">{completedRequests}</p>
                <p className="text-xs text-green-600 mt-1">Successfully finished</p>
              </div>
              <div className="p-2 bg-green-200 rounded-full">
                <CheckCircle className="w-6 h-6 text-green-700" />
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-purple-600">Total Weight</p>
                <p className="text-2xl font-bold text-purple-700">{totalWeightCollected.toFixed(1)} kg</p>
                <p className="text-xs text-purple-600 mt-1">Collected waste</p>
              </div>
              <div className="p-2 bg-purple-200 rounded-full">
                <BarChart3 className="w-6 h-6 text-purple-700" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

             {/* Tab Navigation */}
       <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg">
         <button
           onClick={() => setActiveTab('operations')}
           className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
             activeTab === 'operations'
               ? 'bg-white text-gray-900 shadow-sm'
               : 'text-gray-600 hover:text-gray-900'
           }`}
         >
           <Truck className="w-4 h-4 inline mr-2" />
           Operations
         </button>
         <button
           onClick={() => setActiveTab('operators')}
           className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
             activeTab === 'operators'
               ? 'bg-white text-gray-900 shadow-sm'
               : 'text-gray-600 hover:text-gray-900'
           }`}
         >
           <Users className="w-4 h-4 inline mr-2" />
           Operator Management
         </button>
       </div>

       {/* Daily Reset Button for Testing */}
       <div className="flex justify-end">
         <Button 
           variant="outline" 
           size="sm"
           onClick={resetDailyCounts}
           className="text-xs"
         >
           Reset Daily Counts (Test)
         </Button>
       </div>

      {/* Tab Content */}
      {activeTab === 'operations' && (
        <div className="space-y-6">
          {/* Enhanced Filters with Search */}
      <Card>
        <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-gray-600" />
                Search & Filters
              </CardTitle>
        </CardHeader>
        <CardContent>
              <div className="space-y-4">
                {/* Search Bar */}
                <div className="flex-1">
                  <Label htmlFor="search">Search Requests</Label>
                  <Input
                    id="search"
                    placeholder="Search by customer name, address, or request ID..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full"
                  />
                </div>
                
                {/* Filter Controls */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <Label htmlFor="district">District</Label>
              <Select value={selectedDistrict} onValueChange={(value) => { setSelectedDistrict(value); setSelectedMukim("all"); }}>
                <SelectTrigger>
                  <SelectValue placeholder="All Districts" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Districts</SelectItem>
                  {BRUNEI_DISTRICTS.map((district) => (
                    <SelectItem key={district} value={district}>
                      {district}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="mukim">Mukim</Label>
              <Select value={selectedMukim} onValueChange={setSelectedMukim} disabled={selectedDistrict === "all"}>
                <SelectTrigger>
                  <SelectValue placeholder={selectedDistrict ? "All Mukims" : "Select District First"} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Mukims</SelectItem>
                  {availableMukims.map((mukim) => (
                    <SelectItem key={mukim} value={mukim}>
                      {mukim}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="status">Status</Label>
              <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                <SelectTrigger>
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  {Object.entries(PICKUP_STATUS_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-end">
              <Button 
                variant="outline" 
                      onClick={() => { 
                        setSelectedDistrict("all"); 
                        setSelectedMukim("all"); 
                        setSelectedStatus("all");
                        setSearchQuery("");
                      }}
                className="w-full"
              >
                      Clear All
              </Button>
                  </div>
            </div>
          </div>
        </CardContent>
      </Card>

          {/* Enhanced Pickup Requests */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Truck className="w-5 h-5 text-green-600" />
            Pickup Requests ({filteredPickups.length})
                {filteredPickups.length !== totalRequests && (
                  <Badge variant="secondary" className="ml-2">
                    Filtered from {totalRequests}
                  </Badge>
                )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {filteredPickups.length === 0 ? (
            <div className="text-center py-8">
              <Truck className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">No pickup requests found</p>
                  <p className="text-sm text-gray-500 mt-1">
                    {searchQuery || selectedDistrict !== "all" || selectedStatus !== "all" 
                      ? "Try adjusting your search or filters" 
                      : "All requests have been processed"}
                  </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredPickups.map((pickup) => (
                    <div key={pickup.id} className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <span className="text-green-600 font-bold text-lg">#{pickup.id}</span>
                        <Badge className={getStatusColor(pickup.status)}>
                          {getStatusIcon(pickup.status)}
                          {PICKUP_STATUS_LABELS[pickup.status]}
                        </Badge>
                            {pickup.pickupDate && (
                              <span className="text-sm font-medium text-gray-600 bg-gray-100 px-2 py-1 rounded">
                                ⏰ {new Date(pickup.pickupDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        )}
                      </div>
                      
                      <div className="space-y-2 text-sm">
                        <div className="flex items-center gap-2">
                              <span className="font-medium text-gray-900">{getCustomerName(pickup.customerId)}</span>
                              <Badge variant="outline" className="text-xs">
                                {getAmountLabel(pickup.binSize)}
                              </Badge>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          <MapPin className="w-4 h-4 text-gray-400" />
                          <span className="font-medium">{pickup.address}</span>
                        </div>
                        
                        <div className="flex items-center gap-4 text-gray-600">
                              <span className="flex items-center gap-1">
                                <Activity className="w-3 h-3" />
                                {pickup.district} • {pickup.mukim}
                              </span>
                        </div>
                        
                        <div className="flex items-center gap-4 text-gray-500">
                               <span>📅 Pickup: {pickup.pickupDate ? new Date(pickup.pickupDate).toLocaleDateString() : "Not Set"}</span>
                               <span>🕐 Created: {new Date(pickup.createdAt).toLocaleString()}</span>
                               {pickup.operatorId && (
                                 <span className="flex items-center gap-1">
                                   <Users className="w-3 h-3" />
                                   {getOperatorName(pickup.operatorId, operators)}
                                 </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center gap-2 pt-4 border-t border-gray-100">
                    {pickup.status === 'pending' && (
                      <div className="flex items-center gap-2">
                        <Button
                          onClick={() => handleUnifiedAction(pickup)}
                          variant="outline"
                          size="sm"
                          className="bg-purple-50 border-purple-200 text-purple-700 hover:bg-purple-100"
                        >
                          <Calendar className="w-4 h-4 mr-2" />
                          Schedule & Assign
                        </Button>
                      </div>
                    )}
                    
                    {pickup.status === 'scheduled' && (
                      <div className="flex items-center gap-2">
                        <Badge className="bg-blue-100 text-blue-800 border-blue-200">
                          <Calendar className="w-4 h-4 mr-1" />
                          Scheduled for {new Date(pickup.pickupDate).toLocaleString()}
                        </Badge>
                        <Button
                          onClick={() => handleUnifiedAction(pickup)}
                          variant="outline"
                          size="sm"
                          className="bg-purple-50 border-purple-200 text-purple-700 hover:bg-purple-100"
                        >
                          <Calendar className="w-4 h-4 mr-2" />
                          {pickup.operatorId ? 'Reschedule & Reassign' : 'Reschedule & Assign'}
                        </Button>
                      </div>
                    )}
                        
                                                    {pickup.status === 'scheduled' && pickup.operatorId && (
                          <div className="flex items-center gap-2">
                            <Button
                              onClick={() => handleMarkCompleted(pickup.id)}
                              variant="outline"
                              size="sm"
                              className="bg-green-50 border-green-200 text-green-700 hover:bg-green-100"
                            >
                              <CheckCircle className="w-4 h-4 mr-2" />
                              Mark Completed
                        </Button>
                          </div>
                        )}

                        {pickup.status === 'in_progress' && (
                          <div className="flex items-center gap-2">
                            <Badge className="bg-orange-100 text-orange-800 border-orange-200">
                        <Truck className="w-4 h-4 mr-1" />
                              In Progress
                            </Badge>
                            <Button
                              onClick={() => handleMarkCompleted(pickup.id)}
                              variant="outline"
                              size="sm"
                              className="bg-green-50 border-green-200 text-green-700 hover:bg-green-100"
                            >
                              <CheckCircle className="w-4 h-4 mr-2" />
                              Mark Completed
                            </Button>
                          </div>
                        )}

                        {pickup.status === 'picked_up' && (
                          <div className="flex items-center gap-2">
                            <Badge className="bg-purple-100 text-purple-800 border-purple-200">
                        <Truck className="w-4 h-4 mr-1" />
                              Picked Up
                            </Badge>
                            <Button
                              onClick={() => handleCompletePickup(pickup)}
                              variant="outline"
                              size="sm"
                              className="bg-green-50 border-green-200 text-green-700 hover:bg-green-100"
                            >
                              <CheckCircle className="w-4 h-4 mr-2" />
                              Complete Pickup
                            </Button>
                          </div>
                        )}

                        {pickup.status === 'completed' && (
                          <div className="flex items-center gap-2">
                            <Badge className="bg-green-100 text-green-800 border-green-200">
                              <CheckCircle className="w-4 h-4 mr-1" />
                              Completed
                      </Badge>
                            {pickup.actualWeight && (
                              <div className="text-sm text-green-700 bg-green-50 px-2 py-1 rounded border border-green-200">
                                <span className="font-medium">Weight:</span> {pickup.actualWeight} kg
                              </div>
                            )}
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
      )}

      {activeTab === 'operators' && (
        <div className="space-y-6">
          

          {/* Simple Operator Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="w-5 h-5 text-blue-600" />
                Operator Status & Pickup Tracking
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {operators.map((operator) => (
                  <div key={operator.id} className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between mb-3">
                  <h3 className="font-medium text-gray-900">{operator.fullName || operator.username}</h3>
                      <Badge variant="outline" className="text-blue-600">
                        {operator.district}
                  </Badge>
                </div>
                
                    <div className="space-y-3 text-sm">
                      <div className="flex items-center justify-between">
                        <span className="text-gray-600">District:</span>
                        <span className="font-medium">{operator.district}</span>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <span className="text-gray-600">Mukims:</span>
                        <span className="font-medium text-xs">{operator.mukim || 'Not assigned'}</span>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <span className="text-gray-600">Assigned Pickups:</span>
                        <span className="font-medium text-blue-600">{pickupRequests.filter(p => p.operatorId === operator.id).length}</span>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <span className="text-gray-600">Completed:</span>
                        <span className="font-medium text-green-600">{pickupRequests.filter(p => p.operatorId === operator.id && p.status === 'completed').length}</span>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <span className="text-gray-600">Completion Rate:</span>
                        <div className="text-right">
                          <div className="font-medium text-green-600">
                            Today: 0% (placeholder)
                          </div>
                          <div className="text-xs text-gray-500">
                            Overall: {pickupRequests.filter(p => p.operatorId === operator.id).length > 0 
                              ? `${Math.round((pickupRequests.filter(p => p.operatorId === operator.id && p.status === 'completed').length / pickupRequests.filter(p => p.operatorId === operator.id).length) * 100)}%`
                              : '0%'
                            }
                          </div>
                        </div>
                      </div>
                </div>
                
                    <div className="mt-4 pt-3 border-t border-gray-100">
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="w-full"
                        onClick={() => setOperatorDetailsView(operator.id.toString())}
                      >
                    View Details
                  </Button>
                </div>
              </div>
            ))}
          </div>
              
              {/* Operator Details View */}
              {operatorDetailsView && (
                <Card className="mt-6">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="flex items-center gap-2">
                        <Users className="w-5 h-5 text-blue-600" />
                        {operators.find(op => op.id.toString() === operatorDetailsView)?.fullName || operators.find(op => op.id.toString() === operatorDetailsView)?.username} - Assigned Pickups
                      </CardTitle>
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => setOperatorDetailsView(null)}
                      >
                        Close Details
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {(() => {
                      const operator = operators.find(op => op.id.toString() === operatorDetailsView);
                      if (!operator) return null;
                      
                      const assignedPickups = pickupRequests.filter(
                        pickup => pickup.operatorId === operator.id
                      );
                      
                      return (
                        <div className="space-y-4">
                          {/* Operator Summary with Location Assignment */}
                          <div className="bg-gray-50 p-4 rounded-lg">
                            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
                              <div>
                                <span className="text-gray-600">District:</span>
                                <Select 
                                  value={operator.district || ''} 
                                  onValueChange={(district) => handleUpdateOperatorLocation(operator.id, district, '')}
                                >
                                  <SelectTrigger className="w-full mt-1">
                                    <SelectValue placeholder="Select District" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {BRUNEI_DISTRICTS.map((district) => (
                                      <SelectItem key={district} value={district}>
                                        {district}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>
                              <div>
                                <span className="text-gray-600">Mukim:</span>
                                <Select 
                                  value={operator.mukim || ''} 
                                  onValueChange={(mukim) => handleUpdateOperatorLocation(operator.id, operator.district || '', mukim)}
                                  disabled={!operator.district}
                                >
                                  <SelectTrigger className="w-full mt-1">
                                    <SelectValue placeholder={operator.district ? "Select Mukim" : "Select District First"} />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {operator.district && (MUKIMS_BY_DISTRICT[operator.district as keyof typeof MUKIMS_BY_DISTRICT] || []).map((mukim) => (
                                      <SelectItem key={mukim} value={mukim}>
                                        {mukim}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>
                              <div>
                                <span className="text-gray-600">Today's Rate:</span>
                                <p className="font-medium text-green-600">
                                  0% (placeholder)
                                </p>
                              </div>
                              <div>
                                <span className="text-gray-600">Overall Rate:</span>
                                <p className="font-medium text-blue-600">
                                  {pickupRequests.filter(p => p.operatorId === operator.id).length > 0 
                                    ? `${Math.round((pickupRequests.filter(p => p.operatorId === operator.id && p.status === 'completed').length / pickupRequests.filter(p => p.operatorId === operator.id).length) * 100)}%`
                                    : '0%'
                                  }
                                </p>
                              </div>
                            </div>
                          </div>
                          
                          {/* Assigned Pickups List */}
                          <div>
                            <h4 className="font-medium text-gray-900 mb-3">Assigned Pickups ({assignedPickups.length})</h4>
                            {assignedPickups.length === 0 ? (
                              <div className="text-center py-8 text-gray-500">
                                No pickups assigned to this operator yet.
                              </div>
                            ) : (
                              <div className="space-y-3">
                                {assignedPickups.map((pickup) => (
                                  <div key={pickup.id} className="bg-white border border-gray-200 rounded-lg p-3">
                                    <div className="flex items-center justify-between">
                                      <div className="flex-1">
                                        <div className="flex items-center gap-2 mb-1">
                                          <span className="text-green-600 font-medium">#{pickup.id}</span>
                                          <Badge className={getStatusColor(pickup.status)}>
                                            {getStatusIcon(pickup.status)}
                                            {PICKUP_STATUS_LABELS[pickup.status]}
                                          </Badge>
                                        </div>
                                        <p className="font-medium text-gray-900">{getCustomerName(pickup.customerId)}</p>
                                        <p className="text-sm text-gray-600">{pickup.address}</p>
                                        <p className="text-sm text-gray-500">
                                          {pickup.district} • {pickup.mukim}
                                        </p>
                                      </div>
                                                                             <div className="text-right text-sm text-gray-500">
                                         <p>Pickup: {pickup.pickupDate ? new Date(pickup.pickupDate).toLocaleDateString() : "Not Set"}</p>
                                         <p>Status: {PICKUP_STATUS_LABELS[pickup.status]}</p>
                                         {pickup.status === 'completed' && pickup.actualWeight && (
                                           <p className="text-green-600 font-medium">Weight: {pickup.actualWeight} kg</p>
                                         )}
                                       </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })()}
                  </CardContent>
                </Card>
              )}
        </CardContent>
      </Card>
        </div>
      )}
      
      {/* Unified Schedule & Assign Modal */}
      {showUnifiedModal && selectedPickupForUnified && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-lg mx-4">
            <h3 className="text-lg font-semibold mb-4">
              {selectedPickupForUnified?.pickupDate ? 'Reschedule & Reassign Pickup' : 'Schedule & Assign Pickup'}
            </h3>
            {selectedPickupForUnified?.pickupDate && (
              <div className="bg-blue-50 p-3 rounded-lg mb-4">
                <p className="text-sm text-blue-800">
                  <strong>Current Schedule:</strong> {new Date(selectedPickupForUnified.pickupDate).toLocaleString()}
                </p>
              </div>
            )}
            <div className="space-y-4">
              <div>
                <Label htmlFor="schedule-date">Pickup Date</Label>
                <Input
                  id="schedule-date"
                  type="date"
                  value={scheduleDate}
                  onChange={(e) => setScheduleDate(e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
                />
              </div>
              <div>
                <Label htmlFor="schedule-time">Pickup Time (Optional)</Label>
                <Input
                  id="schedule-time"
                  type="time"
                  value={scheduleTime}
                  onChange={(e) => setScheduleTime(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="operator-select">Select Operator</Label>
                <Select value={selectedOperatorForUnified} onValueChange={setSelectedOperatorForUnified}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose an operator" />
                  </SelectTrigger>
                  <SelectContent>
                    {operators.map((operator) => (
                      <SelectItem key={operator.id} value={operator.id.toString()}>
                        {operator.fullName || operator.username} ({operator.district || 'No district'})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="bg-purple-50 p-3 rounded-lg">
                <p className="text-sm text-purple-800">
                  <strong>Confirmation:</strong> This will {selectedPickupForUnified?.pickupDate ? 'reschedule' : 'schedule'} the pickup request #{selectedPickupForUnified.id} and assign it to the selected operator. The operator will be notified of this assignment.
                </p>
              </div>
              <div className="flex gap-2 pt-4">
                <Button 
                  onClick={handleConfirmUnified} 
                  className="flex-1"
                  disabled={!scheduleDate || !selectedOperatorForUnified}
                >
                  {selectedPickupForUnified?.pickupDate ? 'Confirm Reschedule & Reassign' : 'Confirm Schedule & Assign'}
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => setShowUnifiedModal(false)}
                  className="flex-1"
                >
                  Cancel
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Complete Pickup Modal */}
      {showCompleteModal && selectedPickupForCompletion && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-semibold mb-4">Complete Pickup #{selectedPickupForCompletion.id}</h3>
            <div className="space-y-4">
              <div className="bg-blue-50 p-3 rounded-lg">
                <p className="text-sm text-blue-800">
                  <strong>Pickup Details:</strong><br />
                  Customer: {getCustomerName(selectedPickupForCompletion.customerId)}<br />
                  Address: {selectedPickupForCompletion.address}<br />
                  Bin Size: {BIN_SIZE_LABELS[selectedPickupForCompletion.binSize]}
                </p>
              </div>
              <div>
                <Label htmlFor="completion-weight">Actual Weight (kg)</Label>
                <Input
                  id="completion-weight"
                  type="number"
                  placeholder="Enter the actual weight collected"
                  value={completionWeight}
                  onChange={(e) => setCompletionWeight(e.target.value)}
                  min="0"
                  step="0.1"
                  required
                />
              </div>
              <div className="flex gap-2 pt-4">
                <Button 
                  onClick={handleConfirmCompletion} 
                  className="flex-1"
                  disabled={!completionWeight}
                >
                  Complete Pickup
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => setShowCompleteModal(false)}
                  className="flex-1"
                >
                  Cancel
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
