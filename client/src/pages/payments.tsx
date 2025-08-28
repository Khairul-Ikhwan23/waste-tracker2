import { useState } from "react";
import { useUser } from "@/contexts/UserContext";
import Layout from "@/components/layout/Layout";
import Header from "@/components/layout/Header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Clock, CheckCircle, Calendar, DollarSign, AlertCircle, Receipt, CreditCard, Package, Info, X, Upload } from "lucide-react";
import { usePayments, usePaymentSubmissions, useMonthlyBills, useCreatePaymentSubmission } from "@/hooks/usePayments";
import { useToast } from "@/hooks/use-toast";

// Payment Submission type
interface PaymentSubmission {
  id: string;
  billingMonth: string;
  amount: number;
  status: 'pending_approval' | 'approved' | 'rejected' | 'overdue';
  dueDate: string;
  submittedAt?: string;
  approvedAt?: string;
  approvedBy?: string;
  rejectionReason?: string;
  bankTransferScreenshot?: string;
  reference: string;
}

// Subscription type
interface Subscription {
  id: string;
  planType: 'basic' | 'premium' | 'enterprise';
  monthlyFee: number;
  status: 'active' | 'suspended' | 'cancelled';
  startDate: string;
  nextBillingDate: string;
  autoRenew: boolean;
}

// Current Month Bill type
interface CurrentMonthBill {
  id: string;
  billingMonth: string;
  amount: number;
  dueDate: string;
  status: 'pending' | 'overdue' | 'paid';
  daysUntilDue: number;
  reference: string;
}

// Real data will come from API calls

// Real data will come from API calls

