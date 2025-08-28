import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from '../shared/schema-new';
import dotenv from 'dotenv';

// Load environment variables from .env file
const result = dotenv.config();
console.log('🔍 Environment loading result:', result);

// Debug: Log all environment variables (for debugging)
console.log('🔍 All environment variables:');
Object.keys(process.env).forEach(key => {
  if (key.includes('DATABASE') || key.includes('DB')) {
    console.log(`  - ${key}: ${process.env[key]?.substring(0, 30)}...`);
  }
});

// Database connection
const connectionString = process.env.DATABASE_URL;

// Debug: Log connection info (without sensitive data)
console.log('🔍 Database connection info:');
console.log('  - DATABASE_URL exists:', !!process.env.DATABASE_URL);
console.log('  - Connection string length:', process.env.DATABASE_URL?.length || 0);
console.log('  - First 20 chars:', process.env.DATABASE_URL?.substring(0, 20) + '...' || 'undefined');

if (!connectionString) {
  throw new Error('DATABASE_URL environment variable is required');
}

// Create postgres client with error handling
let client;
try {
  client = postgres(connectionString, {
    onnotice: (notice) => console.log('📝 DB Notice:', notice.message),
    onparameter: (param) => console.log('🔧 DB Param:', param),
    onconnect: () => console.log('✅ Database connected successfully'),
    onerror: (err) => console.error('❌ Database connection error:', err.message)
  });
} catch (error) {
  console.error('❌ Failed to create postgres client:', error);
  throw error;
}

// Create drizzle instance
export const db = drizzle(client, { schema });

// Export schema for convenience
export { schema };

// Helper function to close connection (useful for testing)
export const closeConnection = () => client.end(); 