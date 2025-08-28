# Kitar360 - BioField Industries Pilot

A clean, simplified smart waste management platform designed specifically for BioField Industries' food waste recycling operations in Brunei.

## 🎯 Core Features

### Customer Interface
- **Pickup Request Form**: Simple form with district/mukim selection and address input
- **Status Tracking**: Real-time updates on pickup progress
- **History View**: Complete pickup request history
- **ASAP Pickup**: Emergency pickup requests (within 2 hours)

### Operator Interface
- **Pickup Management**: View assigned pickups for the day
- **Status Updates**: Mark pickups as started, in progress, or completed
- **Notes System**: Add pickup-specific notes and instructions
- **Mobile-First Design**: Optimized for field operations

### BioField Staff Dashboard
- **Request Management**: View and filter all pickup requests
- **Operator Assignment**: Assign operators to pending pickups
- **Scheduling**: Set pickup times and manage schedules
- **Area Management**: District and mukim-based operations

### Admin Dashboard
- **System Overview**: User counts, active pickups, operator status
- **User Management**: Manage all user accounts and roles
- **System Settings**: Platform configuration and security

## 🏗️ Architecture

- **Frontend**: React 18 + TypeScript + Vite
- **UI Components**: Tailwind CSS + shadcn/ui
- **Routing**: Wouter (hash-based)
- **State Management**: React Context + TanStack Query
- **Backend**: Express.js + Drizzle ORM + PostgreSQL
- **Authentication**: JWT + bcrypt

## 🗺️ Location System

### Districts
- Brunei-Muara
- Belait
- Tutong
- Temburong

### Mukims (Subdistricts)
- **Brunei-Muara**: 18 mukims (Berakas A, Gadong A, Sengkurong, etc.)
- **Belait**: 8 mukims (Kuala Belait, Seria, Labi, etc.)
- **Tutong**: 8 mukims (Pekan Tutong, Keriam, Kiudang, etc.)
- **Temburong**: 5 mukims (Bangar, Amo, Batu Apoi, etc.)

## 🚛 Pickup Flow

1. **Customer Request**: Select district/mukim, enter address, choose bin size
2. **BioField Review**: Staff reviews and schedules pickup
3. **Operator Assignment**: BioField assigns operator based on location
4. **Pickup Execution**: Operator completes pickup and updates status
5. **Processing**: BioField processes waste and updates records
6. **Billing**: Monthly subscription-based billing

## 👥 User Roles

- **Customer**: Households and businesses requesting pickups
- **Operator**: Field staff executing pickups
- **BioField Staff**: Operations management and scheduling
- **Admin**: System administration and user management

## 🚀 Getting Started

### Development
```bash
npm install
npm run dev
```

### Build
```bash
npm run build
npm start
```

### Database
```bash
npm run db:push
npm run db:migrate
```

## 📱 Mobile-First Design

All interfaces are designed with mobile devices in mind, ensuring operators can efficiently manage pickups in the field.

## 🔒 Security Features

- JWT-based authentication
- Role-based access control
- Secure password hashing with bcrypt
- Protected API endpoints

## 📊 Data Management

- All pickup data stored in PostgreSQL
- Real-time status updates
- Comprehensive audit trails
- Export capabilities for reporting

## 🎨 Design Principles

- **Simplicity**: Clean, intuitive interfaces
- **Efficiency**: Minimal clicks for common tasks
- **Reliability**: Robust error handling and validation
- **Accessibility**: Mobile-friendly and easy to use

## 🔄 Status Flow

- **Pending** → **Scheduled** → **Assigned** → **In Progress** → **Completed**
- **ASAP** requests can skip scheduling and go directly to assignment
- Operators can add notes at any stage
- Real-time notifications for status changes

This system is designed to be simple, reliable, and focused on the core needs of BioField Industries' food waste recycling operations.
