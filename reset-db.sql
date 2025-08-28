-- ============================================================================
-- KITAR360 DATABASE COMPLETE RESET & METRICS SETUP SCRIPT
-- This script will completely wipe the database and recreate with metrics tracking
-- ============================================================================

-- Note: Connection termination is handled by the application layer
-- This prevents issues with active connections during reset

-- Drop ALL existing tables (nuclear option)
-- Drop tables in correct order due to foreign key constraints
DROP TABLE IF EXISTS 
  operator_metrics CASCADE,
  customer_analytics CASCADE,
  system_analytics CASCADE,
  route_analytics CASCADE,
  payment_submissions CASCADE,
  monthly_bills CASCADE,
  operator_schedules CASCADE,
  payments CASCADE,
  subscriptions CASCADE,
  customer_templates CASCADE,
  pickup_requests CASCADE,
  users CASCADE;

-- Drop any remaining tables that might exist
DROP TABLE IF EXISTS companies CASCADE;
DROP TABLE IF EXISTS user_company_subscriptions CASCADE;

-- Create users table with enhanced tracking
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  email TEXT UNIQUE,
  full_name TEXT,
  role TEXT NOT NULL DEFAULT 'customer',
  district TEXT,
  mukim TEXT,
  address TEXT,
  phone TEXT,
  is_active BOOLEAN DEFAULT true,
  last_login_at TIMESTAMP,
  total_logins INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Create pickup_requests table with metrics
