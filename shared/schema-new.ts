import { pgTable, text, serial, integer, boolean, decimal, date, timestamp, varchar, jsonb, real, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// ============================================================================
// NEW KITAR360 SCHEMA - SIMPLIFIED FOR PILOT TESTING
// ============================================================================

// Users table with new role system
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  salt: text("salt").notNull(),
  email: text("email").unique(),
  fullName: text("full_name"),
  role: text("role").notNull().default("customer"), // customer, operator, biofield_staff, admin
  district: text("district"), // Brunei-Muara, Belait, Tutong, Temburong
  mukim: text("mukim"), // Subdistrict
  address: text("address"),
  phone: text("phone"),
  isActive: boolean("is_active").default(true),
  lastLoginAt: timestamp("last_login_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  usernameIdx: index("username_idx").on(table.username),
  emailIdx: index("email_idx").on(table.email),
  roleIdx: index("role_idx").on(table.role),
  districtIdx: index("district_idx").on(table.district),
  mukimIdx: index("mukim_idx").on(table.mukim),
  isActiveIdx: index("is_active_idx").on(table.isActive),
}));

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  role: z.enum(["customer", "operator", "biofield_staff", "admin"]).default("customer"),
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// Pickup requests table
export const pickupRequests = pgTable("pickup_requests", {
  id: serial("id").primaryKey(),
  customerId: integer("customer_id").notNull().references(() => users.id),
  operatorId: integer("operator_id").references(() => users.id), // Assigned operator
  pickupDate: timestamp("pickup_date").notNull(),
  isAsap: boolean("is_asap").default(false),
  district: text("district").notNull(),
  mukim: text("mukim").notNull(),
  address: text("address").notNull(),
  postalCode: text("postal_code"),
  binSize: text("bin_size").notNull(), // small, medium, large, xl
  specialInstructions: text("special_instructions"),
  status: text("status").notNull().default("pending"), // pending, scheduled, in_progress, completed, cancelled
  assignedAt: timestamp("assigned_at"),
  completedAt: timestamp("completed_at"),
  actualWeight: decimal("actual_weight", { precision: 5, scale: 2 }), // Set by BioField staff
  notes: text("notes"), // Operator notes
  coordinates: jsonb("coordinates"), // Store actual map coordinates {lat: number, lng: number}
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  customerIdIdx: index("pickup_customer_id_idx").on(table.customerId),
  operatorIdIdx: index("pickup_operator_id_idx").on(table.operatorId),
  statusIdx: index("pickup_status_idx").on(table.status),
  districtIdx: index("pickup_district_idx").on(table.district),
  pickupDateIdx: index("pickup_date_idx").on(table.pickupDate),
}));

export const insertPickupRequestSchema = createInsertSchema(pickupRequests).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  operatorId: true,
  assignedAt: true,
  completedAt: true,
  actualWeight: true,
  notes: true,
  estimatedWeight: true, // Remove estimatedWeight since binSize serves this purpose
}).extend({
  binSize: z.enum(["small", "medium", "large", "xl"]),
  status: z.enum(["pending", "scheduled", "in_progress", "completed", "cancelled"]).default("pending"),
  coordinates: z.object({
    lat: z.number(),
    lng: z.number()
  }).optional(),
});

export type InsertPickupRequest = z.infer<typeof insertPickupRequestSchema>;
export type PickupRequest = typeof pickupRequests.$inferSelect;

// Customer templates table for saving draft pickup configurations
export const customerTemplates = pgTable("customer_templates", {
  id: serial("id").primaryKey(),
  customerId: integer("customer_id").notNull().references(() => users.id),
  name: text("name").notNull(),
  district: text("district").notNull(),
  mukim: text("mukim").notNull(),
  address: text("address").notNull(),
  postalCode: text("postal_code"),
  binSize: text("bin_size").notNull(),
  specialInstructions: text("special_instructions"),
  mapLocation: jsonb("map_location"), // Store as JSON: {lat, lng, address, district, mukim}
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  customerIdIdx: index("template_customer_id_idx").on(table.customerId),
  nameIdx: index("template_name_idx").on(table.name),
}));

