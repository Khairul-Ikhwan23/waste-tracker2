# 🗄️ Kitar360 Database Reset Guide

This guide will help you completely reset and recreate the Kitar360 database with the new simplified schema.

## 🚨 **WARNING: This will DELETE ALL existing data!**

Make sure you have backups if you need to preserve any existing data.

## 📋 **What's New in the Schema**

### **Simplified Role System**
- `customer` - Regular users who request pickups
- `operator` - Waste collection operators
- `biofield_staff` - BioField Industries staff
- `admin` - System administrators

### **Core Tables**
1. **users** - User accounts with new role system
2. **pickup_requests** - Waste pickup requests
3. **subscriptions** - Monthly subscription plans
4. **payments** - Payment tracking
5. **operator_schedules** - Operator availability

### **Key Changes**
- Removed complex multi-tenant architecture
- Simplified user roles to 4 core types
- Added mukim (subdistrict) support
- Streamlined pickup flow
- Monthly subscription-based payments

## 🔄 **Method 1: Using Node.js Script (Recommended)**

### **Prerequisites**
- Node.js installed
- PostgreSQL database running
- `DATABASE_URL` environment variable set

### **Steps**
1. **Install dependencies** (if not already done):
   ```bash
   npm install
   ```

2. **Run the reset script**:
   ```bash
   npm run db:reset
   ```

3. **Verify the reset**:
   - Check console output for success messages
   - Sample users will be created automatically

## 🔄 **Method 2: Using SQL Script**

### **Prerequisites**
- PostgreSQL client (psql, pgAdmin, etc.)
- Database connection details

### **Steps**
1. **Connect to your database**:
   ```bash
   psql -h your_host -U your_user -d your_database
   ```

2. **Run the SQL script**:
   ```sql
   \i reset-db.sql
   ```

3. **Verify the reset**:
   ```sql
   SELECT COUNT(*) FROM users;
   SELECT COUNT(*) FROM pickup_requests;
   ```

## 🔄 **Method 3: Manual Reset**

### **Steps**
1. **Drop existing tables**:
   ```sql
   DROP TABLE IF EXISTS 
     operator_schedules CASCADE,
     payments CASCADE,
     subscriptions CASCADE,
     pickup_requests CASCADE,
     users CASCADE;
   ```

2. **Create new tables** (see `reset-db.sql` for full schema)

3. **Create indexes** (see `reset-db.sql` for full indexes)

4. **Insert sample data** (see `reset-db.sql` for sample data)

## 📊 **Sample Data Created**

After reset, you'll have these test accounts:

| Username | Role | Password | Purpose |
|----------|------|----------|---------|
| `customer` | customer | `password123` | Test customer |
| `operator` | operator | `password123` | Test operator |
| `biofield` | biofield_staff | `password123` | Test BioField staff |
| `admin` | admin | `password123` | Test admin |

## 🔧 **Troubleshooting**

### **Common Issues**

1. **"DATABASE_URL not set"**
   - Set your database connection string in environment variables
   - Format: `postgresql://user:password@host:port/database`

2. **"Permission denied"**
   - Ensure your database user has CREATE/DROP permissions
   - Check if you're connected to the right database

3. **"Table already exists"**
   - The script should handle this automatically
   - If issues persist, manually drop tables first

4. **"Connection failed"**
   - Verify database is running
   - Check connection string format
   - Ensure firewall/network access

### **Verification Commands**

```sql
-- Check tables exist
\dt

-- Check user roles
SELECT username, role, district, mukim FROM users;

-- Check pickup requests
SELECT status, COUNT(*) FROM pickup_requests GROUP BY status;

-- Check subscriptions
SELECT plan_type, status, COUNT(*) FROM subscriptions GROUP BY plan_type, status;
```

## 🚀 **After Reset**

1. **Update your application** to use the new schema
2. **Test login** with sample accounts
3. **Verify role-based routing** works correctly
4. **Test pickup request creation**
5. **Check subscription management**

## 📞 **Support**

If you encounter issues:
1. Check the console output for error messages
2. Verify database connection settings
3. Ensure all dependencies are installed
4. Check PostgreSQL logs for detailed errors

---

**Note**: This reset is designed for development/testing. For production, ensure proper backup procedures and data migration strategies.