CREATE TABLE pickup_requests (
  id SERIAL PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES users(id),
  operator_id INTEGER REFERENCES users(id),
  pickup_date TIMESTAMP NOT NULL,
  is_asap BOOLEAN DEFAULT false,
  district TEXT NOT NULL,
  mukim TEXT NOT NULL,
  address TEXT NOT NULL,
  postal_code TEXT,
  bin_size TEXT NOT NULL,
  special_instructions TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  assigned_at TIMESTAMP,
  completed_at TIMESTAMP,
  actual_weight DECIMAL(5,2),
  notes TEXT,
  coordinates JSONB, -- Store actual map coordinates {lat: number, lng: number}
  -- Metrics fields
  time_to_assign INTERVAL, -- Time from creation to assignment
  time_to_complete INTERVAL, -- Time from assignment to completion
  customer_satisfaction_rating INTEGER CHECK (customer_satisfaction_rating >= 1 AND customer_satisfaction_rating <= 5),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Create subscriptions table
CREATE TABLE subscriptions (
  id SERIAL PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES users(id),
  plan_type TEXT NOT NULL DEFAULT 'basic',
  monthly_fee DECIMAL(8,2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  start_date DATE NOT NULL,
  end_date DATE,
  last_billing_date DATE,
  next_billing_date DATE,
  auto_renew BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Create customer_templates table for saving draft pickup configurations
CREATE TABLE customer_templates (
  id SERIAL PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES users(id),
  name TEXT NOT NULL,
  district TEXT NOT NULL,
  mukim TEXT NOT NULL,
  address TEXT NOT NULL,
  postal_code TEXT,
  bin_size TEXT NOT NULL,
  special_instructions TEXT,
  map_location JSONB, -- Store as JSON: {lat, lng, address, district, mukim}
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Create enhanced payments table for bank transfer workflow
CREATE TABLE payments (
  id SERIAL PRIMARY KEY,
  subscription_id INTEGER NOT NULL REFERENCES subscriptions(id),
  customer_id INTEGER NOT NULL REFERENCES users(id),
  amount DECIMAL(8,2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'BND',
  status TEXT NOT NULL DEFAULT 'pending', -- pending, pending_approval, approved, rejected, completed, failed, refunded
  payment_method TEXT NOT NULL DEFAULT 'bank_transfer', -- bank_transfer, credit_card, etc.
  transaction_id TEXT,
  paid_at TIMESTAMP,
  due_date DATE NOT NULL,
  billing_month TEXT NOT NULL, -- e.g., "February 2024"
  reference TEXT, -- e.g., "MON-2024-02"
  created_at TIMESTAMP DEFAULT NOW()
);

-- Create payment submissions table for bank transfer workflow
CREATE TABLE payment_submissions (
  id SERIAL PRIMARY KEY,
  payment_id INTEGER NOT NULL REFERENCES payments(id),
  customer_id INTEGER NOT NULL REFERENCES users(id),
  amount DECIMAL(8,2) NOT NULL,
  billing_month TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending_approval', -- pending_approval, approved, rejected
  bank_transfer_screenshot TEXT, -- URL to uploaded screenshot
  reference TEXT, -- Bank transfer reference
  submitted_at TIMESTAMP DEFAULT NOW(),
  approved_at TIMESTAMP,
  approved_by INTEGER REFERENCES users(id), -- BioField staff who approved
  rejected_at TIMESTAMP,
  rejected_by INTEGER REFERENCES users(id), -- BioField staff who rejected
  rejection_reason TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Create monthly bills table for tracking monthly billing
CREATE TABLE monthly_bills (
  id SERIAL PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES users(id),
  subscription_id INTEGER NOT NULL REFERENCES subscriptions(id),
  billing_month TEXT NOT NULL, -- e.g., "February 2024"
  amount DECIMAL(8,2) NOT NULL,
  due_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending', -- pending, overdue, paid, cancelled
  reference TEXT, -- e.g., "MON-2024-02"
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Create operator_schedules table
CREATE TABLE operator_schedules (
  id SERIAL PRIMARY KEY,
  operator_id INTEGER NOT NULL REFERENCES users(id),
  date DATE NOT NULL,
  start_time TEXT NOT NULL, -- HH:MM format
  end_time TEXT NOT NULL, -- HH:MM format
  district TEXT NOT NULL,
  mukim TEXT NOT NULL,
  is_available BOOLEAN DEFAULT true,
  max_pickups INTEGER DEFAULT 20,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- ============================================================================
-- NEW METRICS & ANALYTICS TABLES FOR FUTURE DATA COLLECTION
-- ============================================================================

-- Operator performance metrics
CREATE TABLE operator_metrics (
  id SERIAL PRIMARY KEY,
  operator_id INTEGER NOT NULL REFERENCES users(id),
  date DATE NOT NULL,
  -- Daily metrics
  pickups_assigned INTEGER DEFAULT 0,
  pickups_completed INTEGER DEFAULT 0,
  pickups_cancelled INTEGER DEFAULT 0,
  total_distance_km DECIMAL(8,2) DEFAULT 0,
  total_time_hours DECIMAL(4,2) DEFAULT 0,
  -- Performance metrics
  average_completion_time INTERVAL,
  customer_satisfaction_avg DECIMAL(3,2),
  efficiency_score DECIMAL(5,2), -- 0-100 score
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(operator_id, date)
);

-- Customer behavior analytics
CREATE TABLE customer_analytics (
  id SERIAL PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES users(id),
  month_year TEXT NOT NULL, -- Format: '2025-08'
  -- Monthly metrics
  total_pickups INTEGER DEFAULT 0,
  total_weight DECIMAL(8,2) DEFAULT 0,
  average_pickup_frequency DECIMAL(4,2), -- Days between pickups
  preferred_bin_size TEXT,
  preferred_pickup_time TEXT,
  -- Payment metrics
  on_time_payments INTEGER DEFAULT 0,
  late_payments INTEGER DEFAULT 0,
  total_amount_paid DECIMAL(10,2) DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(customer_id, month_year)
);

-- System-wide analytics
CREATE TABLE system_analytics (
  id SERIAL PRIMARY KEY,
  date DATE NOT NULL UNIQUE,
  -- Daily system metrics
  total_pickups_created INTEGER DEFAULT 0,
  total_pickups_completed INTEGER DEFAULT 0,
  total_pickups_cancelled INTEGER DEFAULT 0,
  total_revenue DECIMAL(10,2) DEFAULT 0,
  active_customers INTEGER DEFAULT 0,
  active_operators INTEGER DEFAULT 0,
  -- Performance metrics
  average_pickup_completion_time INTERVAL,
  customer_satisfaction_overall DECIMAL(3,2),
  system_efficiency_score DECIMAL(5,2),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Pickup route optimization data
CREATE TABLE route_analytics (
  id SERIAL PRIMARY KEY,
  date DATE NOT NULL,
  district TEXT NOT NULL,
  mukim TEXT NOT NULL,
  -- Route metrics
  total_pickups INTEGER DEFAULT 0,
  total_distance_km DECIMAL(8,2) DEFAULT 0,
  average_route_efficiency DECIMAL(5,2),
  peak_hours TEXT, -- JSON array of peak hours
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(date, district, mukim)
);

-- ============================================================================
-- COMPREHENSIVE INDEXES FOR PERFORMANCE & QUERYING
-- ============================================================================

-- User indexes
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_district ON users(district);
CREATE INDEX idx_users_mukim ON users(mukim);
CREATE INDEX idx_users_is_active ON users(is_active);
CREATE INDEX idx_users_created_at ON users(created_at);

-- Pickup request indexes
CREATE INDEX idx_pickup_customer_id ON pickup_requests(customer_id);
CREATE INDEX idx_pickup_operator_id ON pickup_requests(operator_id);
CREATE INDEX idx_pickup_status ON pickup_requests(status);
CREATE INDEX idx_pickup_district ON pickup_requests(district);
CREATE INDEX idx_pickup_date ON pickup_requests(pickup_date);
CREATE INDEX idx_pickup_created_at ON pickup_requests(created_at);
CREATE INDEX idx_pickup_assigned_at ON pickup_requests(assigned_at);
CREATE INDEX idx_pickup_completed_at ON pickup_requests(completed_at);

-- Subscription indexes
CREATE INDEX idx_subscription_customer_id ON subscriptions(customer_id);
CREATE INDEX idx_subscription_status ON subscriptions(status);
CREATE INDEX idx_subscription_plan_type ON subscriptions(plan_type);
CREATE INDEX idx_subscription_next_billing ON subscriptions(next_billing_date);

-- Payment indexes
CREATE INDEX idx_payment_subscription_id ON payments(subscription_id);
CREATE INDEX idx_payment_customer_id ON payments(customer_id);
CREATE INDEX idx_payment_status ON payments(status);
CREATE INDEX idx_payment_due_date ON payments(due_date);
CREATE INDEX idx_payment_paid_at ON payments(paid_at);
CREATE INDEX idx_payment_billing_month ON payments(billing_month);

-- Payment submission indexes
CREATE INDEX idx_submission_payment_id ON payment_submissions(payment_id);
CREATE INDEX idx_submission_customer_id ON payment_submissions(customer_id);
CREATE INDEX idx_submission_status ON payment_submissions(status);
CREATE INDEX idx_submission_billing_month ON payment_submissions(billing_month);

-- Monthly bill indexes
CREATE INDEX idx_bill_customer_id ON monthly_bills(customer_id);
CREATE INDEX idx_bill_subscription_id ON monthly_bills(subscription_id);
CREATE INDEX idx_bill_status ON monthly_bills(status);
CREATE INDEX idx_bill_billing_month ON monthly_bills(billing_month);
CREATE INDEX idx_bill_due_date ON monthly_bills(due_date);

-- Schedule indexes
CREATE INDEX idx_schedule_operator_id ON operator_schedules(operator_id);
CREATE INDEX idx_schedule_date ON operator_schedules(date);
CREATE INDEX idx_schedule_district ON operator_schedules(district);
CREATE INDEX idx_schedule_mukim ON operator_schedules(mukim);

-- Metrics indexes
CREATE INDEX idx_operator_metrics_operator_date ON operator_metrics(operator_id, date);
CREATE INDEX idx_customer_analytics_customer_month ON customer_analytics(customer_id, month_year);
CREATE INDEX idx_system_analytics_date ON system_analytics(date);
CREATE INDEX idx_route_analytics_date_district ON route_analytics(date, district);

-- ============================================================================
-- SAMPLE DATA INSERTION WITH PROPER BCRYPT HASHES
-- ============================================================================

-- Insert sample users with proper bcrypt hashes
-- Note: These are pre-hashed versions of 'password123'
INSERT INTO users (username, password_hash, salt, email, full_name, role, district, mukim, address, phone) VALUES
('customer', '$2b$10$rhebpgZbrHRypRXIAkuCtOIeoSoUvxUncwtYLikEpuALDYeY1k/mi', '$2b$10$rhebpgZbrHRypRXIAkuCtO', 'customer@example.com', 'Customer User', 'customer', 'Brunei-Muara', 'Gadong A', '123 Jalan Gadong, Bandar Seri Begawan', '+6731234567'),
('operator', '$2b$10$rhebpgZbrHRypRXIAkuCtOIeoSoUvxUncwtYLikEpuALDYeY1k/mi', '$2b$10$rhebpgZbrHRypRXIAkuCtO', 'operator@kitar360.com', 'Operator User', 'operator', 'Brunei-Muara', 'Gadong A', 'Kitar360 Office, Gadong', '+6732345678'),
('biofield', '$2b$10$rhebpgZbrHRypRXIAkuCtOIeoSoUvxUncwtYLikEpuALDYeY1k/mi', '$2b$10$rhebpgZbrHRypRXIAkuCtO', 'biofield@biofield.com', 'BioField User', 'biofield_staff', 'Brunei-Muara', 'Gadong A', 'BioField Industries, Gadong', '+6733456789'),
('admin', '$2b$10$rhebpgZbrHRypRXIAkuCtOIeoSoUvxUncwtYLikEpuALDYeY1k/mi', '$2b$10$rhebpgZbrHRypRXIAkuCtO', 'admin@kitar360.com', 'System Admin', 'admin', 'Brunei-Muara', 'Gadong A', 'Kitar360 HQ, Gadong', '+6734567890');

-- Sample subscription
INSERT INTO subscriptions (customer_id, plan_type, monthly_fee, start_date, next_billing_date) VALUES
(1, 'basic', 25.00, CURRENT_DATE, CURRENT_DATE + INTERVAL '1 month');

-- Sample monthly bill
INSERT INTO monthly_bills (customer_id, subscription_id, billing_month, amount, due_date, status, reference) VALUES
(1, 1, 'February 2025', 25.00, CURRENT_DATE + INTERVAL '15 days', 'pending', 'MON-2025-02');

-- Sample payment
INSERT INTO payments (subscription_id, customer_id, amount, currency, status, payment_method, due_date, billing_month, reference) VALUES
(1, 1, 25.00, 'BND', 'pending', 'bank_transfer', CURRENT_DATE + INTERVAL '15 days', 'February 2025', 'MON-2025-02');

-- Sample pickup requests with future dates
INSERT INTO pickup_requests (customer_id, pickup_date, district, mukim, address, bin_size, special_instructions, status) VALUES
(1, CURRENT_DATE + INTERVAL '1 day', 'Brunei-Muara', 'Gadong A', '123 Jalan Gadong, Bandar Seri Begawan', 'medium', 'Please call before arrival', 'pending'),
(1, CURRENT_DATE + INTERVAL '2 days', 'Brunei-Muara', 'Gadong A', '123 Jalan Gadong, Bandar Seri Begawan', 'large', 'Large garden waste collection', 'scheduled'),
(1, CURRENT_DATE + INTERVAL '3 days', 'Brunei-Muara', 'Gadong A', '123 Jalan Gadong, Bandar Seri Begawan', 'small', 'Kitchen waste only', 'pending');

-- Sample operator schedule
INSERT INTO operator_schedules (operator_id, date, start_time, end_time, district, mukim) VALUES
(2, CURRENT_DATE + INTERVAL '1 day', '08:00', '17:00', 'Brunei-Muara', 'Gadong A'),
(2, CURRENT_DATE + INTERVAL '2 days', '08:00', '17:00', 'Brunei-Muara', 'Gadong A');

-- Initialize metrics tables with current data
INSERT INTO operator_metrics (operator_id, date, pickups_assigned, pickups_completed, efficiency_score) VALUES
(2, CURRENT_DATE, 0, 0, 0.00);

INSERT INTO customer_analytics (customer_id, month_year, total_pickups, total_weight, on_time_payments, total_amount_paid) VALUES
(1, TO_CHAR(CURRENT_DATE, 'YYYY-MM'), 3, 0.00, 1, 25.00);

INSERT INTO system_analytics (date, total_pickups_created, total_pickups_completed, active_customers, active_operators, system_efficiency_score) VALUES
(CURRENT_DATE, 3, 0, 1, 1, 0.00);

-- ============================================================================
-- VERIFICATION & COMPLETION
-- ============================================================================

-- Verify the setup
SELECT 'Database reset completed successfully!' as status;
SELECT 'Users created: ' || COUNT(*) as user_count FROM users;
SELECT 'Pickup requests created: ' || COUNT(*) as pickup_count FROM pickup_requests;
SELECT 'Subscriptions created: ' || COUNT(*) as subscription_count FROM subscriptions;
SELECT 'Payments created: ' || COUNT(*) as payment_count FROM payments;
SELECT 'Monthly bills created: ' || COUNT(*) as bill_count FROM monthly_bills;
SELECT 'Metrics tables initialized: ' || 
  (SELECT COUNT(*) FROM information_schema.tables WHERE table_name LIKE '%metrics%' OR table_name LIKE '%analytics%') as metrics_count;

-- Show table structure
SELECT 'Tables created:' as info;
SELECT table_name FROM information_schema.tables WHERE table_schema = current_schema() ORDER BY table_name;