export const insertCustomerTemplateSchema = createInsertSchema(customerTemplates).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  binSize: z.enum(["small", "medium", "large", "xl"]),
  mapLocation: z.object({
    lat: z.number(),
    lng: z.number(),
    address: z.string(),
    district: z.string(),
    mukim: z.string(),
  }).optional(),
});

export type InsertCustomerTemplate = z.infer<typeof insertCustomerTemplateSchema>;
export type CustomerTemplate = typeof customerTemplates.$inferSelect;

// Subscriptions table for monthly payments
export const subscriptions = pgTable("subscriptions", {
  id: serial("id").primaryKey(),
  customerId: integer("customer_id").notNull().references(() => users.id),
  planType: text("plan_type").notNull().default("basic"), // basic, premium, enterprise
  monthlyFee: decimal("monthly_fee", { precision: 8, scale: 2 }).notNull(),
  status: text("status").notNull().default("active"), // active, suspended, cancelled, expired
  startDate: date("start_date").notNull(),
  endDate: date("end_date"),
  lastBillingDate: date("last_billing_date"),
  nextBillingDate: date("next_billing_date"),
  autoRenew: boolean("auto_renew").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  customerIdIdx: index("subscription_customer_id_idx").on(table.customerId),
  statusIdx: index("subscription_status_idx").on(table.status),
  planTypeIdx: index("subscription_plan_type_idx").on(table.planType),
}));

export const insertSubscriptionSchema = createInsertSchema(subscriptions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  planType: z.enum(["basic", "premium", "enterprise"]).default("basic"),
  status: z.enum(["active", "suspended", "cancelled", "expired"]).default("active"),
});

export type InsertSubscription = z.infer<typeof insertSubscriptionSchema>;
export type Subscription = typeof subscriptions.$inferSelect;

// Enhanced Payments table for bank transfer workflow
export const payments = pgTable("payments", {
  id: serial("id").primaryKey(),
  subscriptionId: integer("subscription_id").notNull().references(() => subscriptions.id),
  customerId: integer("customer_id").notNull().references(() => users.id),
  amount: decimal("amount", { precision: 8, scale: 2 }).notNull(),
  currency: text("currency").notNull().default("BND"),
  status: text("status").notNull().default("pending"), // pending, pending_approval, approved, rejected, completed, failed, refunded
  paymentMethod: text("payment_method").notNull().default("bank_transfer"), // bank_transfer, credit_card, etc.
  transactionId: text("transaction_id"),
  paidAt: timestamp("paid_at"),
  dueDate: date("due_date").notNull(),
  billingMonth: text("billing_month").notNull(), // e.g., "February 2024"
  reference: text("reference"), // e.g., "MON-2024-02"
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  subscriptionIdIdx: index("payment_subscription_id_idx").on(table.subscriptionId),
  customerIdIdx: index("payment_customer_id_idx").on(table.customerId),
  statusIdx: index("payment_status_idx").on(table.status),
  dueDateIdx: index("payment_due_date_idx").on(table.dueDate),
  billingMonthIdx: index("payment_billing_month_idx").on(table.billingMonth),
}));

export const insertPaymentSchema = createInsertSchema(payments).omit({
  id: true,
  createdAt: true,
  paidAt: true,
}).extend({
  status: z.enum(["pending", "pending_approval", "approved", "rejected", "completed", "failed", "refunded"]).default("pending"),
  currency: z.enum(["BND", "USD", "SGD"]).default("BND"),
  paymentMethod: z.enum(["bank_transfer", "credit_card", "cash"]).default("bank_transfer"),
});

export type InsertPayment = z.infer<typeof insertPaymentSchema>;
export type Payment = typeof payments.$inferSelect;

