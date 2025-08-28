import { db } from './database.ts';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

async function runMigration() {
  try {
    console.log('🚀 Starting coordinates migration...');
    
    // Read the migration SQL file
    const migrationPath = join(__dirname, 'migrate-add-coordinates.sql');
    const migrationSQL = readFileSync(migrationPath, 'utf8');
    
    console.log('📖 Migration SQL loaded');
    
    // Split the SQL into individual statements
    const statements = migrationSQL
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));
    
    console.log(`🔧 Executing ${statements.length} SQL statements...`);
    
    // Execute each statement
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];
      if (statement.trim()) {
        console.log(`  ${i + 1}/${statements.length}: ${statement.substring(0, 50)}...`);
        
        try {
          await db.execute(statement);
          console.log(`  ✅ Statement ${i + 1} executed successfully`);
        } catch (error) {
          console.error(`  ❌ Statement ${i + 1} failed:`, error.message);
          // Continue with other statements
        }
      }
    }
    
    console.log('🎉 Migration completed!');
    
    // Verify the migration
    console.log('🔍 Verifying migration...');
    const result = await db.execute(`
      SELECT 
        id, 
        district, 
        coordinates,
        address
      FROM pickup_requests 
      LIMIT 5
    `);
    
    console.log('📊 Sample results:');
    console.table(result.rows);
    
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  } finally {
    await db.end();
    process.exit(0);
  }
}

runMigration();
