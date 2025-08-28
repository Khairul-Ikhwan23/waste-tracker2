# Kitar360 Smart Waste Dashboard - Project Context

## 🎯 **Project Overview**
**Kitar360** is a full-stack TypeScript monorepo for smart waste management specifically designed for **Brunei Darussalam**. It's a comprehensive dashboard for tracking waste collection, recycling metrics, and environmental impact data with a green-themed design.

## 🏗️ **Architecture & Tech Stack**

### **Frontend**
- **React 18** with TypeScript
- **Vite** for build tooling and development
- **Wouter** for client-side routing
- **Tailwind CSS** with shadcn/ui components
- **TanStack Query** for server state management
- **Recharts** for data visualization
- **Leaflet + React-Leaflet** for interactive mapping
- **Framer Motion** for animations

### **Backend**
- **Express.js** with TypeScript
- **Drizzle ORM** with PostgreSQL
- **Zod** for schema validation
- **JWT authentication** with bcrypt password hashing

### **Database**
- **PostgreSQL** with Neon serverless driver
- **Drizzle migrations** for schema management

## 👥 **User Roles & Features**

### **4 User Roles (Enhanced):**
1. **Household/Business** - End users who schedule pickups and manage payments
2. **Trucker/Operator** - Field workers who handle pickups and input weight/volume
3. **Recycle Company** - Management who approves payments and oversees operations
4. **Platform Admin** - System management for all companies

### **Core Features:**
- **Dashboard** - Role-specific statistics and metrics
- **Pickup Management** - Requests, history, route planning
- **Analytics** - Recycling metrics, environmental reports
- **EcoMap** - Interactive map with Brunei recycling facilities
- **EcoRewards** - Gamification system with points
- **Payments** - Complete payment management with approval workflow
- **User Management** - Profiles, settings, admin facilities

## 🗄️ **Database Schema (Multi-Tenant Ready)**

### **Core Tables with Company Isolation:**
1. `companies` - Multi-tenant company management
2. `user_company_subscriptions` - User-company relationships
3. `users` - User accounts with role management and security features
4. `user_profiles` - User profile details (avatar, eco points, preferences)
5. `user_sessions` - Authentication sessions and security tracking
6. `payments` - Payment records with approval workflow
7. `facilities` - EcoMap facilities (recycling centers, drop-off points)
8. `pickup_requests` - Pickup scheduling (weight/volume optional for users)
9. `pickup_history` - Historical pickup records
10. `routes` - Route planning for operators
11. `waste_collections` - Actual collection data with operator input
12. `recycling_metrics` - Analytics and performance data
13. `environmental_reports` - Sustainability reports
14. `notifications` - User notifications system
15. `eco_rewards` - Gamification points

### **Security & Performance Features:**
- **Password hashing** with salt for secure storage
- **Login attempt tracking** to prevent brute force attacks
- **Account locking** after failed attempts
- **Audit trail** (createdBy, updatedBy) for all operations
- **Soft delete support** (deletedAt, isDeleted) for data recovery
- **Strategic indexes** for fast database queries
- **Foreign key constraints** for data integrity
- **Company isolation** for multi-tenant security

## 🚀 **Current Development Status**

### **✅ Recently Completed (Latest Session):**
- **CRITICAL BUG FIXES** - Resolved comprehensive schema validation issues:
  - **Zod Schema Validation Fixes** - Added missing optional fields (`userId`, `createdBy`, `operatorId`, `generatedBy`) to all insert schemas to prevent validation errors
  - **Pickup Request Submission** - Fixed "Failed to submit pickup request" error by correcting schema validation and data type mismatches
  - **Waste Type Enum Alignment** - Updated frontend to use correct enum values (`'General Waste'`, `'Organic Waste'`, `'Garden Waste'`) matching database schema
  - **Volume Data Type Fix** - Changed volume from number to string format (`parseFloat().toFixed(2)`) to match database decimal type
  - **Time Slot Conversion** - Added `getTimeSlot()` function to convert time strings to enum values (`'morning'`, `'afternoon'`, `'evening'`)
  - **District Data Alignment** - Updated pickup requests to use `BRUNEI_DISTRICTS` instead of `BRUNEI_LOCATIONS`
  - **Payment Amount Fix** - Fixed payment amount data type to use string format for decimal fields
  - **Recycling Metrics Fix** - Updated to parse string numbers correctly for calculations
  - **Environmental Reports Fix** - Updated to use fetched data instead of hardcoded data
