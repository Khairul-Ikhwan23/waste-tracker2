import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from '../shared/schema-new';
import { hash, genSalt } from 'bcryptjs';

// Database connection
const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL environment variable is required');
}

// Create postgres client
const client = postgres(connectionString);
console.log('✅ Postgres client created');

// Create drizzle instance
const db = drizzle(client, { schema });
console.log('✅ Drizzle instance created');

async function resetDatabase() {
  console.log('🚀 Starting database reset...');
  console.log('Database URL:', process.env.DATABASE_URL ? 'Set' : 'Not set');
  
  try {
    console.log('🔌 Creating database client...');
    // Drop all existing tables (if they exist)
    console.log('🗑️  Dropping existing tables...');
    // Drop tables in correct order (due to foreign key constraints)
    await client`DROP TABLE IF EXISTS operator_schedules CASCADE`;
    await client`DROP TABLE IF EXISTS payments CASCADE`;
    await client`DROP TABLE IF EXISTS subscriptions CASCADE`;
    await client`DROP TABLE IF EXISTS pickup_requests CASCADE`;
    await client`DROP TABLE IF EXISTS users CASCADE`;
    
    console.log('✅ All existing tables dropped');
    
    // Create new tables using the new schema
    console.log('🏗️  Creating new tables...');
    
    // Create users table
    await client`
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
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `;
    
    // Create pickup_requests table
    await client`
      CREATE TABLE pickup_requests (
        id SERIAL PRIMARY KEY,
        customer_id INTEGER NOT NULL REFERENCES users(id),
        operator_id INTEGER REFERENCES users(id),
        pickup_date DATE NOT NULL,
        is_asap BOOLEAN DEFAULT false,
        district TEXT NOT NULL,
        mukim TEXT NOT NULL,
        address TEXT NOT NULL,
        postal_code TEXT,
        bin_size TEXT NOT NULL,
        estimated_weight TEXT,
        special_instructions TEXT,
        status TEXT NOT NULL DEFAULT 'pending',
        assigned_at TIMESTAMP,
        completed_at TIMESTAMP,
        actual_weight DECIMAL(5,2),
        notes TEXT,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `;
    
    // Create subscriptions table
    await client`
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
      )
    `;
    
    // Create payments table
    await client`
      CREATE TABLE payments (
        id SERIAL PRIMARY KEY,
        subscription_id INTEGER NOT NULL REFERENCES subscriptions(id),
        customer_id INTEGER NOT NULL REFERENCES users(id),
        amount DECIMAL(8,2) NOT NULL,
        currency TEXT NOT NULL DEFAULT 'BND',
        status TEXT NOT NULL DEFAULT 'pending',
        payment_method TEXT,
        transaction_id TEXT,
        paid_at TIMESTAMP,
        due_date DATE NOT NULL,
        created_at TIMESTAMP DEFAULT NOW()
      )
    `;
    
    // Create operator_schedules table
    await client`
      CREATE TABLE operator_schedules (
        id SERIAL PRIMARY KEY,
        operator_id INTEGER NOT NULL REFERENCES users(id),
        date DATE NOT NULL,
        start_time TEXT NOT NULL,
        end_time TEXT NOT NULL,
        district TEXT NOT NULL,
        mukim TEXT NOT NULL,
        is_available BOOLEAN DEFAULT true,
        max_pickups INTEGER DEFAULT 20,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `;
    
    console.log('✅ All new tables created');
    
    // Create indexes for performance
    console.log('📊 Creating indexes...');
    
    await client`CREATE INDEX username_idx ON users(username)`;
    await client`CREATE INDEX email_idx ON users(email)`;
    await client`CREATE INDEX role_idx ON users(role)`;
    await client`CREATE INDEX district_idx ON users(district)`;
    await client`CREATE INDEX mukim_idx ON users(mukim)`;
    await client`CREATE INDEX is_active_idx ON users(is_active)`;
    
    await client`CREATE INDEX pickup_customer_id_idx ON pickup_requests(customer_id)`;
    await client`CREATE INDEX pickup_operator_id_idx ON pickup_requests(operator_id)`;
    await client`CREATE INDEX pickup_status_idx ON pickup_requests(status)`;
    await client`CREATE INDEX pickup_district_idx ON pickup_requests(district)`;
    await client`CREATE INDEX pickup_date_idx ON pickup_requests(pickup_date)`;
    
    await client`CREATE INDEX subscription_customer_id_idx ON subscriptions(customer_id)`;
    await client`CREATE INDEX subscription_status_idx ON subscriptions(status)`;
    await client`CREATE INDEX subscription_plan_type_idx ON subscriptions(plan_type)`;
    
    await client`CREATE INDEX payment_subscription_id_idx ON payments(subscription_id)`;
    await client`CREATE INDEX payment_customer_id_idx ON payments(customer_id)`;
    await client`CREATE INDEX payment_status_idx ON payments(status)`;
    await client`CREATE INDEX payment_due_date_idx ON payments(due_date)`;
    
    await client`CREATE INDEX schedule_operator_id_idx ON operator_schedules(operator_id)`;
    await client`CREATE INDEX schedule_date_idx ON operator_schedules(date)`;
    await client`CREATE INDEX schedule_district_idx ON operator_schedules(district)`;
    await client`CREATE INDEX schedule_mukim_idx ON operator_schedules(mukim)`;
    
    console.log('✅ All indexes created');
    
    // Insert sample data for testing
    console.log('📝 Inserting sample data...');
    
    // Create sample users
    const salt1 = await genSalt(10);
    const passwordHash1 = await hash('password123', salt1);
    
    const salt2 = await genSalt(10);
    const passwordHash2 = await hash('password123', salt2);
    
    const salt3 = await genSalt(10);
    const passwordHash3 = await hash('password123', salt3);
    
    const salt4 = await genSalt(10);
    const passwordHash4 = await hash('password123', salt4);
    
    // Insert users
    const [customerUser] = await client`
      INSERT INTO users (username, password_hash, salt, email, full_name, role, district, mukim, address, phone)
      VALUES ('customer', ${passwordHash1}, ${salt1}, 'customer@example.com', 'Customer User', 'customer', 'Brunei-Muara', 'Gadong A', '123 Jalan Gadong, Bandar Seri Begawan', '+6731234567')
      RETURNING id
    `;
    
    const [operatorUser] = await client`
      INSERT INTO users (username, password_hash, salt, email, full_name, role, district, mukim, address, phone)
      VALUES ('operator', ${passwordHash2}, ${salt2}, 'operator@kitar360.com', 'Operator User', 'operator', 'Brunei-Muara', 'Gadong A', 'Kitar360 Office, Gadong', '+6732345678')
      RETURNING id
    `;
    
    const [biofieldUser] = await client`
      INSERT INTO users (username, password_hash, salt, email, full_name, role, district, mukim, address, phone)
      VALUES ('biofield', ${passwordHash3}, ${salt3}, 'biofield@biofield.com', 'BioField User', 'biofield_staff', 'Brunei-Muara', 'Gadong A', 'BioField Industries, Gadong', '+6733456789')
      RETURNING id
    `;
    
    const [adminUser] = await client`
      INSERT INTO users (username, password_hash, salt, email, full_name, role, district, mukim, address, phone)
      VALUES ('admin', ${passwordHash4}, ${salt4}, 'admin@kitar360.com', 'System Admin', 'admin', 'Brunei-Muara', 'Gadong A', 'Kitar360 HQ, Gadong', '+6734567890')
      RETURNING id
    `;
    
    console.log('✅ Sample users created');
    
    // Create sample subscription for customer
    const [subscription] = await client`
      INSERT INTO subscriptions (customer_id, plan_type, monthly_fee, start_date, next_billing_date)
      VALUES (${customerUser.id}, 'basic', 25.00, CURRENT_DATE, CURRENT_DATE + INTERVAL '1 month')
      RETURNING id
    `;
    
    console.log('✅ Sample subscription created');
    
    // Create sample pickup requests
    await client`
      INSERT INTO pickup_requests (customer_id, pickup_date, district, mukim, address, bin_size, estimated_weight, special_instructions, status)
      VALUES 
        (${customerUser.id}, CURRENT_DATE + INTERVAL '1 day', 'Brunei-Muara', 'Gadong A', '123 Jalan Gadong, Bandar Seri Begawan', 'medium', '10-20kg', 'Please call before arrival', 'pending'),
        (${customerUser.id}, CURRENT_DATE + INTERVAL '2 days', 'Brunei-Muara', 'Gadong A', '123 Jalan Gadong, Bandar Seri Begawan', 'large', '20+kg', 'Large garden waste collection', 'scheduled'),
        (${customerUser.id}, CURRENT_DATE + INTERVAL '3 days', 'Brunei-Muara', 'Gadong A', '123 Jalan Gadong, Bandar Seri Begawan', 'small', '5-10kg', 'Kitchen waste only', 'pending')
    `;
    
    console.log('✅ Sample pickup requests created');
    
    // Create sample operator schedule
    await client`
      INSERT INTO operator_schedules (operator_id, date, start_time, end_time, district, mukim)
      VALUES 
        (${operatorUser.id}, CURRENT_DATE + INTERVAL '1 day', '08:00', '17:00', 'Brunei-Muara', 'Gadong A'),
        (${operatorUser.id}, CURRENT_DATE + INTERVAL '2 days', '08:00', '17:00', 'Brunei-Muara', 'Gadong A')
    `;
    
    console.log('✅ Sample operator schedules created');
    
    console.log('🎉 Database reset completed successfully!');
    console.log('\n📋 Sample Users Created:');
    console.log(`- Customer: customer (password: password123)`);
    console.log(`- Operator: operator (password: password123)`);
    console.log(`- BioField Staff: biofield (password: password123)`);
    console.log(`- Admin: admin (password: password123)`);
    
  } catch (error) {
    console.error('❌ Error resetting database:', error);
    throw error;
  } finally {
    await client.end();
  }
}

// Run the reset immediately
console.log('🚀 Executing database reset...');
resetDatabase()
  .then(() => {
    console.log('✅ Database reset completed');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Database reset failed:', error);
    process.exit(1);
  });

export { resetDatabase };
