import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CreditCard, DollarSign, Receipt, TrendingUp, UserPlus, Calendar, Clock, AlertCircle, X, CheckCircle, Plus, Users, FileText } from "lucide-react";
import { usePayments, usePaymentSubmissions, useMonthlyBills, useApprovePaymentSubmission, useRejectPaymentSubmission, useGenerateMonthlyBills } from "@/hooks/usePayments";
import { useToast } from "@/hooks/use-toast";

// Types for BioField payments
interface CustomerSubscription {
  id: string;
  customerId: string;
  customerName: string;
  planType: 'basic' | 'premium' | 'enterprise';
  monthlyFee: number;
  status: 'active' | 'suspended' | 'cancelled';
  startDate: string;
  nextBillingDate: string;
  autoRenew: boolean;
}

interface MonthlyBill {
  id: string;
  customerId: string;
  customerName: string;
  billingMonth: string;
  amount: number;
  dueDate: string;
  status: 'pending' | 'overdue' | 'paid';
  daysUntilDue: number;
}

interface PaymentSubmission {
  id: string;
  customerId: string;
  customerName: string;
  billingMonth: string;
  amount: number;
  status: 'pending_approval' | 'approved' | 'rejected';
  submittedAt: string;
  bankTransferScreenshot: string;
  reference: string;
}