- **Complete Frontend-Backend Integration** - All pages now use real database data:
  - **Pickup Requests** - Now fetches from `/api/pickup-requests` and submits to backend
  - **Pickup History** - Updated to fetch from `/api/pickup-history` instead of dummy data
  - **Payments** - Now fetches from `/api/payments` and submits to backend
  - **Recycling Metrics** - Updated to fetch from `/api/recycling-metrics` instead of sample data
  - **Environmental Reports** - Updated to fetch from `/api/environmental-reports`
  - **Eco Rewards** - Now fetches user profile for eco points and handles redemption via API
  - **Admin Facilities** - Updated to fetch/submit/delete facilities via API instead of localStorage
  - **EcoMap** - Now fetches facilities from database and uses API calls for add/edit/delete
- **Enhanced Debugging** - Added extensive console logging for troubleshooting data flow issues
- **Data Type Consistency** - Ensured all frontend data types match database schema requirements

### **✅ Previously Completed:**
- **Complete API endpoints** for all database tables (facilities, waste collections, recycling metrics, environmental reports, routes)
- **Enhanced storage layer** with comprehensive CRUD operations for all tables
- **Data migration script** created to populate database with realistic dummy data
- **Updated package.json** with `db:migrate` command for easy data seeding
- **Fixed authentication context** - all frontend components now use real authentication instead of dummy data
- **Complete backend API** with proper filtering (user-specific data, admin access)
- **Role-based API access** - admins can see all data, users see only their own
- **Environment variable handling** improved with dotenv integration
- **Full authentication system** with login/register pages
- **Database connection** to Neon PostgreSQL cloud
- **User registration and login** with secure password handling
- **Protected routes** that require authentication
- **JWT token management** for secure sessions
- **Role-based access control** enforcement
- **Frontend authentication context** replacing dummy data
- **Complete database schema** with 13 tables and relationships
- Full database schema with 13 tables
- Complete frontend with all pages
- Role-based access control
- Interactive EcoMap with Brunei locations
- Payment system with full CRUD
- User management system
- Mobile-responsive design

### **🔄 In Progress (Revamp Phase):**
- **Multi-tenant architecture** - Adding company isolation and management
- **Enhanced role structure** - Implementing new roles (Trucker/Operator, Recycle Company)
- **Improved UX flow** - Making weight/volume optional for users, required for operators
- **Payment approval workflow** - Adding management approval for payments
- **Route optimization** - Enhanced route planning for operators

### **📋 Next Steps (Revamp):**
1. **Database Schema Updates** - Add multi-tenant tables and company isolation
2. **Backend API Refactor** - Update endpoints for new roles and workflows
3. **Frontend Role Updates** - Implement new role-based interfaces
4. **Payment Approval System** - Add management approval workflow
5. **Operator Interface** - Create mobile-optimized operator dashboard
6. **Company Management** - Add company onboarding and management features

## 🌏 **Brunei-Specific Features**

### **Localization:**
- **Districts**: Brunei-Muara, Belait, Tutong, Temburong
- **Authentic locations** in EcoMap
- **Local waste types** and collection methods
- **Brunei-specific facility data**

### **EcoMap Data:**
- 25+ authentic Brunei recycling facilities
- 5 categories: recycling centers, drop-off points, collection centers, etc.
- Real coordinates and contact information
- District-based filtering

## 🛠️ **Development Setup**

### **Environment Variables Needed:**
```env
DATABASE_URL=postgresql://username:password@host/database?sslmode=require
JWT_SECRET=your_secret_key_for_authentication
```

