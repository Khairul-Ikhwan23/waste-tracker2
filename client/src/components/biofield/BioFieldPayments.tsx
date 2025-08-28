import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CreditCard, DollarSign, Receipt, TrendingUp, UserPlus, Calendar, Clock, AlertCircle, X, CheckCircle } from "lucide-react";

// Types for BioField payments
interface CustomerSubscription {
  id: string;
  customerId: string;
  customerName: string;
  planType: 'basic' | 'premium' | 'enterprise';
  monthlyFee: number;
  status: 'active' | 'suspended' | 'cancelled' | 'expired';
  startDate: string;
  nextBillingDate: string;
  autoRenew: boolean;
  lastPaymentDate: string;
  lastPaymentAmount: number;
  totalRevenue: number;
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

// Mock data
const mockCustomerSubscriptions: CustomerSubscription[] = [
  {
    id: "sub_001",
    customerId: "cust_001",
    customerName: "Ahmad Hassan",
    planType: "premium",
    monthlyFee: 99.99,
    status: "active",
    startDate: "2023-11-01",
    nextBillingDate: "2024-02-01",
    autoRenew: true,
    lastPaymentDate: "2024-01-01",
    lastPaymentAmount: 99.99,
    totalRevenue: 299.97
  },
  {
    id: "sub_002",
    customerId: "cust_002",
    customerName: "Siti Aminah",
    planType: "basic",
    monthlyFee: 49.99,
    status: "active",
    startDate: "2023-12-01",
    nextBillingDate: "2024-02-01",
    autoRenew: true,
    lastPaymentDate: "2024-01-01",
    lastPaymentAmount: 49.99,
    totalRevenue: 99.98
  },
  {
    id: "sub_003",
    customerId: "cust_003",
    customerName: "Mohammed Ali",
    planType: "enterprise",
    monthlyFee: 199.99,
    status: "active",
    startDate: "2023-10-01",
    nextBillingDate: "2024-02-01",
    autoRenew: true,
    lastPaymentDate: "2024-01-01",
    lastPaymentAmount: 199.99,
    totalRevenue: 799.96
  }
];

const mockMonthlyBills: MonthlyBill[] = [
  {
    id: "bill_001",
    customerId: "cust_001",
    customerName: "Ahmad Hassan",
    billingMonth: "February 2024",
    amount: 99.99,
    dueDate: "2024-02-01",
    status: "pending",
    daysUntilDue: 5
  },
  {
    id: "bill_002",
    customerId: "cust_002",
    customerName: "Siti Aminah",
    billingMonth: "February 2024",
    amount: 49.99,
    dueDate: "2024-02-01",
    status: "pending",
    daysUntilDue: 5
  },
  {
    id: "bill_003",
    customerId: "cust_003",
    customerName: "Mohammed Ali",
    billingMonth: "February 2024",
    amount: 199.99,
    dueDate: "2024-02-01",
    status: "pending",
    daysUntilDue: 5
  }
];

const mockPaymentSubmissions: PaymentSubmission[] = [
  {
    id: "pay_001",
    customerId: "cust_001",
    customerName: "Ahmad Hassan",
    billingMonth: "February 2024",
    amount: 99.99,
    status: "pending_approval",
    submittedAt: "2024-02-01T10:00:00Z",
    bankTransferScreenshot: "/screenshots/ahmad-feb-2024.jpg",
    reference: "MON-2024-02"
  },
  {
    id: "pay_002",
    customerId: "cust_002",
    customerName: "Siti Aminah",
    billingMonth: "February 2024",
    amount: 49.99,
    status: "pending_approval",
    submittedAt: "2024-02-01T09:15:00Z",
    bankTransferScreenshot: "/screenshots/siti-feb-2024.jpg",
    reference: "MON-2024-02"
  },
  {
    id: "pay_003",
    customerId: "cust_003",
    customerName: "Mohammed Ali",
    billingMonth: "February 2024",
    amount: 199.99,
    status: "approved",
    submittedAt: "2024-02-01T08:45:00Z",
    bankTransferScreenshot: "/screenshots/mohammed-feb-2024.jpg",
    reference: "MON-2024-02"
  }
];

export default function BioFieldPayments() {
  const [activeTab, setActiveTab] = useState<'overview' | 'subscriptions' | 'bills' | 'payments'>('overview');
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [filterPlanType, setFilterPlanType] = useState<string>("all");
  const [selectedPayment, setSelectedPayment] = useState<PaymentSubmission | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");

  const handleGenerateMonthlyBills = async () => {
    // Simulate API call to generate monthly bills for all customers
    await new Promise(resolve => setTimeout(resolve, 1000));
    console.log("Monthly bills generated successfully");
  };

  const handleSendPaymentReminders = async () => {
    // Simulate API call to send payment reminders
    await new Promise(resolve => setTimeout(resolve, 500));
    console.log("Payment reminders sent successfully");
  };

  const handleApprovePayment = async (paymentId: string) => {
    // Simulate API call to approve payment
    await new Promise(resolve => setTimeout(resolve, 500));
    console.log(`Payment ${paymentId} approved`);
    setSelectedPayment(null);
  };

  const handleRejectPayment = async (paymentId: string) => {
    if (!rejectionReason.trim()) return;
    
    // Simulate API call to reject payment
    await new Promise(resolve => setTimeout(resolve, 500));
    console.log(`Payment ${paymentId} rejected: ${rejectionReason}`);
    setSelectedPayment(null);
    setRejectionReason("");
  };

  const handleViewPayment = (payment: PaymentSubmission) => {
    setSelectedPayment(payment);
  };

  // Calculate financial metrics
  const totalMonthlyRevenue = mockCustomerSubscriptions.reduce((sum, sub) => sum + sub.monthlyFee, 0);
  const totalOutstandingBills = mockMonthlyBills.reduce((sum, bill) => sum + bill.amount, 0);
  const totalCustomers = mockCustomerSubscriptions.length;
  const activeSubscriptions = mockCustomerSubscriptions.filter(sub => sub.status === 'active').length;

  // Filter subscriptions
  const filteredSubscriptions = mockCustomerSubscriptions.filter(subscription => {
    const matchesSearch = subscription.customerName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = filterStatus === 'all' || subscription.status === filterStatus;
    const matchesPlanType = filterPlanType === 'all' || subscription.planType === filterPlanType;
    return matchesSearch && matchesStatus && matchesPlanType;
  });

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
          <DollarSign className="w-4 h-4 inline mr-2" />
          Financial Overview
        </button>
        <button
          onClick={() => setActiveTab('subscriptions')}
          className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'subscriptions'
              ? 'bg-white text-gray-900 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <CreditCard className="w-4 h-4 inline mr-2" />
          Customer Subscriptions
        </button>
        <button
          onClick={() => setActiveTab('bills')}
          className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'bills'
              ? 'bg-white text-gray-900 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <Receipt className="w-4 h-4 inline mr-2" />
          Monthly Bills
        </button>
        <button
          onClick={() => setActiveTab('payments')}
          className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'payments'
              ? 'bg-white text-gray-900 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <TrendingUp className="w-4 h-4 inline mr-2" />
          Payment Submissions
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Financial Overview */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <DollarSign className="w-5 h-5 text-green-600" />
                  <div>
                    <p className="text-sm text-gray-600">Monthly Revenue</p>
                    <p className="text-xl font-bold text-green-600">${totalMonthlyRevenue.toFixed(2)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <Receipt className="w-5 h-5 text-blue-600" />
                  <div>
                    <p className="text-sm text-gray-600">Outstanding Bills</p>
                    <p className="text-xl font-bold text-blue-600">${totalOutstandingBills.toFixed(2)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <UserPlus className="w-5 h-5 text-purple-600" />
                  <div>
                    <p className="text-sm text-gray-600">Total Customers</p>
                    <p className="text-xl font-bold text-purple-600">{totalCustomers}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-orange-600" />
                  <div>
                    <p className="text-sm text-gray-600">Active Subscriptions</p>
                    <p className="text-xl font-bold text-orange-600">{activeSubscriptions}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3">
            <Button onClick={handleGenerateMonthlyBills} className="bg-blue-600 hover:bg-blue-700">
              <Calendar className="w-4 h-4 mr-2" />
              Generate Monthly Bills
            </Button>
            <Button onClick={handleSendPaymentReminders} variant="outline">
              <Clock className="w-4 h-4 mr-2" />
              Send Payment Reminders
            </Button>
          </div>
        </div>
      )}

      {activeTab === 'subscriptions' && (
        <div className="space-y-6">
          {/* Customer Subscriptions */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-green-600" />
                Customer Subscriptions
              </CardTitle>
            </CardHeader>
            <CardContent>
              {/* Filters */}
              <div className="flex flex-col sm:flex-row gap-4 mb-6">
                <div className="flex-1">
                  <Input
                    placeholder="Search customers..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full"
                  />
                </div>
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger className="w-full sm:w-40">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="suspended">Suspended</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                    <SelectItem value="expired">Expired</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={filterPlanType} onValueChange={setFilterPlanType}>
                  <SelectTrigger className="w-full sm:w-40">
                    <SelectValue placeholder="Plan Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Plans</SelectItem>
                    <SelectItem value="basic">Basic</SelectItem>
                    <SelectItem value="premium">Premium</SelectItem>
                    <SelectItem value="enterprise">Enterprise</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Subscriptions List */}
              <div className="space-y-4">
                {filteredSubscriptions.map((subscription) => (
                  <div key={subscription.id} className="bg-white border border-gray-200 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="font-medium text-gray-900">{subscription.customerName}</h3>
                          <Badge className="bg-green-100 text-green-800 border-green-200 capitalize">
                            {subscription.planType}
                          </Badge>
                          <Badge className={subscription.status === 'active' ? 'bg-green-100 text-green-800 border-green-200' : 'bg-gray-100 text-gray-800 border-gray-200'}>
                            {subscription.status}
                          </Badge>
                        </div>
                        
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-gray-600">
                          <div>
                            <span className="font-medium">Monthly Fee:</span>
                            <div className="text-lg font-bold text-green-600">${subscription.monthlyFee.toFixed(2)}</div>
                          </div>
                          <div>
                            <span className="font-medium">Next Billing:</span>
                            <div>{new Date(subscription.nextBillingDate).toLocaleDateString()}</div>
                          </div>
                          <div>
                            <span className="font-medium">Last Payment:</span>
                            <div>{new Date(subscription.lastPaymentDate).toLocaleDateString()}</div>
                          </div>
                          <div>
                            <span className="font-medium">Total Revenue:</span>
                            <div className="font-medium">${subscription.totalRevenue.toFixed(2)}</div>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2 pt-4 border-t border-gray-100">
                      <Button variant="outline" size="sm">
                        <CreditCard className="w-4 h-4 mr-2" />
                        View Details
                      </Button>
                      <Button variant="outline" size="sm">
                        <Calendar className="w-4 h-4 mr-2" />
                        Modify Plan
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === 'bills' && (
        <div className="space-y-6">
          {/* Monthly Bills */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-blue-600" />
                This Month's Bills
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {mockMonthlyBills.map((bill) => (
                  <div key={bill.id} className="bg-white border border-gray-200 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="font-medium text-gray-900">{bill.customerName}</h3>
                          <Badge className={bill.status === 'overdue' ? 'bg-red-100 text-red-800 border-red-200' : 'bg-blue-100 text-blue-800 border-blue-200'}>
                            {bill.status === 'overdue' ? 'Overdue' : 'Due Soon'}
                          </Badge>
                        </div>
                        
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm text-gray-600">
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
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2 pt-4 border-t border-gray-100">
                      <Button variant="outline" size="sm">
                        <Clock className="w-4 h-4 mr-2" />
                        Send Reminder
                      </Button>
                      <Button variant="outline" size="sm">
                        <Receipt className="w-4 h-4 mr-2" />
                        View Invoice
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === 'payments' && (
        <div className="space-y-6">
          {/* Payment Submissions */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-green-600" />
                Payment Submissions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {mockPaymentSubmissions.map((payment) => (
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
                        
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm text-gray-600">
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
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2 pt-4 border-t border-gray-100">
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => handleViewPayment(payment)}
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
                            onClick={() => handleViewPayment(payment)}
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
              
              {selectedPayment.status === 'pending_approval' && (
                <div className="space-y-4 pt-4 border-t border-gray-200">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Rejection Reason (if rejecting):
                    </label>
                    <input
                      type="text"
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      placeholder="Enter reason for rejection..."
                      className="w-full p-2 border border-gray-300 rounded"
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
    </div>
  );
}
