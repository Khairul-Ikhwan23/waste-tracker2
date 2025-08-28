import { db, schema } from './database';
import { eq, desc, and, isNull } from 'drizzle-orm';
import type { 
  User, InsertUser, 
  Payment, InsertPayment,
  PickupRequest, InsertPickupRequest,
  Subscription, InsertSubscription,
  OperatorSchedule, InsertOperatorSchedule,
  CustomerTemplate, InsertCustomerTemplate,
  PaymentSubmission, InsertPaymentSubmission,
  MonthlyBill, InsertMonthlyBill
} from '../shared/schema-new';

export interface IStorage {
  // User operations
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: number, updates: Partial<User>): Promise<User>;
  getAllUsers(): Promise<User[]>;
  getUsersByRole(role: string): Promise<User[]>;
  
  // Payment operations
  getPayments(customerId?: number): Promise<Payment[]>;
  insertPayment(payment: InsertPayment): Promise<Payment>;
  updatePayment(id: number, updates: Partial<Payment>): Promise<Payment>;
  
  // Payment submission operations
  getPaymentSubmissions(customerId?: number): Promise<PaymentSubmission[]>;
  createPaymentSubmission(submission: InsertPaymentSubmission): Promise<PaymentSubmission>;
  updatePaymentSubmission(id: number, updates: Partial<PaymentSubmission>): Promise<PaymentSubmission>;
  approvePaymentSubmission(id: number, approvedBy: number): Promise<PaymentSubmission>;
  rejectPaymentSubmission(id: number, rejectedBy: number, reason: string): Promise<PaymentSubmission>;
  
  // Monthly billing operations
  getMonthlyBills(customerId?: number): Promise<MonthlyBill[]>;
  createMonthlyBill(bill: InsertMonthlyBill): Promise<MonthlyBill>;
  updateMonthlyBill(id: number, updates: Partial<MonthlyBill>): Promise<MonthlyBill>;
  generateMonthlyBillsForAllCustomers(): Promise<MonthlyBill[]>;
  
  // Subscription operations
  getSubscriptions(customerId?: number): Promise<Subscription[]>;
  createSubscription(subscription: InsertSubscription): Promise<Subscription>;
  updateSubscription(id: number, updates: Partial<Subscription>): Promise<Subscription>;
  
  // Pickup operations
  getPickupRequests(customerId?: number, operatorId?: number): Promise<PickupRequest[]>;
  createPickupRequest(request: InsertPickupRequest): Promise<PickupRequest>;
  updatePickupRequest(id: number, updates: Partial<PickupRequest>): Promise<PickupRequest>;
  assignPickupToOperator(pickupId: number, operatorId: number): Promise<PickupRequest>;
  completePickup(pickupId: number, actualWeight: number, notes?: string): Promise<PickupRequest>;
  
  // Operator schedule operations
  getOperatorSchedules(operatorId?: number): Promise<OperatorSchedule[]>;
  createOperatorSchedule(schedule: InsertOperatorSchedule): Promise<OperatorSchedule>;
  updateOperatorSchedule(id: number, updates: Partial<OperatorSchedule>): Promise<OperatorSchedule>;
  
  // Customer template operations
  getCustomerTemplates(customerId: number): Promise<CustomerTemplate[]>;
  createCustomerTemplate(template: InsertCustomerTemplate): Promise<CustomerTemplate>;
  updateCustomerTemplate(id: number, updates: Partial<CustomerTemplate>): Promise<CustomerTemplate>;
  deleteCustomerTemplate(id: number, customerId: number): Promise<boolean>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: number): Promise<User | undefined> {
    const result = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.id, id))
      .limit(1);
    return result[0];
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const result = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.username, username))
      .limit(1);
    return result[0];
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const result = await db
      .select(schema.users)
      .from(schema.users)
      .where(eq(schema.users.email, email))
      .limit(1);
    return result[0];
  }

  async createUser(user: InsertUser): Promise<User> {
    const [newUser] = await db
      .insert(schema.users)
      .values(user)
      .returning();
    return newUser;
  }

  async updateUser(id: number, updates: Partial<User>): Promise<User> {
    const [updatedUser] = await db
      .update(schema.users)
      .set(updates)
      .where(eq(schema.users.id, id))
      .returning();
    return updatedUser;
  }

  async getAllUsers(): Promise<User[]> {
    return await db
      .select()
      .from(schema.users)
      .orderBy(desc(schema.users.createdAt));
  }

  async getUsersByRole(role: string): Promise<User[]> {
    return await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.role, role))
      .orderBy(desc(schema.users.createdAt));
  }

  // Payment operations
  async getPayments(customerId?: number): Promise<Payment[]> {
    let query = db.select().from(schema.payments);
    
    if (customerId) {
      query = query.where(eq(schema.payments.customerId, customerId));
    }
    
    return await query.orderBy(desc(schema.payments.createdAt));
  }

  async insertPayment(payment: InsertPayment): Promise<Payment> {
    const [newPayment] = await db
      .insert(schema.payments)
      .values(payment)
      .returning();
    return newPayment;
  }

  async updatePayment(id: number, updates: Partial<Payment>): Promise<Payment> {
    const [updatedPayment] = await db
      .update(schema.payments)
      .set(updates)
      .where(eq(schema.payments.id, id))
      .returning();
    return updatedPayment;
  }

  // Payment submission operations
  async getPaymentSubmissions(customerId?: number): Promise<PaymentSubmission[]> {
    let query = db.select().from(schema.paymentSubmissions);
    
    if (customerId) {
      query = query.where(eq(schema.paymentSubmissions.customerId, customerId));
    }
    
    return await query.orderBy(desc(schema.paymentSubmissions.submittedAt));
  }

  async createPaymentSubmission(submission: InsertPaymentSubmission): Promise<PaymentSubmission> {
    const [newSubmission] = await db
      .insert(schema.paymentSubmissions)
      .values(submission)
      .returning();
    return newSubmission;
  }

  async updatePaymentSubmission(id: number, updates: Partial<PaymentSubmission>): Promise<PaymentSubmission> {
    const [updatedSubmission] = await db
      .update(schema.paymentSubmissions)
      .set(updates)
      .where(eq(schema.paymentSubmissions.id, id))
      .returning();
    return updatedSubmission;
  }

  async approvePaymentSubmission(id: number, approvedBy: number): Promise<PaymentSubmission> {
    const [approvedSubmission] = await db
      .update(schema.paymentSubmissions)
      .set({
        status: 'approved',
        approvedAt: new Date(),
        approvedBy
      })
      .where(eq(schema.paymentSubmissions.id, id))
      .returning();
    return approvedSubmission;
  }

  async rejectPaymentSubmission(id: number, rejectedBy: number, reason: string): Promise<PaymentSubmission> {
    const [rejectedSubmission] = await db
      .update(schema.paymentSubmissions)
      .set({
        status: 'rejected',
        rejectedAt: new Date(),
        rejectedBy,
        rejectionReason: reason
      })
      .where(eq(schema.paymentSubmissions.id, id))
      .returning();
    return rejectedSubmission;
  }

  // Monthly billing operations
  async getMonthlyBills(customerId?: number): Promise<MonthlyBill[]> {
    let query = db.select().from(schema.monthlyBills);
    
    if (customerId) {
      query = query.where(eq(schema.monthlyBills.customerId, customerId));
    }
    
    return await query.orderBy(desc(schema.monthlyBills.dueDate));
  }

  async createMonthlyBill(bill: InsertMonthlyBill): Promise<MonthlyBill> {
    const [newBill] = await db
      .insert(schema.monthlyBills)
      .values(bill)
      .returning();
    return newBill;
  }

  async updateMonthlyBill(id: number, updates: Partial<MonthlyBill>): Promise<MonthlyBill> {
    const [updatedBill] = await db
      .update(schema.monthlyBills)
      .set(updates)
      .where(eq(schema.monthlyBills.id, id))
      .returning();
    return updatedBill;
  }

  async generateMonthlyBillsForAllCustomers(): Promise<MonthlyBill[]> {
    // Get all active subscriptions
    const activeSubscriptions = await db
      .select()
      .from(schema.subscriptions)
      .where(eq(schema.subscriptions.status, 'active'));
    
    const currentDate = new Date();
    const billingMonth = currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    const dueDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1);
    const reference = `MON-${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`;
    
    const newBills: InsertMonthlyBill[] = activeSubscriptions.map(sub => ({
      customerId: sub.customerId,
      subscriptionId: sub.id,
      billingMonth,
      amount: sub.monthlyFee,
      dueDate: dueDate.toISOString().split('T')[0],
      status: 'pending',
      reference
    }));
    
    if (newBills.length > 0) {
      const [insertedBills] = await db
        .insert(schema.monthlyBills)
        .values(newBills)
        .returning();
      return insertedBills;
    }
    
    return [];
  }

  // Subscription operations
  async getSubscriptions(customerId?: number): Promise<Subscription[]> {
    let query = db.select().from(schema.subscriptions);
    
    if (customerId) {
      query = query.where(eq(schema.subscriptions.customerId, customerId));
    }
    
    return await query.orderBy(desc(schema.subscriptions.createdAt));
  }

  async createSubscription(subscription: InsertSubscription): Promise<Subscription> {
    const [newSubscription] = await db
      .insert(schema.subscriptions)
      .values(subscription)
      .returning();
    return newSubscription;
  }

  async updateSubscription(id: number, updates: Partial<Subscription>): Promise<Subscription> {
    const [updatedSubscription] = await db
      .update(schema.subscriptions)
      .set(updates)
      .where(eq(schema.subscriptions.id, id))
      .returning();
    return updatedSubscription;
  }

  // Pickup operations
  async getPickupRequests(customerId?: number, operatorId?: number): Promise<PickupRequest[]> {
    let query = db.select().from(schema.pickupRequests);
    
    if (customerId) {
      query = query.where(eq(schema.pickupRequests.customerId, customerId));
    }
    
    if (operatorId) {
      query = query.where(eq(schema.pickupRequests.operatorId, operatorId));
    }
    
    return await query.orderBy(desc(schema.pickupRequests.createdAt));
  }

  async createPickupRequest(request: InsertPickupRequest): Promise<PickupRequest> {
    const [newRequest] = await db
      .insert(schema.pickupRequests)
      .values(request)
      .returning();
    return newRequest;
  }

  async updatePickupRequest(id: number, updates: Partial<PickupRequest>): Promise<PickupRequest> {
    const [updatedRequest] = await db
      .update(schema.pickupRequests)
      .set(updates)
      .where(eq(schema.pickupRequests.id, id))
      .returning();
    return updatedRequest;
  }

  async assignPickupToOperator(pickupId: number, operatorId: number): Promise<PickupRequest> {
    const [assignedRequest] = await db
      .update(schema.pickupRequests)
      .set({
        operatorId,
        assignedAt: new Date(),
        status: 'scheduled'
      })
      .where(eq(schema.pickupRequests.id, pickupId))
      .returning();
    return assignedRequest;
  }

  async completePickup(pickupId: number, actualWeight: number, notes?: string): Promise<PickupRequest> {
    const [completedRequest] = await db
      .update(schema.pickupRequests)
      .set({
        actualWeight: actualWeight.toString(), // Convert to string for decimal field
        notes,
        completedAt: new Date(),
        status: 'completed'
      })
      .where(eq(schema.pickupRequests.id, pickupId))
      .returning();
    return completedRequest;
  }

  // Operator schedule operations
  async getOperatorSchedules(operatorId?: number): Promise<OperatorSchedule[]> {
    let query = db.select().from(schema.operatorSchedules);
    
    if (operatorId) {
      query = query.where(eq(schema.operatorSchedules.operatorId, operatorId));
    }
    
    return await query.orderBy(desc(schema.operatorSchedules.date));
  }

  async createOperatorSchedule(schedule: InsertOperatorSchedule): Promise<OperatorSchedule> {
    const [newSchedule] = await db
      .insert(schema.operatorSchedules)
      .values(schedule)
      .returning();
    return newSchedule;
  }

  async updateOperatorSchedule(id: number, updates: Partial<OperatorSchedule>): Promise<OperatorSchedule> {
    const [updatedSchedule] = await db
      .update(schema.operatorSchedules)
      .set(updates)
      .where(eq(schema.operatorSchedules.id, id))
      .returning();
    return updatedSchedule;
  }

  // Customer template operations
  async getCustomerTemplates(customerId: number): Promise<CustomerTemplate[]> {
    return await db
      .select()
      .from(schema.customerTemplates)
      .where(eq(schema.customerTemplates.customerId, customerId))
      .orderBy(desc(schema.customerTemplates.createdAt));
  }

  async createCustomerTemplate(template: InsertCustomerTemplate): Promise<CustomerTemplate> {
    const [newTemplate] = await db
      .insert(schema.customerTemplates)
      .values(template)
      .returning();
    return newTemplate;
  }

  async updateCustomerTemplate(id: number, updates: Partial<CustomerTemplate>): Promise<CustomerTemplate> {
    const [updatedTemplate] = await db
      .update(schema.customerTemplates)
      .set(updates)
      .where(eq(schema.customerTemplates.id, id))
      .returning();
    return updatedTemplate;
  }

  async deleteCustomerTemplate(id: number, customerId: number): Promise<boolean> {
    const result = await db
      .delete(schema.customerTemplates)
      .where(
        and(
          eq(schema.customerTemplates.id, id),
          eq(schema.customerTemplates.customerId, customerId)
        )
      );
    return result.rowCount > 0;
  }
}

export const storage = new DatabaseStorage();