### **Key Commands:**
```bash
# Install dependencies
npm install

# Database operations
npm run db:push
npm run db:migrate  # Populate database with dummy data

# Development
npm run dev

# Build
npm run build
```

## 📁 **Project Structure**
```
Kitar360/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # UI components
│   │   ├── pages/         # Route pages
│   │   ├── contexts/      # Authentication context
│   │   ├── lib/           # Data and utilities
│   │   └── hooks/         # Custom hooks
├── server/                # Express backend
│   ├── index.ts           # Server entry
│   ├── routes.ts          # API routes (COMPLETE)
│   ├── auth.ts            # Authentication utilities
│   ├── database.ts        # Database connection
│   ├── storage.ts         # Data layer (COMPLETE)
│   └── migrate-dummy-data.ts  # Data migration script
├── shared/                # Shared types/schemas
│   └── schema.ts          # Database schema
└── docs/                  # Documentation
```

## 🎨 **UI/UX Design**

### **Design System:**
- **Green color palette** for environmental theme
- **shadcn/ui components** for consistency
- **Mobile-first responsive design**
- **Accessibility features** with Radix UI

### **Key Components:**
- **Splash Screen** - Animated logo with slide-up transition
- **Sidebar Navigation** - Role-based menu with Kitar360 branding
- **Stats Cards** - Role-specific metrics display
- **Interactive Charts** - Waste breakdown and trends
- **EcoMap** - Leaflet-based interactive mapping
- **Login/Register Pages** - Clean authentication interface

## 🔒 **Security Features**

### **Implemented:**
- **JWT authentication** with secure token management
- **Password hashing** with bcrypt and salt
- **Login attempt tracking** and account locking
- **Role-based access control** enforcement
- **Protected routes** requiring authentication
- **Input validation** with Zod
- **Session management** with secure tokens
- **Audit trail** for all operations

### **Planned:**
- **Rate limiting** for API protection
- **CSRF protection** for form security
- **Data encryption** for sensitive information
- **Two-factor authentication** for enhanced security
- **Company isolation** for multi-tenant security

## 📊 **Performance Optimizations**

### **Database:**
- **Strategic indexes** on all tables
- **Composite indexes** for common queries
- **Foreign key constraints** for integrity
- **Soft deletes** for data recovery

### **Frontend:**
- **React Query caching** for API responses
- **Code splitting** ready for production
- **Lazy loading** for heavy components
- **Mobile optimization** for all devices

## 🚨 **Known Issues & Flaws**

### **Critical (Need Immediate Fix):**
- **No error boundaries** - App crashes on component failures
- **No loading states** - Poor user experience during API calls
- **No comprehensive testing** - No unit/integration tests

### **High Priority:**
- **No caching strategy** - Unnecessary API calls
- **No accessibility features** - Missing ARIA labels
- **No offline support** - App breaks without internet

### **Medium Priority:**
- **No logging system** - No error tracking
- **No health checks** - No system monitoring
- **No rate limiting** - API vulnerable to abuse

## 📈 **Development Timeline**

### **Phase 1 (Week 1-2): Critical Security** ✅
- ✅ Database schema design
- ✅ Database integration with Neon PostgreSQL
- ✅ Authentication system with JWT
- ✅ User registration and login
- ✅ Protected routes implementation

### **Phase 2 (Week 3-4): Core Features** ✅
- ✅ Complete API endpoints
- ✅ Enhanced storage layer
- ✅ Data migration script
- ✅ Data migration execution
- ✅ Frontend API integration
- ✅ Schema validation fixes
- ✅ Data type consistency

### **Phase 3 (Week 5-6): Quality & UX** 🔄
- ⏳ Error boundaries implementation
- ⏳ Loading states
- ⏳ Caching implementation
- ⏳ Testing framework
- ⏳ Accessibility features
- ⏳ Mobile optimization
- ⏳ Logging system