export default function Payments() {
  const { currentUser } = useUser();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'subscription' | 'history'>('subscription');
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPayment, setSelectedPayment] = useState<PaymentSubmission | null>(null);
  const [showUploadForm, setShowUploadForm] = useState(false);
  const [uploadedScreenshot, setUploadedScreenshot] = useState<File | null>(null);

  // Real API calls
  const { data: payments = [], isLoading: paymentsLoading } = usePayments(currentUser?.id ? parseInt(currentUser.id) : undefined);
  const { data: paymentSubmissions = [], isLoading: submissionsLoading } = usePaymentSubmissions(currentUser?.id ? parseInt(currentUser.id) : undefined);
  const { data: monthlyBills = [], isLoading: billsLoading } = useMonthlyBills(currentUser?.id ? parseInt(currentUser.id) : undefined);
  const createPaymentSubmission = useCreatePaymentSubmission();
  const { toast } = useToast();
  
  // Get current subscription from payments
  const currentSubscription = payments.find(p => p.status === 'pending' || p.status === 'pending_approval');
  
  // Get current month bill
  const currentMonthBill = monthlyBills.find(bill => bill.status === 'pending');
  
  // Calculate days until due
  const getDaysUntilDue = (dueDate: string) => {
    const due = new Date(dueDate);
    const today = new Date();
    const diffTime = due.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  // Filter payment submissions
  const filteredPaymentSubmissions = paymentSubmissions.filter(payment => {
    return payment.billingMonth.toLowerCase().includes(searchQuery.toLowerCase()) ||
           payment.reference.toLowerCase().includes(searchQuery.toLowerCase());
  });

  const handleViewPaymentDetails = (payment: PaymentSubmission) => {
    setSelectedPayment(payment);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setUploadedScreenshot(e.target.files[0]);
    }
  };

  const handleSubmitPayment = async () => {
    if (!uploadedScreenshot) return;
    
    // Simulate API call to submit payment
    await new Promise(resolve => setTimeout(resolve, 1000));
    console.log("Payment submitted for approval");
    
    // Reset form
    setShowUploadForm(false);
    setUploadedScreenshot(null);
  };

  const closePaymentDetails = () => {
    setSelectedPayment(null);
  };

  const getStatusColor = (status: PaymentSubmission['status']) => {
    switch (status) {
      case 'approved': return 'bg-green-100 text-green-800 border-green-200';
      case 'pending_approval': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'rejected': return 'bg-red-100 text-red-800 border-red-200';
      case 'overdue': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusIcon = (status: PaymentSubmission['status']) => {
    switch (status) {
      case 'approved': return <CheckCircle className="w-4 h-4" />;
      case 'pending_approval': return <Clock className="w-4 h-4" />;
      case 'rejected': return <AlertCircle className="w-4 h-4" />;
      case 'overdue': return <AlertCircle className="w-4 h-4" />;
      default: return <Clock className="w-4 h-4" />;
    }
  };

  const getStatusText = (status: PaymentSubmission['status']) => {
    switch (status) {
      case 'approved': return 'Approved';
      case 'pending_approval': return 'Pending Approval';
      case 'rejected': return 'Rejected';
      case 'overdue': return 'Overdue';
      default: return status;
    }
  };

  const getDueStatusColor = (status: CurrentMonthBill['status']) => {
    switch (status) {
      case 'paid': return 'bg-green-100 text-green-800 border-green-200';
      case 'pending': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'overdue': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getDueStatusIcon = (status: CurrentMonthBill['status']) => {
    switch (status) {
      case 'paid': return <CheckCircle className="w-4 h-4" />;
      case 'pending': return <Clock className="w-4 h-4" />;
      case 'overdue': return <AlertCircle className="w-4 h-4" />;
      default: return <Clock className="w-4 h-4" />;
    }
  };

  return (
    <Layout 
      sidebarOpen={sidebarOpen} 
      onSidebarClose={() => setSidebarOpen(false)}
    >
      <Header 
        title="Payments"
        subtitle="Manage your monthly subscription and payment history"
        onMenuClick={() => setSidebarOpen(true)}
      />

      <main className="px-4 sm:px-6 lg:px-8 py-8">
        {/* Tab Navigation */}
        <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg mb-6">
          <button
            onClick={() => setActiveTab('subscription')}
            className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
              activeTab === 'subscription'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Calendar className="w-4 h-4 inline mr-2" />
            Current Subscription
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
              activeTab === 'history'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Receipt className="w-4 h-4 inline mr-2" />
            Payment History
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === 'subscription' && (
          <div className="space-y-6">
            {/* Current Subscription */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-green-600" />
                  Current Subscription
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="bg-white border border-gray-200 rounded-lg p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <h3 className="text-xl font-semibold text-gray-900">Premium Plan</h3>
                      <Badge className="bg-green-100 text-green-800 border-green-200">
                        Active
                      </Badge>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-gray-600">Monthly Fee</p>
                      <p className="text-2xl font-bold text-green-600">
                        ${currentSubscription ? parseFloat(currentSubscription.amount).toFixed(2) : '0.00'}
                      </p>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
                    <div>
                      <span className="font-medium text-gray-600">Start Date:</span>
                      <p className="text-gray-900">
                        {currentSubscription ? new Date(currentSubscription.createdAt).toLocaleDateString() : 'N/A'}
                      </p>
                    </div>
                    <div>
                      <span className="font-medium text-gray-600">Next Billing:</span>
                      <p className="text-gray-900">
                        {currentSubscription ? new Date(currentSubscription.dueDate).toLocaleDateString() : 'N/A'}
                      </p>
                    </div>
                    <div>
                      <span className="font-medium text-gray-600">Status:</span>
                      <p className="text-gray-900">
                        {currentSubscription ? currentSubscription.status : 'N/A'}
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Current Month Bill */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Receipt className="w-5 h-5 text-blue-600" />
                  This Month's Bill
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="bg-white border border-gray-200 rounded-lg p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <h3 className="text-xl font-semibold text-gray-900">
                        {currentMonthBill ? currentMonthBill.billingMonth : 'No Bill Available'}
                      </h3>
                      <Badge className={currentMonthBill ? getDueStatusColor(currentMonthBill.status) : 'bg-gray-100 text-gray-800 border-gray-200'}>
                        {currentMonthBill ? getDueStatusIcon(currentMonthBill.status) : <Clock className="w-4 h-4" />}
                        {currentMonthBill ? (currentMonthBill.status === 'overdue' ? 'Overdue' : 'Due Soon') : 'No Bill'}
                      </Badge>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-gray-600">Amount Due</p>
                      <p className="text-2xl font-bold text-blue-600">
                        ${currentMonthBill ? parseFloat(currentMonthBill.amount).toFixed(2) : '0.00'}
                      </p>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
                    <div>
                      <span className="font-medium text-gray-600">Due Date:</span>
                      <p className="text-gray-900">
                        {currentMonthBill ? new Date(currentMonthBill.dueDate).toLocaleDateString() : 'N/A'}
                      </p>
                    </div>
                    <div>
                      <span className="font-medium text-gray-600">Days Until Due:</span>
                      <p className="text-gray-900">
                        {currentMonthBill ? getDaysUntilDue(currentMonthBill.dueDate) : 0} days
                      </p>
                    </div>
                  </div>
                  
                  {/* Bank Transfer Upload Section */}
                  <div className="mt-6 p-4 bg-green-50 rounded-lg border border-green-200">
                    <div className="flex items-center gap-2 text-green-800 mb-4">
                      <CreditCard className="w-4 h-4" />
                      <h4 className="font-medium">Submit Bank Transfer Proof</h4>
                    </div>
                    
                    {!showUploadForm ? (
                      <div className="space-y-3">
                        <p className="text-sm text-green-700">
                          Please transfer ${currentMonthBill ? parseFloat(currentMonthBill.amount).toFixed(2) : '0.00'} to our bank account and upload the screenshot as proof of payment.
                        </p>
                        <div className="bg-white p-3 rounded border border-green-200">
                          <p className="text-xs font-mono text-gray-600">Bank: Biofield Bank</p>
                          <p className="text-xs font-mono text-gray-600">Account: 1234-5678-9012</p>
                          <p className="text-xs font-mono text-gray-600">Reference: {currentMonthBill ? currentMonthBill.reference : 'N/A'}</p>
                        </div>
                        <Button 
                          onClick={() => setShowUploadForm(true)}
                          className="bg-green-600 hover:bg-green-700"
                        >
                          <Upload className="w-4 h-4 mr-2" />
                          Upload Bank Transfer Screenshot
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-green-800 mb-2">
                            Upload Screenshot
                          </label>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleFileUpload}
                            className="w-full p-2 border border-green-300 rounded text-sm"
                          />
                        </div>
                        
                        {uploadedScreenshot && (
                          <div className="flex items-center gap-2 text-green-700">
                            <CheckCircle className="w-4 h-4" />
                            <span className="text-sm">{uploadedScreenshot.name} selected</span>
                          </div>
                        )}
                        
                        <div className="flex gap-2">
                          <Button 
                            onClick={handleSubmitPayment}
                            disabled={!uploadedScreenshot}
                            className="bg-green-600 hover:bg-green-700"
                          >
                            Submit for Approval
                          </Button>
                          <Button 
                            variant="outline"
                            onClick={() => {
                              setShowUploadForm(false);
                              setUploadedScreenshot(null);
                            }}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === 'history' && (
          <div className="space-y-6">
            {/* Search and Filters */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Receipt className="w-5 h-5 text-gray-600" />
                  Payment History
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col sm:flex-row gap-4 mb-6">
                  <div className="flex-1">
                    <Input
                      placeholder="Search payments..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full"
                    />
                  </div>
                </div>

                {/* Payments List */}
                <div className="space-y-4">
                  {filteredPaymentSubmissions.map((payment) => (
                    <div key={payment.id} className="bg-white border border-gray-200 rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <h3 className="font-medium text-gray-900">{payment.billingMonth}</h3>
                            <Badge className={getStatusColor(payment.status)}>
                              {getStatusIcon(payment.status)}
                              {getStatusText(payment.status)}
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
                          onClick={() => handleViewPaymentDetails(payment)}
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

        {/* Payment Details Modal */}
        {selectedPayment && (
          <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-lg max-w-md w-full p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">Payment Details</h3>
                <Button variant="ghost" size="icon" onClick={closePaymentDetails}>
                  <X className="w-4 h-4" />
                </Button>
              </div>
              
                             <div className="space-y-4">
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
                   <Badge className={getStatusColor(selectedPayment.status)}>
                     {getStatusIcon(selectedPayment.status)}
                     {getStatusText(selectedPayment.status)}
                   </Badge>
                 </div>
                 <div>
                   <span className="font-medium text-gray-600">Due Date:</span>
                   <p className="text-gray-900">{new Date(selectedPayment.dueDate).toLocaleDateString()}</p>
                 </div>
                 <div>
                   <span className="font-medium text-gray-600">Reference:</span>
                   <p className="font-mono text-gray-900">{selectedPayment.reference}</p>
                 </div>
                 
                 {selectedPayment.submittedAt && (
                   <div>
                     <span className="font-medium text-gray-600">Submitted At:</span>
                     <p className="text-gray-900">{new Date(selectedPayment.submittedAt).toLocaleDateString()}</p>
                   </div>
                 )}
                 
                 {selectedPayment.approvedAt && (
                   <div>
                     <span className="font-medium text-gray-600">Approved At:</span>
                     <p className="text-gray-900">{new Date(selectedPayment.approvedAt).toLocaleDateString()}</p>
                   </div>
                 )}
                 
                 {selectedPayment.approvedBy && (
                   <div>
                     <span className="font-medium text-gray-600">Approved By:</span>
                   <p className="text-gray-900">{selectedPayment.approvedBy}</p>
                   </div>
                 )}
                 
                 {selectedPayment.rejectionReason && (
                   <div>
                     <span className="font-medium text-gray-600">Rejection Reason:</span>
                     <p className="text-gray-900 text-red-600">{selectedPayment.rejectionReason}</p>
                   </div>
                 )}
                 
                 {selectedPayment.bankTransferScreenshot && (
                   <div>
                     <span className="font-medium text-gray-600">Bank Transfer Screenshot:</span>
                     <div className="mt-2">
                       <img 
                         src={selectedPayment.bankTransferScreenshot} 
                         alt="Bank Transfer Proof"
                         className="w-full max-w-xs rounded border"
                       />
                     </div>
                   </div>
                 )}
               </div>
              
              <div className="mt-6 flex justify-end">
                <Button onClick={closePaymentDetails}>Close</Button>
              </div>
            </div>
          </div>
        )}
      </main>
    </Layout>
  );
}
