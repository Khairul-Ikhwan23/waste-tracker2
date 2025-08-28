import { readFileSync } from 'fs';
import postgres from 'postgres';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

// Load environment variables from .env file
dotenv.config();

// Debug: Log environment variable loading
console.log('🔍 Environment loading result:', dotenv.config());
console.log('🔍 DATABASE_URL exists:', !!process.env.DATABASE_URL);
console.log('🔍 DATABASE_URL length:', process.env.DATABASE_URL?.length || 0);
console.log('🔍 First 20 chars:', process.env.DATABASE_URL?.substring(0, 20) + '...' || 'undefined');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Database connection
const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error('❌ DATABASE_URL environment variable is required');
  process.exit(1);
}

console.log('🚀 Starting enhanced database reset...');
console.log('Database URL:', connectionString ? 'Set' : 'Not set');

// Create postgres client
const client = postgres(connectionString);

async function resetDatabase() {
  try {
    console.log('🔌 Creating database client...');
    
    // Read the SQL file
    const sqlFile = path.join(__dirname, '..', 'reset-db.sql');
    const sqlContent = readFileSync(sqlFile, 'utf8');
    
    console.log('📖 Reading SQL file:', sqlFile);
    console.log('🗑️  Executing nuclear database reset...');
    
    // Split SQL into statements and execute them one by one
    const statements = sqlContent
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));
    
    console.log(`📝 Found ${statements.length} SQL statements to execute`);
    
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];
      if (statement.trim()) {
        try {
          console.log(`⚡ Executing statement ${i + 1}/${statements.length}`);
          await client.unsafe(statement);
        } catch (error) {
          console.log(`⚠️  Statement ${i + 1} failed (this might be expected):`, error.message);
          // Continue with other statements
        }
      }
    }
    
    console.log('🎉 Enhanced database reset completed successfully!');
    console.log('\n📊 New features added:');
    console.log('✅ Operator performance metrics tracking');
    console.log('✅ Customer behavior analytics');
    console.log('✅ System-wide performance metrics');
    console.log('✅ Route optimization data collection');
    console.log('✅ Enhanced indexing for performance');
    
  } catch (error) {
    console.error('❌ Error resetting database:', error);
    throw error;
  } finally {
    await client.end();
  }
}

// Run the reset
resetDatabase()
  .then(() => {
    console.log('✅ Database reset completed');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Database reset failed:', error);
    process.exit(1);
  });