### **Phase 4 (Week 7-8): Multi-Tenant Revamp** 🔄
- ⏳ Multi-tenant database schema
- ⏳ Company management features
- ⏳ Enhanced role structure
- ⏳ Payment approval workflow
- ⏳ Operator interface
- ⏳ Route optimization

## 🎯 **Business Value**

### **For Brunei:**
- **Waste management digitization** with secure user accounts
- **Environmental impact tracking** with authenticated data
- **Community engagement** through secure gamification
- **Data-driven policy decisions** with user privacy protection

### **For Users:**
- **Secure account management** with password protection
- **Convenient pickup scheduling** with authenticated requests
- **Environmental impact awareness** with personal data
- **Rewards for eco-friendly behavior** with secure points tracking
- **Real-time facility locations** with authenticated access

## 🔄 **Flow Details**

### **Multi-Tenant Architecture**

#### **Business Model Evolution:**
- **Current**: Single company platform
- **Proposed**: Multi-tenant marketplace for recycling services
- **Migration Strategy**: All existing data → "Testing Company" → Future companies added via admin

#### **Company Isolation Strategy:**
```
Company A:
├── Users: 1,000 households
├── Data: Environmental reports, metrics
├── Operations: Pickups, payments
└── Analytics: Company-specific insights

Company B:
├── Users: 500 businesses  
├── Data: Separate environmental reports
├── Operations: Independent operations
└── Analytics: Company-specific insights
```

#### **Database Architecture Changes:**
```sql
-- Core company tables
CREATE TABLE companies (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  logo_url TEXT,
  contact_email TEXT,
  phone TEXT,
  address TEXT,
  subscription_plan TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW()
);

-- User-company relationships
CREATE TABLE user_company_subscriptions (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id),
  company_id INTEGER REFERENCES companies(id),
  subscription_status TEXT DEFAULT 'active',
  subscribed_at TIMESTAMP DEFAULT NOW(),
  unsubscribed_at TIMESTAMP,
  UNIQUE(user_id, company_id)
);

-- Add company_id to all relevant tables
ALTER TABLE users ADD COLUMN primary_company_id INTEGER REFERENCES companies(id);
ALTER TABLE pickup_requests ADD COLUMN company_id INTEGER REFERENCES companies(id);
ALTER TABLE payments ADD COLUMN company_id INTEGER REFERENCES companies(id);
ALTER TABLE environmental_reports ADD COLUMN company_id INTEGER REFERENCES companies(id);
ALTER TABLE recycling_metrics ADD COLUMN company_id INTEGER REFERENCES companies(id);
ALTER TABLE facilities ADD COLUMN company_id INTEGER REFERENCES companies(id);
ALTER TABLE waste_collections ADD COLUMN company_id INTEGER REFERENCES companies(id);
ALTER TABLE routes ADD COLUMN company_id INTEGER REFERENCES companies(id);
```

### **Enhanced Role Structure**

#### **1. Household/Business Users (End Users)**
```
Responsibilities:
- Schedule pickups (no weight/volume required)
- Track pickup status
- Make payments
- Redeem eco rewards
- View personal metrics

Permissions:
- Create pickup requests
- View own payment history
- Access eco rewards
- View personal dashboard

Registration Flow:
1. User fills registration form
2. User selects recycling company
3. User gets company-specific welcome
4. User accesses company-branded platform
```

#### **2. Trucker/Operator (Field Workers)**
```
Responsibilities:
- View assigned routes
- Update pickup status
- Input actual weight/volume
- Mark pickups as completed
- Report issues

Permissions:
- View pickup requests
- Update pickup status
- Input weight/volume data
- View route optimization
- Report problems

Features:
- Mobile-optimized interface
- GPS integration
- Offline capability
- Quick status updates
```

#### **3. Recycle Company (Management)**
```
Responsibilities:
- Approve payments
- Manage schedules
- Oversee operations
- Generate reports
- Manage facilities

Permissions:
- Approve/reject payments
- Manage pickup schedules
- View all company data
- Generate reports
- Manage company facilities

Dashboard:
- Payment approval queue
- Schedule management
- Operational metrics
- Facility management
```