export default function BioFieldPayments() {
  const [activeTab, setActiveTab] = useState<'overview' | 'subscriptions' | 'billing' | 'payments'>('overview');
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [selectedPayment, setSelectedPayment] = useState<PaymentSubmission | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [showNewSubscriptionModal, setShowNewSubscriptionModal] = useState(false);
  const [showEditSubscriptionModal, setShowEditSubscriptionModal] = useState(false);
  const [showBillDetailsModal, setShowBillDetailsModal] = useState(false);

  // New Subscription State
  const [newSubscription, setNewSubscription] = useState({
    customerName: "",
    customerEmail: "",
    planType: "basic",
    monthlyFee: 25.00,
    startDate: new Date().toISOString().split('T')[0]
  });

  // Edit Subscription State
  const [selectedSubscription, setSelectedSubscription] = useState<CustomerSubscription | null>(null);

  // Bill Details State
  const [selectedBill, setSelectedBill] = useState<MonthlyBill | null>(null);

  // Real API calls
  const { data: payments = [], isLoading: paymentsLoading } = usePayments();
  const { data: paymentSubmissions = [], isLoading: submissionsLoading } = usePaymentSubmissions();
  const { data: monthlyBills = [], isLoading: billsLoading } = useMonthlyBills();
  
  const approvePaymentSubmission = useApprovePaymentSubmission();
  const rejectPaymentSubmission = useRejectPaymentSubmission();
  const generateMonthlyBills = useGenerateMonthlyBills();
  const { toast } = useToast();

  // Transform data to match the expected interface
  const customerSubscriptions: CustomerSubscription[] = payments.map((payment: any) => ({
    id: payment.id.toString(),
    customerId: payment.customerId.toString(),
    customerName: `Customer ${payment.customerId}`,
    planType: 'basic' as 'basic' | 'premium' | 'enterprise',
    monthlyFee: parseFloat(payment.amount.toString()),
    status: 'active' as 'active' | 'suspended' | 'cancelled',
    startDate: payment.createdAt || new Date().toISOString(),
    nextBillingDate: payment.dueDate || new Date().toISOString(),
    autoRenew: true
  }));

  const monthlyBillsData: MonthlyBill[] = monthlyBills.map((bill: any) => ({
    id: bill.id.toString(),
    customerId: bill.customerId.toString(),
    customerName: `Customer ${bill.customerId}`,
    billingMonth: bill.billingMonth,
    amount: parseFloat(bill.amount.toString()),
    dueDate: bill.dueDate,
    status: bill.status as 'pending' | 'overdue' | 'paid',
    daysUntilDue: Math.ceil((new Date(bill.dueDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))
  }));

  const paymentSubmissionsData: PaymentSubmission[] = paymentSubmissions.map((submission: any) => ({
    id: submission.id.toString(),
    customerId: submission.customerId.toString(),
    customerName: `Customer ${submission.customerId}`,
    billingMonth: submission.billingMonth,
    amount: parseFloat(submission.amount.toString()),
    status: submission.status as 'pending_approval' | 'approved' | 'rejected',
    submittedAt: submission.submittedAt,
    bankTransferScreenshot: submission.bankTransferScreenshot || '',
    reference: submission.reference || ''
  }));

  // Calculate financial metrics
  const totalMonthlyRevenue = customerSubscriptions.reduce((sum, sub) => sum + sub.monthlyFee, 0);
  const totalOutstandingBills = monthlyBillsData.filter(bill => bill.status === 'pending' || bill.status === 'overdue').reduce((sum, bill) => sum + bill.amount, 0);
  const totalCustomers = customerSubscriptions.length;
  const activeSubscriptions = customerSubscriptions.filter(sub => sub.status === 'active').length;
  const pendingPayments = paymentSubmissionsData.filter(p => p.status === 'pending_approval').length;
  const overdueBills = monthlyBillsData.filter(bill => bill.status === 'overdue').length;

  const handleGenerateMonthlyBills = async () => {
    try {
      await generateMonthlyBills.mutateAsync();
      toast({
        title: "Success",
        description: "Monthly bills generated successfully",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to generate monthly bills",
        variant: "destructive",
      });
    }
  };

  const handleSendPaymentReminders = async () => {
    // TODO: Implement payment reminder functionality
    toast({
      title: "Info",
      description: "Payment reminder functionality coming soon",
    });
  };

  const handleApprovePayment = async (paymentId: string) => {
    try {
      await approvePaymentSubmission.mutateAsync(parseInt(paymentId));
      toast({
        title: "Success",
        description: `Payment ${paymentId} approved`,
      });
      setSelectedPayment(null);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to approve payment",
        variant: "destructive",
      });
    }
  };

  const handleRejectPayment = async (paymentId: string) => {
    if (!rejectionReason.trim()) return;
    
    try {
      await rejectPaymentSubmission.mutateAsync({
        submissionId: parseInt(paymentId),
        reason: rejectionReason
      });
      toast({
        title: "Success",
        description: `Payment ${paymentId} rejected`,
      });
      setSelectedPayment(null);
      setRejectionReason("");
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to reject payment",
        variant: "destructive",
      });
    }
  };

  // Additional handler functions
  const handleAddSubscription = async () => {
    if (!newSubscription.customerName || !newSubscription.customerEmail) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    try {
      // TODO: Implement API call to create subscription
      toast({
        title: "Success",
        description: "Subscription created successfully",
      });
      setShowNewSubscriptionModal(false);
      setNewSubscription({
        customerName: "",
        customerEmail: "",
        planType: "basic",
        monthlyFee: 25.00,
        startDate: new Date().toISOString().split('T')[0]
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to create subscription",
        variant: "destructive",
      });
    }
  };

  const handleEditSubscription = (subscription: CustomerSubscription) => {
    setSelectedSubscription(subscription);
    setShowEditSubscriptionModal(true);
  };

  const handleUpdateSubscription = async () => {
    if (!selectedSubscription) return;

    try {
      // TODO: Implement API call to update subscription
      toast({
        title: "Success",
        description: "Subscription updated successfully",
      });
      setShowEditSubscriptionModal(false);
      setSelectedSubscription(null);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update subscription",
        variant: "destructive",
      });
    }
  };

  const handleViewBills = (subscription: CustomerSubscription) => {
    // Filter bills for this customer and show them
    const customerBills = monthlyBillsData.filter(bill => bill.customerId === subscription.customerId);
    if (customerBills.length > 0) {
      setActiveTab('billing');
      setSearchQuery(subscription.customerName);
    } else {
      toast({
        title: "Info",
        description: "No bills found for this customer",
      });
    }
  };

  const handleViewBillDetails = (bill: MonthlyBill) => {
    setSelectedBill(bill);
    setShowBillDetailsModal(true);
  };

  const handleSendReminder = async (bill: MonthlyBill) => {
    try {
      // TODO: Implement API call to send reminder
      toast({
        title: "Success",
        description: `Payment reminder sent to ${bill.customerName}`,
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to send reminder",
        variant: "destructive",
      });
    }
  };

  // Filter data
  const filteredSubscriptions = customerSubscriptions.filter(subscription => {
    const matchesSearch = subscription.customerName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = filterStatus === 'all' || subscription.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const filteredBills = monthlyBillsData.filter(bill => {
    const matchesSearch = bill.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         bill.billingMonth.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = filterStatus === 'all' || bill.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const filteredSubmissions = paymentSubmissionsData.filter(submission => {
    const matchesSearch = submission.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         submission.billingMonth.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         submission.reference.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = filterStatus === 'all' || submission.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  if (paymentsLoading || submissionsLoading || billsLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg">Loading payments data...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Tab Navigation */}
      <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg">
        <button
          onClick={() => setActiveTab('overview')}
          className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'overview'
              ? 'bg-white text-gray-900 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <TrendingUp className="w-4 h-4 inline mr-2" />
          Overview
        </button>
        <button
          onClick={() => setActiveTab('subscriptions')}
          className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'subscriptions'
              ? 'bg-white text-gray-900 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <Users className="w-4 h-4 inline mr-2" />
          Customer Subscriptions
        </button>
        <button
          onClick={() => setActiveTab('billing')}
          className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'billing'
              ? 'bg-white text-gray-900 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <FileText className="w-4 h-4 inline mr-2" />
          Billing & Bills
        </button>
        <button
          onClick={() => setActiveTab('payments')}
          className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'payments'
              ? 'bg-white text-gray-900 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <CreditCard className="w-4 h-4 inline mr-2" />
          Payment Review
        </button>
        <button
          onClick={() => setActiveTab('customers')}
          className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'customers'
              ? 'bg-white text-gray-900 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <UserPlus className="w-4 h-4 inline mr-2" />
          Customer Management
        </button>
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Financial Overview Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Customers</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{totalCustomers}</div>
                <p className="text-xs text-muted-foreground">
                  {activeSubscriptions} active subscriptions
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Monthly Revenue</CardTitle>
                <DollarSign className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">${totalMonthlyRevenue.toFixed(2)}</div>
                <p className="text-xs text-muted-foreground">
                  From all active subscriptions
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Outstanding Bills</CardTitle>
                <Receipt className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">${totalOutstandingBills.toFixed(2)}</div>
                <p className="text-xs text-muted-foreground">
                  {overdueBills} overdue bills
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Pending Payments</CardTitle>
                <Clock className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{pendingPayments}</div>
                <p className="text-xs text-muted-foreground">
                  Awaiting approval
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-4">
              <Button onClick={handleGenerateMonthlyBills} className="bg-blue-600 hover:bg-blue-700">
                <Calendar className="w-4 h-4 mr-2" />
                Generate Monthly Bills
              </Button>
              <Button onClick={handleSendPaymentReminders} variant="outline">
                <Clock className="w-4 h-4 mr-2" />
                Send Payment Reminders
              </Button>
              <Button onClick={() => setShowNewSubscriptionModal(true)} className="bg-green-600 hover:bg-green-700">
                <Plus className="w-4 h-4 mr-2" />
                Add New Subscription
              </Button>
            </CardContent>
          </Card>

          {/* Recent Activity */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {paymentSubmissionsData.slice(0, 5).map((submission) => (
                  <div key={submission.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div>
                      <p className="font-medium">{submission.customerName}</p>
                      <p className="text-sm text-gray-600">
                        {submission.billingMonth} - ${submission.amount.toFixed(2)}
                      </p>
                    </div>
                    <Badge className={
                      submission.status === 'approved' ? 'bg-green-100 text-green-800' :
                      submission.status === 'pending_approval' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-red-100 text-red-800'
                    }>
                      {submission.status === 'pending_approval' ? 'Pending' : submission.status}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Customer Subscriptions Tab */}
      {activeTab === 'subscriptions' && (
        <div className="space-y-6">
          {/* Search and Filters */}
          <div className="flex flex-col sm:flex-row gap-4">
            <Input
              placeholder="Search customers..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1"
            />
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="suspended">Suspended</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Subscriptions List */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Customer Subscriptions</span>
                <Button onClick={() => setShowNewSubscriptionModal(true)} size="sm">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Subscription
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {filteredSubscriptions.map((subscription) => (
                  <div key={subscription.id} className="bg-white border border-gray-200 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="font-medium text-gray-900">{subscription.customerName}</h3>
                          <Badge className={
                            subscription.status === 'active' ? 'bg-green-100 text-green-800 border-green-200' :
                            subscription.status === 'suspended' ? 'bg-yellow-100 text-yellow-800 border-yellow-200' :
                            'bg-red-100 text-red-800 border-red-200'
                          }>
                            {subscription.status}
                          </Badge>
                        </div>
                        
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-gray-600">
                          <div>
                            <span className="font-medium">Plan:</span>
                            <div className="capitalize">{subscription.planType}</div>
                          </div>
                          <div>
                            <span className="font-medium">Monthly Fee:</span>
                            <div className="font-medium text-blue-600">${subscription.monthlyFee.toFixed(2)}</div>
                          </div>
                          <div>
                            <span className="font-medium">Start Date:</span>
                            <div>{new Date(subscription.startDate).toLocaleDateString()}</div>
                          </div>
                          <div>
                            <span className="font-medium">Next Billing:</span>
                            <div>{new Date(subscription.nextBillingDate).toLocaleDateString()}</div>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2 pt-4 border-t border-gray-100">
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => handleEditSubscription(subscription)}
                      >
                        <CreditCard className="w-4 h-4 mr-2" />
                        Edit Plan
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => handleViewBills(subscription)}
                      >
                        <Calendar className="w-4 h-4 mr-2" />
                        View Bills
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Billing Tab */}
      {activeTab === 'billing' && (
        <div className="space-y-6">
          {/* Search and Filters */}
          <div className="flex flex-col sm:flex-row gap-4">
            <Input
              placeholder="Search bills..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1"
            />
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="overdue">Overdue</SelectItem>
                <SelectItem value="paid">Paid</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Bills List */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Monthly Bills</span>
                <Button onClick={handleGenerateMonthlyBills} size="sm">
                  <Calendar className="w-4 h-4 mr-2" />
                  Generate Bills
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {filteredBills.map((bill) => (
                  <div key={bill.id} className="bg-white border border-gray-200 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="font-medium text-gray-900">{bill.customerName}</h3>
                          <Badge className={
                            bill.status === 'overdue' ? 'bg-red-100 text-red-800 border-red-200' : 
                            bill.status === 'paid' ? 'bg-green-100 text-green-800 border-green-200' :
                            'bg-blue-100 text-blue-800 border-blue-200'
                          }>
                            {bill.status === 'overdue' ? 'Overdue' : bill.status === 'paid' ? 'Paid' : 'Due Soon'}
                          </Badge>
                        </div>
                        
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-gray-600">
                          <div>
                            <span className="font-medium">Billing Month:</span>
                            <div>{bill.billingMonth}</div>
                          </div>
                          <div>
                            <span className="font-medium">Amount:</span>
                            <div className="text-lg font-bold text-blue-600">${bill.amount.toFixed(2)}</div>
                          </div>
                          <div>
                            <span className="font-medium">Due Date:</span>
                            <div>{new Date(bill.dueDate).toLocaleDateString()}</div>
                          </div>
                          <div>
                            <span className="font-medium">Days Left:</span>
                            <div className={bill.daysUntilDue < 0 ? 'text-red-600 font-medium' : ''}>
                              {bill.daysUntilDue < 0 ? `${Math.abs(bill.daysUntilDue)} days overdue` : `${bill.daysUntilDue} days`}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2 pt-4 border-t border-gray-100">
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => handleSendReminder(bill)}
                      >
                        <Clock className="w-4 h-4 mr-2" />
                        Send Reminder
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => handleViewBillDetails(bill)}
                      >
                        <Receipt className="w-4 h-4 mr-2" />
                        View Details
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Payment Review Tab */}
      {activeTab === 'payments' && (
        <div className="space-y-6">
          {/* Search and Filters */}
          <div className="flex flex-col sm:flex-row gap-4">
            <Input
              placeholder="Search payments..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1"
            />
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="pending_approval">Pending Approval</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Payment Submissions List */}
          <Card>
            <CardHeader>
              <CardTitle>Payment Submissions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {filteredSubmissions.map((payment) => (
                  <div key={payment.id} className="bg-white border border-gray-200 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="font-medium text-gray-900">{payment.customerName}</h3>
                          <Badge className={
                            payment.status === 'approved' ? 'bg-green-100 text-green-800 border-green-200' :
                            payment.status === 'pending_approval' ? 'bg-yellow-100 text-yellow-800 border-yellow-200' :
                            'bg-red-100 text-red-800 border-red-200'
                          }>
                            {payment.status === 'pending_approval' ? 'Pending Approval' : payment.status}
                          </Badge>
                        </div>
                        
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-gray-600">
                          <div>
                            <span className="font-medium">Amount:</span>
                            <div className="text-lg font-bold text-green-600">${payment.amount.toFixed(2)}</div>
                          </div>
                          <div>
                            <span className="font-medium">Billing Month:</span>
                            <div>{payment.billingMonth}</div>
                          </div>
                          <div>
                            <span className="font-medium">Submitted:</span>
                            <div>{new Date(payment.submittedAt).toLocaleDateString()}</div>
                          </div>
                          <div>
                            <span className="font-medium">Reference:</span>
                            <div className="font-mono">{payment.reference}</div>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2 pt-4 border-t border-gray-100">
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => setSelectedPayment(payment)}
                      >
                        <Receipt className="w-4 h-4 mr-2" />
                        View Details
                      </Button>
                      
                      {payment.status === 'pending_approval' && (
                        <>
                          <Button 
                            size="sm"
                            className="bg-green-600 hover:bg-green-700"
                            onClick={() => handleApprovePayment(payment.id)}
                          >
                            <CheckCircle className="w-4 h-4 mr-2" />
                            Approve
                          </Button>
                          <Button 
                            size="sm"
                            variant="outline"
                            className="text-red-600 border-red-600 hover:bg-red-50"
                            onClick={() => {
                              setSelectedPayment(payment);
                              setRejectionReason("");
                            }}
                          >
                            <AlertCircle className="w-4 h-4 mr-2" />
                            Reject
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Payment Details Modal */}
      {selectedPayment && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Payment Submission Details</h3>
              <Button variant="ghost" size="icon" onClick={() => setSelectedPayment(null)}>
                <X className="w-4 h-4" />
              </Button>
            </div>
            
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="font-medium text-gray-600">Customer:</span>
                  <p className="text-gray-900">{selectedPayment.customerName}</p>
                </div>
                <div>
                  <span className="font-medium text-gray-600">Billing Month:</span>
                  <p className="text-gray-900">{selectedPayment.billingMonth}</p>
                </div>
                <div>
                  <span className="font-medium text-gray-600">Amount:</span>
                  <p className="text-lg font-bold text-green-600">${selectedPayment.amount.toFixed(2)}</p>
                </div>
                <div>
                  <span className="font-medium text-gray-600">Status:</span>
                  <Badge className={
                    selectedPayment.status === 'approved' ? 'bg-green-100 text-green-800 border-green-200' :
                    selectedPayment.status === 'pending_approval' ? 'bg-yellow-100 text-yellow-800 border-yellow-200' :
                    'bg-red-100 text-red-800 border-red-200'
                  }>
                    {selectedPayment.status === 'pending_approval' ? 'Pending Approval' : selectedPayment.status}
                  </Badge>
                </div>
                <div>
                  <span className="font-medium text-gray-600">Submitted:</span>
                  <p className="text-gray-900">{new Date(selectedPayment.submittedAt).toLocaleDateString()}</p>
                </div>
                <div>
                  <span className="font-medium text-gray-600">Reference:</span>
                  <p className="font-mono text-gray-900">{selectedPayment.reference}</p>
                </div>
              </div>
              
              {selectedPayment.bankTransferScreenshot && (
                <div>
                  <span className="font-medium text-gray-600">Bank Transfer Screenshot:</span>
                  <div className="mt-2">
                    <img 
                      src={selectedPayment.bankTransferScreenshot} 
                      alt="Bank Transfer Proof"
                      className="w-full max-w-md rounded border"
                    />
                  </div>
                </div>
              )}
              
              {selectedPayment.status === 'pending_approval' && (
                <div className="space-y-4 pt-4 border-t border-gray-200">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Rejection Reason (if rejecting):
                    </label>
                    <Input
                      type="text"
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      placeholder="Enter reason for rejection..."
                    />
                  </div>
                  
                  <div className="flex gap-2">
                    <Button 
                      onClick={() => handleApprovePayment(selectedPayment.id)}
                      className="bg-green-600 hover:bg-green-700"
                    >
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Approve Payment
                    </Button>
                    <Button 
                      onClick={() => handleRejectPayment(selectedPayment.id)}
                      disabled={!rejectionReason.trim()}
                      variant="outline"
                      className="text-red-600 border-red-600 hover:bg-red-50"
                    >
                      <AlertCircle className="w-4 h-4 mr-2" />
                      Reject Payment
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* New Subscription Modal */}
      {showNewSubscriptionModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Add New Subscription</h3>
              <Button variant="ghost" size="icon" onClick={() => setShowNewSubscriptionModal(false)}>
                <X className="w-4 h-4" />
              </Button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Customer Name</label>
                <Input
                  type="text"
                  value={newSubscription.customerName}
                  onChange={(e) => setNewSubscription({...newSubscription, customerName: e.target.value})}
                  placeholder="Enter customer name"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Customer Email</label>
                <Input
                  type="email"
                  value={newSubscription.customerEmail}
                  onChange={(e) => setNewSubscription({...newSubscription, customerEmail: e.target.value})}
                  placeholder="Enter customer email"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Plan Type</label>
                <Select value={newSubscription.planType} onValueChange={(value: 'basic' | 'premium' | 'enterprise') => setNewSubscription({...newSubscription, planType: value})}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="basic">Basic</SelectItem>
                    <SelectItem value="premium">Premium</SelectItem>
                    <SelectItem value="enterprise">Enterprise</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Monthly Fee (BND)</label>
                <Input
                  type="number"
                  step="0.01"
                  value={newSubscription.monthlyFee}
                  onChange={(e) => setNewSubscription({...newSubscription, monthlyFee: parseFloat(e.target.value)})}
                  placeholder="25.00"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Start Date</label>
                <Input
                  type="date"
                  value={newSubscription.startDate}
                  onChange={(e) => setNewSubscription({...newSubscription, startDate: e.target.value})}
                />
              </div>
              
              <div className="flex gap-2 pt-4">
                <Button onClick={handleAddSubscription} className="flex-1">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Subscription
                </Button>
                <Button variant="outline" onClick={() => setShowNewSubscriptionModal(false)} className="flex-1">
                  Cancel
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Subscription Modal */}
      {showEditSubscriptionModal && selectedSubscription && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Edit Subscription</h3>
              <Button variant="ghost" size="icon" onClick={() => setShowEditSubscriptionModal(false)}>
                <X className="w-4 h-4" />
              </Button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Customer Name</label>
                <Input
                  type="text"
                  value={selectedSubscription.customerName}
                  disabled
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Plan Type</label>
                <Select value={selectedSubscription.planType} onValueChange={(value: 'basic' | 'premium' | 'enterprise') => setSelectedSubscription({...selectedSubscription, planType: value})}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="basic">Basic</SelectItem>
                    <SelectItem value="premium">Premium</SelectItem>
                    <SelectItem value="enterprise">Enterprise</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Monthly Fee (BND)</label>
                <Input
                  type="number"
                  step="0.01"
                  value={selectedSubscription.monthlyFee}
                  onChange={(e) => setSelectedSubscription({...selectedSubscription, monthlyFee: parseFloat(e.target.value)})}
                />
              </div>
              
              <div className="flex gap-2 pt-4">
                <Button onClick={handleUpdateSubscription} className="flex-1">
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Update Subscription
                </Button>
                <Button variant="outline" onClick={() => setShowEditSubscriptionModal(false)} className="flex-1">
                  Cancel
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bill Details Modal */}
      {showBillDetailsModal && selectedBill && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Bill Details</h3>
              <Button variant="ghost" size="icon" onClick={() => setShowBillDetailsModal(false)}>
                <X className="w-4 h-4" />
              </Button>
            </div>
            
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="font-medium text-gray-600">Customer:</span>
                  <p className="text-gray-900">{selectedBill.customerName}</p>
                </div>
                <div>
                  <span className="font-medium text-gray-600">Billing Month:</span>
                  <p className="text-gray-900">{selectedBill.billingMonth}</p>
                </div>
                <div>
                  <span className="font-medium text-gray-600">Amount:</span>
                  <p className="text-lg font-bold text-blue-600">${selectedBill.amount.toFixed(2)}</p>
                </div>
                <div>
                  <span className="font-medium text-gray-600">Status:</span>
                  <Badge className={
                    selectedBill.status === 'overdue' ? 'bg-red-100 text-red-800 border-red-200' : 
                    selectedBill.status === 'paid' ? 'bg-green-100 text-green-800 border-green-200' :
                    'bg-blue-100 text-blue-800 border-blue-200'
                  }>
                    {selectedBill.status === 'overdue' ? 'Overdue' : selectedBill.status === 'paid' ? 'Paid' : 'Due Soon'}
                  </Badge>
                </div>
                <div>
                  <span className="font-medium text-gray-600">Due Date:</span>
                  <p className="text-gray-900">{new Date(selectedBill.dueDate).toLocaleDateString()}</p>
                </div>
                <div>
                  <span className="font-medium text-gray-600">Days Left:</span>
                  <p className={selectedBill.daysUntilDue < 0 ? 'text-red-600 font-medium' : ''}>
                    {selectedBill.daysUntilDue < 0 ? `${Math.abs(selectedBill.daysUntilDue)} days overdue` : `${selectedBill.daysUntilDue} days`}
                  </p>
                </div>
              </div>
              
              <div className="flex gap-2 pt-4 border-t border-gray-200">
                <Button onClick={() => handleSendReminder(selectedBill)} variant="outline">
                  <Clock className="w-4 h-4 mr-2" />
                  Send Reminder
                </Button>
                <Button variant="outline" onClick={() => setShowBillDetailsModal(false)}>
                  Close
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
