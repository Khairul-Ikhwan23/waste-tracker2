import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { 
  authenticateToken, 
  requireRole, 
  hashPassword, 
  comparePassword, 
  generateToken
} from "./auth";
import type { PickupRequest } from "../shared/schema-new";

export async function registerRoutes(app: Express): Promise<Server> {
  // Health check endpoint
  app.get('/api/health', async (req, res) => {
    try {
      res.json({ status: 'healthy', timestamp: new Date().toISOString() });
    } catch (error) {
      res.status(500).json({ error: 'Health check failed' });
    }
  });

  // Pickup Management API endpoints
  app.get('/api/pickups', authenticateToken, async (req, res) => {
    try {
      const { customerId, operatorId, status, district, mukim } = req.query;
      
      let pickupRequests = await storage.getPickupRequests();
      
      // Apply filters if provided
      if (customerId) {
        pickupRequests = pickupRequests.filter(p => p.customerId === parseInt(customerId as string));
      }
      if (operatorId) {
        pickupRequests = pickupRequests.filter(p => p.operatorId === parseInt(operatorId as string));
      }
      if (status) {
        pickupRequests = pickupRequests.filter(p => p.status === status);
      }
      if (district) {
        pickupRequests = pickupRequests.filter(p => p.district === district);
      }
      if (mukim) {
        pickupRequests = pickupRequests.filter(p => p.mukim === mukim);
      }
      
      res.json(pickupRequests);
    } catch (error) {
      console.error('Error fetching pickup requests:', error);
      res.status(500).json({ error: 'Failed to fetch pickup requests' });
    }
  });

  app.post('/api/pickups', authenticateToken, requireRole(['customer']), async (req, res) => {
    try {
      const { district, mukim, address, postalCode, binSize, estimatedWeight, specialInstructions, pickupDate, isAsap } = req.body;
      
      if (!district || !mukim || !address || !binSize || !pickupDate) {
        return res.status(400).json({ error: 'Missing required fields' });
      }
      
      const newPickupRequest = await storage.createPickupRequest({
        customerId: req.user!.id,
        district,
        mukim,
        address,
        postalCode,
        binSize,
        estimatedWeight,
        specialInstructions,
        pickupDate: new Date(pickupDate),
        isAsap: isAsap || false,
        status: 'pending'
      });
      
      res.status(201).json(newPickupRequest);
    } catch (error) {
      console.error('Error creating pickup request:', error);
      res.status(500).json({ error: 'Failed to create pickup request' });
    }
  });

  app.put('/api/pickups/:id/assign', authenticateToken, requireRole(['biofield_staff', 'admin']), async (req, res) => {
    try {
      const { id } = req.params;
      const { operatorId } = req.body;
      
      if (!operatorId) {
        return res.status(400).json({ error: 'Operator ID is required' });
      }
      
      const assignedPickup = await storage.assignPickupToOperator(parseInt(id), operatorId);
      res.json(assignedPickup);
    } catch (error) {
      console.error('Error assigning pickup to operator:', error);
      res.status(500).json({ error: 'Failed to assign pickup to operator' });
    }
  });

  app.put('/api/pickups/:id/status', authenticateToken, requireRole(['biofield_staff', 'admin', 'operator']), async (req, res) => {
    try {
      const { id } = req.params;
      const { status, notes, actualWeight } = req.body;
      
      const updates: Partial<PickupRequest> = { status };
      
      if (notes !== undefined) updates.notes = notes;
      if (actualWeight !== undefined) updates.actualWeight = actualWeight.toString();
      if (status === 'completed') {
        updates.completedAt = new Date();
      }
      
      const updatedPickup = await storage.updatePickupRequest(parseInt(id), updates);
      res.json(updatedPickup);
    } catch (error) {
      console.error('Error updating pickup status:', error);
      res.status(500).json({ error: 'Failed to update pickup status' });
    }
  });

  app.put('/api/pickup-requests/:id/schedule', authenticateToken, requireRole(['biofield_staff', 'admin']), async (req, res) => {
    try {
      const { id } = req.params;
      const { pickupDate, scheduledTime } = req.body;
      
      if (!pickupDate) {
        return res.status(400).json({ error: 'Pickup date is required' });
      }
      
      const updatedPickup = await storage.updatePickupRequest(parseInt(id), {
        pickupDate: new Date(pickupDate), // Convert string to Date object for Drizzle
        status: 'scheduled'
      });
      
      res.json(updatedPickup);
    } catch (error) {
      console.error('Error scheduling pickup:', error);
      res.status(500).json({ error: 'Failed to schedule pickup' });
    }
  });

  app.get('/api/operators', authenticateToken, requireRole(['biofield_staff', 'admin']), async (req, res) => {
    try {
      const operators = await storage.getUsersByRole('operator');
      res.json(operators);
    } catch (error) {
      console.error('Error fetching operators:', error);
      res.status(500).json({ error: 'Failed to fetch operators' });
    }
  });

  // Authentication routes (public)
  app.post('/api/auth/register', async (req, res) => {
    try {
      const { firstName, lastName, password, email, phone, role } = req.body;

      // Validate required fields
      if (!firstName || !lastName || !password || !email || !phone) {
        return res.status(400).json({ error: 'All fields are required' });
      }

      // Only allow customer and operator roles for registration
      if (role && !['customer', 'operator'].includes(role)) {
        return res.status(400).json({ error: 'Only customer and operator roles are allowed for registration' });
      }

      // Generate username from first and last name
      const username = `${firstName.toLowerCase()}_${lastName.toLowerCase()}`;
      const fullName = `${firstName} ${lastName}`;

      // Check if user already exists by email or username
      const existingUserByEmail = await storage.getUserByEmail(email);
      if (existingUserByEmail) {
        return res.status(409).json({ error: 'Email already exists' });
      }

      const existingUserByUsername = await storage.getUserByUsername(username);
      if (existingUserByUsername) {
        return res.status(409).json({ error: 'Username already exists' });
      }

      // Hash password
      const passwordHash = await hashPassword(password);
      const salt = passwordHash.split('$')[2]; // Extract salt from bcrypt hash

      // Create user
      const newUser = await storage.createUser({
        username,
        passwordHash,
        salt,
        email,
        fullName,
        role: role || 'customer',
        phone,
        isActive: true
      });

      // Generate token
      const token = generateToken(newUser.id, newUser.username, newUser.role);

      res.status(201).json({
        message: 'User registered successfully',
        user: {
          id: newUser.id,
          username: newUser.username,
          email: newUser.email,
          fullName: newUser.fullName,
          role: newUser.role,
          phone: newUser.phone
        },
        token
      });
    } catch (error) {
      console.error('Error registering user:', error);
      res.status(500).json({ error: 'Failed to register user' });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      const { email, password } = req.body;

      // Validate required fields
      if (!email || !password) {
        return res.status(400).json({ error: 'Email and password are required' });
      }

      // Find user by email
      const user = await storage.getUserByEmail(email);
      if (!user) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      // Check if user is active
      if (!user.isActive) {
        return res.status(401).json({ error: 'Account is deactivated' });
      }

      // Verify password
      const isValidPassword = await comparePassword(password, user.passwordHash);
      if (!isValidPassword) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      // Update last login
      await storage.updateUser(user.id, { lastLoginAt: new Date() });

      // Generate token
      const token = generateToken(user.id, user.username, user.role);

      console.log('🔑 Login successful for user:', {
        id: user.id,
        username: user.username,
        role: user.role
      });

      res.json({
        message: 'Login successful',
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          role: user.role,
          district: user.district,
          mukim: user.mukim,
          address: user.address,
          phone: user.phone
        },
        token
      });
    } catch (error) {
      console.error('Error logging in:', error);
      res.status(500).json({ error: 'Failed to log in' });
    }
  });

  app.get('/api/auth/me', authenticateToken, async (req, res) => {
    try {
      console.log('🔍 /api/auth/me called with user ID:', req.user!.id);
      const user = await storage.getUser(req.user!.id);
      if (!user) {
        console.log('❌ User not found for ID:', req.user!.id);
        return res.status(404).json({ error: 'User not found' });
      }

      console.log('✅ User found:', {
        id: user.id,
        username: user.username,
        role: user.role
      });

      res.json({
        id: user.id,
        username: user.username,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        district: user.district,
        mukim: user.mukim,
        address: user.address,
        phone: user.phone
      });
    } catch (error) {
      console.error('Error fetching current user:', error);
      res.status(500).json({ error: 'Failed to fetch user' });
    }
  });

  // User management endpoints
  app.get('/api/users', authenticateToken, requireRole(['admin']), async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      res.json(users);
    } catch (error) {
      console.error('Error fetching users:', error);
      res.status(500).json({ error: 'Failed to fetch users' });
    }
  });

  app.get('/api/users/:id', authenticateToken, async (req, res) => {
    try {
      const userId = parseInt(req.params.id);
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      res.json(user);
    } catch (error) {
      console.error('Error fetching user:', error);
      res.status(500).json({ error: 'Failed to fetch user' });
    }
  });

  // Update user profile (simplified version for operator location updates)
  app.put('/api/users/:id', authenticateToken, async (req, res) => {
    try {
      const userId = parseInt(req.params.id);
      const currentUserRole = req.user!.role;
      
      // Check permissions: only biofield_staff and admin can update users
      if (currentUserRole !== 'admin' && currentUserRole !== 'biofield_staff') {
        return res.status(403).json({ error: 'Insufficient permissions' });
      }

      const { district, mukim } = req.body;
      
      // For now, only support district/mukim updates for operators
      if (!district && !mukim) {
        return res.status(400).json({ error: 'No location fields provided' });
      }

      // Simple direct database update
      const updates: any = {};
      if (district) updates.district = district;
      if (mukim) updates.mukim = mukim;

      const updatedUser = await storage.updateUser(userId, updates);
      
      res.json({ 
        success: true, 
        message: 'User location updated',
        user: updatedUser 
      });
    } catch (error) {
      console.error('Error updating user location:', error);
      res.status(500).json({ error: 'Failed to update user location', details: error.message });
    }
  });

  // Pickup request endpoints
  app.get('/api/pickup-requests', authenticateToken, async (req, res) => {
    try {
      const { customerId, operatorId } = req.query;
      const userId = req.user!.id;
      const userRole = req.user!.role;

      let requests;
      if (userRole === 'customer') {
        requests = await storage.getPickupRequests(userId);
      } else if (userRole === 'operator') {
        requests = await storage.getPickupRequests(undefined, userId);
      } else if (userRole === 'biofield_staff' || userRole === 'admin') {
        requests = await storage.getPickupRequests(
          customerId ? parseInt(customerId as string) : undefined,
          operatorId ? parseInt(operatorId as string) : undefined
        );
      } else {
        return res.status(403).json({ error: 'Insufficient permissions' });
      }

      res.json(requests);
    } catch (error) {
      console.error('Error fetching pickup requests:', error);
      res.status(500).json({ error: 'Failed to fetch pickup requests' });
    }
  });

  app.post('/api/pickup-requests', authenticateToken, requireRole(['customer']), async (req, res) => {
    try {
      const { pickupDate, isAsap, district, mukim, address, postalCode, binSize, specialInstructions, coordinates } = req.body;

      // Validate required fields
      if (!pickupDate || !district || !mukim || !address || !binSize) {
        return res.status(400).json({ error: 'Missing required fields' });
      }

      const newRequest = await storage.createPickupRequest({
        customerId: req.user!.id,
        pickupDate: new Date(pickupDate), // Convert string to Date object for Drizzle
        isAsap: isAsap || false,
        district,
        mukim,
        address,
        postalCode,
        binSize,
        specialInstructions,
        coordinates, // Store the actual map coordinates
        status: 'pending'
      });

      res.status(201).json(newRequest);
    } catch (error) {
      console.error('Error creating pickup request:', error);
      res.status(500).json({ error: 'Failed to create pickup request' });
    }
  });

  // Customer template endpoints
  app.get('/api/customer-templates', authenticateToken, requireRole(['customer']), async (req, res) => {
    try {
      const templates = await storage.getCustomerTemplates(req.user!.id);
      res.json(templates);
    } catch (error) {
      console.error('Error fetching customer templates:', error);
      res.status(500).json({ error: 'Failed to fetch templates' });
    }
  });

  app.post('/api/customer-templates', authenticateToken, requireRole(['customer']), async (req, res) => {
    try {
      const { name, district, mukim, address, postalCode, binSize, specialInstructions, mapLocation } = req.body;

      // Validate required fields
      if (!name || !district || !mukim || !address || !binSize) {
        return res.status(400).json({ error: 'Missing required fields' });
      }

      const newTemplate = await storage.createCustomerTemplate({
        customerId: req.user!.id,
        name,
        district,
        mukim,
        address,
        postalCode,
        binSize,
        specialInstructions,
        mapLocation
      });

      res.status(201).json(newTemplate);
    } catch (error) {
      console.error('Error creating customer template:', error);
      res.status(500).json({ error: 'Failed to create template' });
    }
  });

  app.put('/api/customer-templates/:id', authenticateToken, requireRole(['customer']), async (req, res) => {
    try {
      const templateId = parseInt(req.params.id);
      const { name, district, mukim, address, postalCode, binSize, specialInstructions, mapLocation } = req.body;

      // Validate required fields
      if (!name || !district || !mukim || !address || !binSize) {
        return res.status(400).json({ error: 'Missing required fields' });
      }

      const updatedTemplate = await storage.updateCustomerTemplate(templateId, {
        name,
        district,
        mukim,
        address,
        postalCode,
        binSize,
        specialInstructions,
        mapLocation
      });

      res.json(updatedTemplate);
    } catch (error) {
      console.error('Error updating customer template:', error);
      res.status(500).json({ error: 'Failed to update template' });
    }
  });

  app.delete('/api/customer-templates/:id', authenticateToken, requireRole(['customer']), async (req, res) => {
    try {
      const templateId = parseInt(req.params.id);
      const deleted = await storage.deleteCustomerTemplate(templateId, req.user!.id);

      if (!deleted) {
        return res.status(404).json({ error: 'Template not found' });
      }

      res.json({ message: 'Template deleted successfully' });
    } catch (error) {
      console.error('Error deleting customer template:', error);
      res.status(500).json({ error: 'Failed to delete template' });
    }
  });

  app.put('/api/pickup-requests/:id/assign', authenticateToken, requireRole(['admin', 'biofield_staff']), async (req, res) => {
    try {
      const requestId = parseInt(req.params.id);
      const { operatorId } = req.body;

      if (!operatorId) {
        return res.status(400).json({ error: 'Operator ID is required' });
      }

      const updatedRequest = await storage.assignPickupToOperator(requestId, operatorId);
      res.json(updatedRequest);
    } catch (error) {
      console.error('Error assigning pickup request:', error);
      res.status(500).json({ error: 'Failed to assign pickup request' });
    }
  });

  app.put('/api/pickup-requests/:id/complete', authenticateToken, requireRole(['operator', 'biofield_staff']), async (req, res) => {
    try {
      const requestId = parseInt(req.params.id);
      const { actualWeight, notes } = req.body;

      if (!actualWeight) {
        return res.status(400).json({ error: 'Actual weight is required' });
      }

      const updatedRequest = await storage.completePickup(requestId, parseFloat(actualWeight), notes);
      res.json(updatedRequest);
    } catch (error) {
      console.error('Error completing pickup request:', error);
      res.status(500).json({ error: 'Failed to complete pickup request' });
    }
  });

  // Subscription endpoints
  app.get('/api/subscriptions', authenticateToken, async (req, res) => {
    try {
      const { customerId } = req.query;
      const userId = req.user!.id;
      const userRole = req.user!.role;

      let subscriptions;
      if (userRole === 'customer') {
        subscriptions = await storage.getSubscriptions(userId);
      } else if (userRole === 'admin' || userRole === 'biofield_staff') {
        subscriptions = await storage.getSubscriptions(
          customerId ? parseInt(customerId as string) : undefined
        );
      } else {
        return res.status(403).json({ error: 'Insufficient permissions' });
      }

      res.json(subscriptions);
    } catch (error) {
      console.error('Error fetching subscriptions:', error);
      res.status(500).json({ error: 'Failed to fetch subscriptions' });
    }
  });

  app.post('/api/subscriptions', authenticateToken, requireRole(['admin']), async (req, res) => {
    try {
      const { customerId, planType, monthlyFee, startDate, nextBillingDate } = req.body;

      // Validate required fields
      if (!customerId || !monthlyFee || !startDate) {
        return res.status(400).json({ error: 'Missing required fields' });
      }

      const newSubscription = await storage.createSubscription({
        customerId: parseInt(customerId),
        planType: planType || 'basic',
        monthlyFee: monthlyFee, // Keep as string, Drizzle will handle conversion
        startDate: startDate, // Keep as string, Drizzle will handle conversion
        nextBillingDate: nextBillingDate || undefined,
        status: 'active'
      });

      res.status(201).json(newSubscription);
    } catch (error) {
      console.error('Error creating subscription:', error);
      res.status(500).json({ error: 'Failed to create subscription' });
    }
  });

  // Payment endpoints
  app.get('/api/payments', authenticateToken, async (req, res) => {
    try {
      const { customerId } = req.query;
      const userId = req.user!.id;
      const userRole = req.user!.role;

      let payments;
      if (userRole === 'customer') {
        payments = await storage.getPayments(userId);
      } else if (userRole === 'admin' || userRole === 'biofield_staff') {
        payments = await storage.getPayments(
          customerId ? parseInt(customerId as string) : undefined
        );
      } else {
        return res.status(403).json({ error: 'Insufficient permissions' });
      }

      res.json(payments);
    } catch (error) {
      console.error('Error fetching payments:', error);
      res.status(500).json({ error: 'Failed to fetch payments' });
    }
  });

  app.post('/api/payments', authenticateToken, requireRole(['admin']), async (req, res) => {
    try {
      const { subscriptionId, customerId, amount, currency, dueDate } = req.body;

      // Validate required fields
      if (!subscriptionId || !customerId || !amount || !dueDate) {
        return res.status(400).json({ error: 'Missing required fields' });
      }

      const newPayment = await storage.insertPayment({
        subscriptionId: parseInt(subscriptionId),
        customerId: parseInt(customerId),
        amount: amount, // Keep as string, Drizzle will handle conversion
        currency: currency || 'BND',
        dueDate: dueDate, // Keep as string, Drizzle will handle conversion
        status: 'pending'
      });

      res.status(201).json(newPayment);
    } catch (error) {
      console.error('Error creating payment:', error);
      res.status(500).json({ error: 'Failed to create payment' });
    }
  });

  // Payment submission endpoints for bank transfer workflow
  app.get('/api/payment-submissions', authenticateToken, async (req, res) => {
    try {
      const { customerId } = req.query;
      const userId = req.user!.id;
      const userRole = req.user!.role;

      let submissions;
      if (userRole === 'customer') {
        submissions = await storage.getPaymentSubmissions(userId);
      } else if (userRole === 'biofield_staff' || userRole === 'admin') {
        submissions = await storage.getPaymentSubmissions(
          customerId ? parseInt(customerId as string) : undefined
        );
      } else {
        return res.status(403).json({ error: 'Insufficient permissions' });
      }

      res.json(submissions);
    } catch (error) {
      console.error('Error fetching payment submissions:', error);
      res.status(500).json({ error: 'Failed to fetch payment submissions' });
    }
  });

  app.post('/api/payment-submissions', authenticateToken, requireRole(['customer']), async (req, res) => {
    try {
      const { paymentId, amount, billingMonth, bankTransferScreenshot, reference } = req.body;

      // Validate required fields
      if (!paymentId || !amount || !billingMonth || !bankTransferScreenshot) {
        return res.status(400).json({ error: 'Missing required fields' });
      }

      const newSubmission = await storage.createPaymentSubmission({
        paymentId: parseInt(paymentId),
        customerId: req.user!.id,
        amount: amount,
        billingMonth,
        bankTransferScreenshot,
        reference
      });

      res.status(201).json(newSubmission);
    } catch (error) {
      console.error('Error creating payment submission:', error);
      res.status(500).json({ error: 'Failed to create payment submission' });
    }
  });

  app.put('/api/payment-submissions/:id/approve', authenticateToken, requireRole(['biofield_staff', 'admin']), async (req, res) => {
    try {
      const submissionId = parseInt(req.params.id);
      const approvedSubmission = await storage.approvePaymentSubmission(submissionId, req.user!.id);
      res.json(approvedSubmission);
    } catch (error) {
      console.error('Error approving payment submission:', error);
      res.status(500).json({ error: 'Failed to approve payment submission' });
    }
  });

  app.put('/api/payment-submissions/:id/reject', authenticateToken, requireRole(['biofield_staff', 'admin']), async (req, res) => {
    try {
      const submissionId = parseInt(req.params.id);
      const { reason } = req.body;

      if (!reason) {
        return res.status(400).json({ error: 'Rejection reason is required' });
      }

      const rejectedSubmission = await storage.rejectPaymentSubmission(submissionId, req.user!.id, reason);
      res.json(rejectedSubmission);
    } catch (error) {
      console.error('Error rejecting payment submission:', error);
      res.status(500).json({ error: 'Failed to reject payment submission' });
    }
  });

  // Monthly billing endpoints
  app.get('/api/monthly-bills', authenticateToken, async (req, res) => {
    try {
      const { customerId } = req.query;
      const userId = req.user!.id;
      const userRole = req.user!.role;

      let bills;
      if (userRole === 'customer') {
        bills = await storage.getMonthlyBills(userId);
      } else if (userRole === 'biofield_staff' || userRole === 'admin') {
        bills = await storage.getMonthlyBills(
          customerId ? parseInt(customerId as string) : undefined
        );
      } else {
        return res.status(403).json({ error: 'Insufficient permissions' });
      }

      res.json(bills);
    } catch (error) {
      console.error('Error fetching monthly bills:', error);
      res.status(500).json({ error: 'Failed to fetch monthly bills' });
    }
  });

  app.post('/api/monthly-bills/generate', authenticateToken, requireRole(['biofield_staff', 'admin']), async (req, res) => {
    try {
      const newBills = await storage.generateMonthlyBillsForAllCustomers();
      res.status(201).json({ 
        message: 'Monthly bills generated successfully',
        count: newBills.length,
        bills: newBills
      });
    } catch (error) {
      console.error('Error generating monthly bills:', error);
      res.status(500).json({ error: 'Failed to generate monthly bills' });
    }
  });

  // Operator schedule endpoints
  app.get('/api/operator-schedules', authenticateToken, requireRole(['admin', 'operator']), async (req, res) => {
    try {
      const { operatorId } = req.query;
      const userId = req.user!.id;
      const userRole = req.user!.role;

      let schedules;
      if (userRole === 'operator') {
        schedules = await storage.getOperatorSchedules(userId);
      } else if (userRole === 'admin') {
        schedules = await storage.getOperatorSchedules(
          operatorId ? parseInt(operatorId as string) : undefined
        );
      } else {
        return res.status(403).json({ error: 'Insufficient permissions' });
      }

      res.json(schedules);
    } catch (error) {
      console.error('Error fetching operator schedules:', error);
      res.status(500).json({ error: 'Failed to fetch operator schedules' });
    }
  });

  app.post('/api/operator-schedules', authenticateToken, requireRole(['admin']), async (req, res) => {
    try {
      const { operatorId, date, startTime, endTime, district, mukim } = req.body;

      // Validate required fields
      if (!operatorId || !date || !startTime || !endTime || !district || !mukim) {
        return res.status(400).json({ error: 'Missing required fields' });
      }

      const newSchedule = await storage.createOperatorSchedule({
        operatorId: parseInt(operatorId),
        date: date, // Keep as string, Drizzle will handle conversion
        startTime,
        endTime,
        district,
        mukim,
        isAvailable: true,
        maxPickups: 20
      });

      res.status(201).json(newSchedule);
    } catch (error) {
      console.error('Error creating operator schedule:', error);
      res.status(500).json({ error: 'Failed to create operator schedule' });
    }
  });

  // Create HTTP server
  const server = createServer(app);
  return server;
}