#### **4. Platform Admin (System Management)**
```
Responsibilities:
- Manage all companies
- Platform-wide analytics
- System configuration
- Company onboarding/offboarding

Permissions:
- View all companies
- Platform-level reports
- System administration
- Company management

Interface:
- Company Management
- Platform Analytics
- System Configuration
- Company Onboarding
```

### **Operational Workflows**

#### **Pickup Request Flow:**
```
1. User submits request (1 day advance, no weight required)
   ↓
2. System validates area/district
   ↓
3. Management reviews & assigns truck
   ↓
4. Trucker gets notification + route
   ↓
5. Trucker arrives → GPS confirmation
   ↓
6. Both parties take photos
   ↓
7. Trucker inputs weight/volume
   ↓
8. Status: "completed" + points awarded
```

#### **Payment Verification Flow:**
```
1. User submits payment
   ↓
2. Payment status: "pending"
   ↓
3. Recycle Company reviews payment
   ↓
4. Recycle Company approves/rejects
   ↓
5. Status updated to "completed" or "failed"
   ↓
6. User gets notification
```

#### **Issue Resolution Flow:**
```
1. Trucker reports issue
   ↓
2. Ticket created for management
   ↓
3. Management reviews & decides:
   - Reassign truck
   - Notify user of delay
   ↓
4. User gets notification with:
   - Delay reason
   - Reschedule options
   ↓
5. User chooses: reschedule or wait
```

#### **Payment Dispute Flow:**
```
1. User submits appeal
   ↓
2. Ticket created for management
   ↓
3. Management reviews evidence
   ↓
4. Decision: refund or reject
   ↓
5. User notified of outcome
```

#### **Eco Points Flow:**
```
1. Trucker completes pickup
   ↓
2. Trucker inputs weight/volume
   ↓
3. System calculates points based on actual data
   ↓
4. Points awarded to user
   ↓
5. User gets notification
   ↓
6. User can redeem points
```

### **Fraud Prevention & Security**

#### **Photo Verification System:**
```
Requirements:
- Both parties take clear photos of waste
- Required fields: waste type, quantity estimate
- Photo quality requirements
- Metadata capture (GPS, timestamp)
- Storage optimization

Implementation:
- User photo: Before pickup
- Trucker photo: After pickup
- Photo comparison for verification
- GPS location tracking
```

#### **GPS Integration:**
```
Features:
- Real-time truck location
- Geofencing for pickup areas
- Route optimization algorithms
- ETA calculations
- Status updates based on location
```

#### **Notification System:**
```
Types:
- SMS/Email for critical updates
- In-app notifications for status changes
- Push notifications for truckers
- Management alerts for escalations
```

### **Data Accuracy Improvements**

#### **Why Weight/Volume Changes Make Sense:**
```
❌ Before: User needs scale at home
✅ After: User just schedules pickup

❌ Before: User estimates weight
✅ After: Professional measurement

❌ Before: User could game the system
✅ After: Verified by field workers

❌ Before: Inconsistent data
✅ After: Standardized measurements
```

#### **Scheduling Improvements:**
```
✅ 1-day advance notice (prevents last-minute chaos)
✅ Area-based assignment (logical routing)
✅ Management oversight (quality control)
✅ User notification system (transparency)
✅ Reschedule options (flexibility)
✅ Reason documentation (accountability)
```

### **API Structure for Multi-Tenant**

#### **New API Endpoints:**
```
/api/companies/{companyId}/users
/api/companies/{companyId}/pickup-requests
/api/companies/{companyId}/payments
/api/companies/{companyId}/environmental-reports
/api/companies/{companyId}/recycling-metrics
/api/companies/{companyId}/facilities
/api/companies/{companyId}/waste-collections
/api/companies/{companyId}/routes
```