// Payment Submissions table for bank transfer workflow
export const paymentSubmissions = pgTable("payment_submissions", {
  id: serial("id").primaryKey(),
  paymentId: integer("payment_id").notNull().references(() => payments.id),
  customerId: integer("customer_id").notNull().references(() => users.id),
  amount: decimal("amount", { precision: 8, scale: 2 }).notNull(),
  billingMonth: text("billing_month").notNull(),
  status: text("status").notNull().default("pending_approval"), // pending_approval, approved, rejected
  bankTransferScreenshot: text("bank_transfer_screenshot"), // URL to uploaded screenshot
  reference: text("reference"), // Bank transfer reference
  submittedAt: timestamp("submitted_at").defaultNow(),
  approvedAt: timestamp("approved_at"),
  approvedBy: integer("approved_by").references(() => users.id), // BioField staff who approved
  rejectedAt: timestamp("rejected_at"),
  rejectedBy: integer("rejected_by").references(() => users.id), // BioField staff who rejected
  rejectionReason: text("rejection_reason"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  paymentIdIdx: index("submission_payment_id_idx").on(table.paymentId),
  customerIdIdx: index("submission_customer_id_idx").on(table.customerId),
  statusIdx: index("submission_status_idx").on(table.status),
  billingMonthIdx: index("submission_billing_month_idx").on(table.billingMonth),
}));

export const insertPaymentSubmissionSchema = createInsertSchema(paymentSubmissions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  approvedAt: true,
  approvedBy: true,
  rejectedAt: true,
  rejectedBy: true,
  rejectionReason: true,
}).extend({
  status: z.enum(["pending_approval", "approved", "rejected"]).default("pending_approval"),
});

export type InsertPaymentSubmission = z.infer<typeof insertPaymentSubmissionSchema>;
export type PaymentSubmission = typeof paymentSubmissions.$inferSelect;

// Monthly Bills table for tracking monthly billing
export const monthlyBills = pgTable("monthly_bills", {
  id: serial("id").primaryKey(),
  customerId: integer("customer_id").notNull().references(() => users.id),
  subscriptionId: integer("subscription_id").notNull().references(() => subscriptions.id),
  billingMonth: text("billing_month").notNull(), // e.g., "February 2024"
  amount: decimal("amount", { precision: 8, scale: 2 }).notNull(),
  dueDate: date("due_date").notNull(),
  status: text("status").notNull().default("pending"), // pending, overdue, paid, cancelled
  reference: text("reference"), // e.g., "MON-2024-02"
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  customerIdIdx: index("bill_customer_id_idx").on(table.customerId),
  subscriptionIdIdx: index("bill_subscription_id_idx").on(table.subscriptionId),
  statusIdx: index("bill_status_idx").on(table.status),
  billingMonthIdx: index("bill_billing_month_idx").on(table.billingMonth),
  dueDateIdx: index("bill_due_date_idx").on(table.dueDate),
}));

export const insertMonthlyBillSchema = createInsertSchema(monthlyBills).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  status: z.enum(["pending", "overdue", "paid", "cancelled"]).default("pending"),
});

export type InsertMonthlyBill = z.infer<typeof insertMonthlyBillSchema>;
export type MonthlyBill = typeof monthlyBills.$inferSelect;

// Operator schedules table
export const operatorSchedules = pgTable("operator_schedules", {
  id: serial("id").primaryKey(),
  operatorId: integer("operator_id").notNull().references(() => users.id),
  date: date("date").notNull(),
  startTime: text("start_time").notNull(), // HH:MM format
  endTime: text("end_time").notNull(), // HH:MM format
  district: text("district").notNull(),
  mukim: text("mukim").notNull(),
  isAvailable: boolean("is_available").default(true),
  maxPickups: integer("max_pickups").default(20),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  operatorIdIdx: index("schedule_operator_id_idx").on(table.operatorId),
  dateIdx: index("schedule_date_idx").on(table.date),
  districtIdx: index("schedule_district_idx").on(table.district),
  mukimIdx: index("schedule_mukim_idx").on(table.mukim),
}));

export const insertOperatorScheduleSchema = createInsertSchema(operatorSchedules).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertOperatorSchedule = z.infer<typeof insertOperatorScheduleSchema>;
export type OperatorSchedule = typeof operatorSchedules.$inferSelect;

// Export all schemas
export const schemas = {
  users,
  pickupRequests,
  subscriptions,
  payments,
  paymentSubmissions,
  monthlyBills,
  operatorSchedules,
};
