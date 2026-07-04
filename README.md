# Task Management System (Full Stack)

A premium, secure, and responsive Task Management System built using a clean Node.js + Express backend architecture and a modern Vite + React + TypeScript + Redux Toolkit frontend dashboard.

---

## 🌟 Tech Stack

### Frontend
- **Framework**: React 18 + TypeScript (Vite bundler)
- **State Management**: Redux Toolkit (RTK)
- **Routing**: React Router DOM v6
- **Icons**: Lucide React
- **Styling**: Vanilla CSS (Harmony color palette, dark mode theme support, premium micro-animations)

### Backend
- **Platform**: Node.js + Express
- **Database**: MySQL (using `mysql2/promise` pool query streams)
- **Authentication**: JSON Web Tokens (JWT) + bcryptjs password hashing
- **File Attachments**: Multer disk storage config
- **Reports**: SheetJS (`xlsx`) for binary Excel files & `csv-writer` for CSV files

---

## 📁 Project Structure

```text
Task-Managment-Ass/
├── backend/
│   ├── src/
│   │   ├── config/              # MySQL pool configurations & schema definitions
│   │   ├── controllers/         # Handler logic for auth, employees, tasks, reports
│   │   ├── middleware/          # JWT protection, role checks, file uploads
│   │   ├── routes/              # Express API routers
│   │   └── app.js               # Express app entry point
│   ├── uploads/                 # Task document attachments folder
│   ├── package.json
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/          # Reusable components (e.g., NotificationPanel)
│   │   ├── pages/               # Pages (Login, Registry, Tasks, Dashboard)
│   │   ├── services/            # Axios API interceptor configurations
│   │   ├── store/               # Redux Toolkit store and auth slice
│   │   ├── routes/              # React Router path gates (Guest & Protected)
│   │   └── App.tsx              # React mounting root
│   ├── package.json
│   └── vite.config.ts
├── package.json                 # Root script runner for concurrent dev servers
└── README.md
```

---

## ⚙️ Setup & Installation

### 1. Prerequisites
- **Node.js**: v18.0.0 or higher (v22+ recommended)
- **MySQL**: v8.0 or higher (running locally via Laragon, XAMPP, or standard service)

### 2. Database Schema Configuration
Ensure your local MySQL service is active. The application will automatically create the database structure for you during initialization. By default, it looks for:
- Host: `localhost`
- User: `root`
- Password: `[blank]`
- Port: `3306`

### 3. Backend Environment Setup
Create a `.env` file in the `backend/` directory:
```env
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=task_management_db
DB_PORT=3306
JWT_SECRET=supersecretjwtsecretkeytaskmanagementsystem
CLIENT_URL=http://localhost:5173
```

### 4. Install Dependencies
Run the install command in the root folder (it will configure backend and frontend dependencies):
```bash
npm install
npm run install:backend
npm run install:frontend
```

### 5. Initialize & Seed Database
Run the database initializer seeder to verify connections, create schemas, and seed default roles:
```bash
npm run db:init
```

---

## 🔑 Default Login Credentials

After initializing and seeding the database, you can log in with the following default accounts:

### 🛡️ Administrator Account
- **Email**: `admin@company.com`
- **Password**: `admin123`

### 👤 Standard Employee Account (John Doe)
- **Email**: `employee@company.com`
- **Password**: `employee123`

---

## 🚀 Running the Application

To start both the Express API server (port 5000) and the Vite frontend dev server (port 5173) concurrently, run this command in the project root:
```bash
npm run dev
```
Open your browser and navigate to `http://localhost:5173/`.

---

## 🔒 Security & Business Rules

### 1. Scoped Access Gates
- **Dashboard Gate**: Evaluates logged-in sessions and switches views between the `Admin Command Center` and `Employee Space`.
- **Employee Registry Routing**: Restricts `/employees` registry panel views exclusively to `Admin` users. Standard employees are redirected.
- **Task Gating**: Employees can only fetch tasks explicitly assigned to them. Querying tasks of other employees returns a `403 Forbidden` error.
- **Task Creation Scopes**: Standard employees are allowed to create tasks, which automatically get assigned to themselves (`assigned_to = employee_id`) for team boundaries.

### 2. Completed Task Locking Policy
- To protect history records, any task marked as `completed` is locked. Subsequent detail edit or reassignment requests are rejected with a `400 Bad Request`.

### 3. Date Integrity Validation
- When creating or modifying task records, the system validates that `due_date` is greater than or equal to `start_date`.

### 4. Secure File Gating
- Attachments are stored securely inside private folders. Downloading files is done via a secure GET request `/api/tasks/:id/download` which checks permissions. Employees can only download files attached to tasks assigned to them.

### 5. Automated Upcoming Deadline Sweeper
- Every time a user accesses their notification feed, the system dynamically sweeps task records to identify tasks due tomorrow, creating warning notifications automatically without external daemon tools.

---

## 📑 API Reference

### Authentication Routing (`/api/auth`)
- `POST /register`: Registers a new user session (Default role: employee).
- `POST /login`: Logs in credentials, returning JWT token.
- `GET /me`: Fetches active profile data (Protected).

### Employee Registry Routing (`/api/employees`) - Admin Only
- `GET /`: Lists paginated, sorted, and searchable employees.
- `POST /`: Creates credentials and employee profile.
- `PUT /:id`: Updates profile data.
- `DELETE /:id`: Deletes profile (Automatically purges user credentials. Master Admin cannot be deleted).

### Task Routing (`/api/tasks`)
- `GET /`: Lists tasks (Admins fetch all tasks; Employees fetch only theirs. Supports search/filters).
- `GET /:id`: Fetches detailed single task record.
- `POST /`: Creates a new task (Admins can assign tasks to any employee; Employees are auto-assigned to themselves).
- `PUT /:id`: Updates task details (Admins edit all; Employees can only update task status; locked if completed).
- `DELETE /:id`: Purges task record and unlinks attachments from disk (Admin Only).
- `GET /:id/download`: Downloads attachment document securely.

### Notification Routing (`/api/notifications`)
- `GET /`: Retrieves feed (runs deadline sweeper first).
- `PUT /:id/read`: Marks a single notification as read.
- `PUT /read-all`: Marks all feed alerts as read.

### Report Routing (`/api/reports`) - Admin Only
- `GET /tasks/csv`: Exports CSV task log.
- `GET /tasks/excel`: Streams SheetJS in-memory compiled workbook buffer.