#### **Middleware for Company Isolation:**
```javascript
const requireCompany = (req, res, next) => {
  const companyId = req.user.primary_company_id || 1; // Default to Testing Company
  req.companyId = companyId;
  next();
};
```

### **Critical Business Decisions**

#### **Trucker Assignment:**
- **Method**: Management assigns trucks prior to pickup day based on areas
- **Timing**: Users must schedule 1 day in advance
- **Requirement**: Users must input their areas/districts

#### **Issue Handling:**
- **Process**: Report issue → Management review → Reassign or notify user
- **User Options**: Reschedule to specific date or ASAP
- **Communication**: Clear reason documentation and notification

#### **Emergency Policy:**
- **Decision**: No emergency pickups (cost-effective and realistic)
- **Reasoning**: Prevents abuse of "urgent" requests
- **Focus**: Scheduled operations for efficiency

#### **Company Switching:**
- **Process**: User contacts customer service
- **Verification**: Customer service verifies user identity
- **Action**: Customer service updates subscription
- **Result**: User gets new company access
- **Data**: User data remains with old company

### **Migration Strategy**

#### **Phase 1: Foundation (Current)**
```sql
-- 1. Create "Testing Company"
INSERT INTO companies (name, contact_email, is_active) 
VALUES ('Testing Company', 'admin@kitar360.com', true);

-- 2. Add company_id columns to all tables
ALTER TABLE users ADD COLUMN primary_company_id INTEGER DEFAULT 1;
ALTER TABLE pickup_requests ADD COLUMN company_id INTEGER DEFAULT 1;
ALTER TABLE payments ADD COLUMN company_id INTEGER DEFAULT 1;
-- etc...

-- 3. Update existing data
UPDATE users SET primary_company_id = 1 WHERE primary_company_id IS NULL;
UPDATE pickup_requests SET company_id = 1 WHERE company_id IS NULL;
-- etc...
```

#### **Phase 2: Company Management**
- Build admin interface to manage companies
- Allow users to choose companies during registration
- Implement company switching functionality

#### **Phase 3: Data Isolation**
- Update all API endpoints to filter by company
- Implement company-specific dashboards
- Add company branding features

### **Future Expansion Path**

#### **When Ready for Real Companies:**
```
1. Admin adds "Brunei Green Recycling" company
2. Admin reassigns users from "Testing Company" to new company
3. Users get company-specific experience
4. Data automatically filters to new company
5. Company-specific branding applied
```

#### **Company Onboarding Process:**
```
1. Admin creates new company account
2. Admin configures company settings
3. Admin invites company users
4. Company users register and choose their company
5. Company gets isolated data and features
```

### **Analytics & Reporting**

#### **Company-Specific Reports:**
```
Company A: "January 2025 - Company A Report"
├── Users: 1,000 households
├── Total waste: 50,000 kg
├── Recycling rate: 75%
└── Carbon saved: 25,000 kg

Company B: "January 2025 - Company B Report"  
├── Users: 500 businesses
├── Total waste: 30,000 kg
├── Recycling rate: 80%
└── Carbon saved: 20,000 kg
```

#### **Platform Analytics:**
```
Platform Admin Dashboard:
├── Company performance comparison
├── Cross-company metrics
├── Platform-wide trends
└── System health monitoring
```

### **Technical Implementation Benefits**

#### **Backward Compatibility:**
- ✅ Existing users see no disruption
- ✅ All current features continue working
- ✅ No breaking changes to current API
- ✅ Gradual migration path

#### **Scalability:**
- ✅ Easy to add new companies
- ✅ Company-specific features can be added incrementally
- ✅ Data isolation from day one
- ✅ Future-proof architecture

#### **Testing:**
- ✅ Can test multi-tenant features with "Testing Company"
- ✅ Can simulate multiple companies easily
- ✅ Clear separation between test and real data
- ✅ Easy to reset/clean test data

---

**This flow documentation provides complete understanding of the business logic, user experience workflows, and technical implementation strategy for the Kitar360 platform.** 