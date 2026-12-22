# Product specification: Universal School Management SaaS

This is the product owner's original brief, kept verbatim so agents can cite section numbers (for example "Spec §13"). [PLAN.md](../PLAN.md) maps every section to implementation chunks and records the decisions that differ from this text (for example, Docker was removed at the owner's request on 2026-12-19).

---

## 1. PROJECT OVERVIEW

Build a complete, modern, scalable, multi-tenant School Management SaaS application.

The application will allow multiple schools and educational institutions to register, subscribe to pricing plans, and manage their entire educational and administrative operations.

The platform must provide separate role-based portals for:

1. Universal Admin
2. School Admin
3. Principal
4. Head Teacher
5. Teacher
6. Accountant
7. Parent
8. Student
9. Receptionist

The system must be designed as a real commercial SaaS product, not a static dashboard template.

Every school must have isolated data, independent branding, configurable settings, and its own users.

## 2. MANDATORY TECHNOLOGY STACK

Frontend:
- Vue 3
- TypeScript
- Vite
- Composition API
- shadcn-vue
- Tailwind CSS
- Pinia
- Vue Router
- Axios
- TanStack Vue Query
- TanStack Table
- VeeValidate
- Zod
- Lucide Vue
- Apache ECharts
- FullCalendar

Backend:
- NestJS
- TypeScript
- PostgreSQL
- Prisma ORM
- Redis
- BullMQ
- Socket.IO
- REST API
- JWT authentication with refresh-token rotation

Infrastructure:
- Docker
- S3-compatible file storage
- Environment-based configuration
- Automated database migrations
- API documentation using Swagger

Do not replace the specified technologies without a strong technical reason.

## 3. ARCHITECTURE REQUIREMENTS

Use a modular monolith architecture initially.

Organize the backend into independent business modules.

Implement multi-tenancy from the beginning.

Every institute-specific database record must be associated with an institute_id.

Support:
- Multiple schools
- Multiple campuses per school
- Multiple academic sessions
- Multiple classes and sections
- Multiple users per institute
- Multiple roles per user where appropriate

Enforce tenant isolation at the backend and database levels.

Never trust frontend permissions alone.

Implement:
- Role-Based Access Control (RBAC)
- Permission-Based Access Control
- Tenant isolation
- Audit logging
- Soft deletion for appropriate records
- Secure API authorization

## 4. DESIGN REQUIREMENTS

Create a premium, professional SaaS dashboard.

Design style:
- Modern
- Minimal
- Professional
- Clean
- Responsive
- Consistent

Use:
- Collapsible sidebar
- Modern top navigation
- Breadcrumbs
- Global search
- Notification center
- Profile dropdown
- Dashboard cards
- Interactive charts
- Advanced tables
- Filters
- Pagination
- Search
- Sorting
- Dialogs
- Drawers
- Confirmation alerts
- Loading skeletons
- Empty states
- Toast notifications

Theme:
- Primary: Indigo
- Secondary: Slate
- Background: Light Gray
- Cards: White
- Success: Green
- Warning: Amber
- Danger: Red

Support:
- Light mode
- Dark mode
- Responsive desktop
- Tablet
- Mobile

Use shadcn-vue components consistently.

Avoid unnecessary gradients, excessive shadows, oversized cards, and inconsistent spacing.

## 5. PUBLIC WEBSITE

Create a professional SaaS marketing website.

Pages:
- Home
- Features
- Modules
- Pricing
- About
- Contact
- Login
- School Registration

Include:
- Hero section
- Product overview
- Feature sections
- Pricing comparison
- Testimonials
- FAQs
- Call-to-action sections
- Footer

School registration form:

- Institute Name
- Institute Type
- Logo
- Slogan
- Email
- Phone
- Address
- City
- Country
- Administrator Name
- Administrator Email
- Password
- Selected Subscription Plan

Support registration approval and automatic trial activation according to platform settings.

## 6. UNIVERSAL ADMIN MODULE

Universal Admin has complete platform-level access.

Dashboard:
- Total Institutes
- Active Institutes
- Suspended Institutes
- Trial Institutes
- Total Students
- Total Teachers
- Total Revenue
- Monthly Recurring Revenue
- Pending Payments
- Subscription Expirations
- Recent Registrations
- Platform Activity

Institute Management:
- Register Institute
- View Institutes
- Edit Institute
- Approve Registration
- Reject Registration
- Suspend Institute
- Activate Institute
- View Institute Details
- Manage Institute Limits
- Manage Subscriptions
- View Institute Statistics

Subscription Management:
- Create Plans
- Edit Plans
- Delete Plans
- Monthly Pricing
- Yearly Pricing
- Trial Period
- Student Limits
- Teacher Limits
- Campus Limits
- Storage Limits
- Feature Access
- Discount Coupons
- Subscription History
- Payment History
- Invoice Management

Additional modules:
- Platform Users
- Support Tickets
- Global Announcements
- Platform Settings
- Audit Logs
- Payment Settings
- System Health
- Usage Analytics

## 7. SCHOOL ADMIN MODULE

School Admin has complete administrative access to their own institute, subject to platform subscription limits.

Dashboard:
- Total Students
- Total Teachers
- Total Parents
- Total Employees
- Today's Attendance
- Absent Students
- Pending Admissions
- Pending Fees
- Monthly Income
- Monthly Expenses
- Upcoming Examinations
- Recent Activities

Institute Settings:
- School Name
- School Logo
- Slogan
- Address
- Contact Details
- Registration Number
- Academic Session
- Currency
- Timezone
- Language
- Theme Colors
- Document Branding

School Admin must be able to customize:
- Fee Voucher
- Salary Slip
- Student ID Card
- Employee ID Card
- Examination Report Card
- Certificates
- Admission Forms

All documents must automatically use the school's branding.

## 8. USER AND PERMISSION MANAGEMENT

Create a dynamic RBAC system.

Default roles:
- School Admin
- Principal
- Head Teacher
- Teacher
- Accountant
- Receptionist
- Parent
- Student

Create permissions for:
- View
- Create
- Edit
- Delete
- Approve
- Export
- Print
- Manage

School Admin can:
- Create custom roles
- Edit roles
- Assign permissions
- Assign roles to users
- Revoke permissions

Example:
Teacher can mark attendance but cannot delete finalized attendance records.

Accountant can generate fee vouchers but cannot edit examination marks.

Parent can only access their linked children.

## 9. STUDENT MANAGEMENT

Features:
- Student Admission
- Student Registration
- Admission Number
- Student Profile
- Student Photo
- Guardian Details
- Emergency Contact
- Previous School
- Documents
- Medical Information with restricted access
- Class Assignment
- Section Assignment
- Student ID Card
- Student Promotion
- Student Transfer
- Student Withdrawal
- Student History

Support bulk student import using CSV or Excel.

## 10. TEACHER AND STAFF MANAGEMENT

Features:
- Employee Registration
- Teacher Profile
- Employee ID
- Qualification
- Experience
- Assigned Subjects
- Assigned Classes
- Salary Structure
- Attendance
- Leave Records
- Documents
- Performance Records

Support non-teaching employees.

## 11. ACADEMIC MANAGEMENT

Modules:
- Academic Sessions
- Classes
- Sections
- Subjects
- Class Teachers
- Subject Teachers
- Class Capacity
- Student Enrollment
- Student Promotion

Support multiple academic sessions.

Historical records must remain available.

## 12. TIMETABLE AND DAILY ROSTER

Create timetable management.

Features:
- Weekly Timetable
- Period Management
- Subject Assignment
- Teacher Assignment
- Classroom Assignment
- Break Management
- Teacher Availability
- Conflict Detection
- Free Periods
- Substitute Teachers

Teacher Daily Roster:
- Assigned Classes
- Assigned Subjects
- Period Times
- Classrooms
- Daily Duties
- Assembly Duty
- Examination Duty
- Break Duty
- Substitution Duty

Prevent teacher and classroom scheduling conflicts.

## 13. ATTENDANCE MANAGEMENT

Support:
- Manual Attendance
- Class-wise Attendance
- Student Attendance
- Teacher Attendance
- Employee Attendance
- QR Attendance
- RFID Integration
- Biometric Fingerprint Integration

Attendance statuses:
- Present
- Absent
- Late
- Half Day
- Leave
- Excused

Implement:
- Daily Reports
- Monthly Reports
- Attendance Percentage
- Late Arrival Reports
- Attendance Correction Requests
- Approval Workflow
- Parent Notifications

Biometric integration must use a backend integration service or local device bridge.

Do not pretend that fingerprint hardware works through frontend-only code.

## 14. EXAMINATION MANAGEMENT

Features:
- Examination Creation
- Monthly Tests
- Weekly Tests
- Midterm
- Final Examination
- Practical Examination
- Examination Schedule
- Date Sheets
- Examination Rooms
- Invigilator Assignment
- Question Bank
- Question Paper Upload
- MCQs
- Short Questions
- Long Questions
- Marks Entry
- Marks Approval
- Result Publishing
- Grade Calculation
- Merit Lists
- Report Cards

Allow teachers to enter marks for assigned subjects and classes.

Allow authorized staff to approve and publish results.

## 15. HOMEWORK AND ASSIGNMENTS

Teachers can:
- Create Homework
- Create Assignments
- Upload Notes
- Upload PDFs
- Upload Learning Materials
- Set Submission Deadlines
- Review Submissions
- Provide Feedback
- Assign Grades

Students can:
- View Homework
- Submit Assignments
- Upload Files
- View Feedback
- Track Deadlines

Parents can view their children's homework and assignment progress.

## 16. TEACHER PORTAL

Create a separate teacher dashboard.

Dashboard:
- Today's Classes
- Today's Timetable
- Total Assigned Students
- Attendance Summary
- Pending Assignments
- Upcoming Examinations
- Assigned Duties
- Notifications

Teacher permissions:
- View Assigned Classes
- View Assigned Students
- Mark Attendance
- Create Homework
- Upload Lecture Notes
- Upload Assignments
- Enter Marks
- View Results
- Maintain Daily Class Diary
- Apply for Leave
- View Salary Slips
- View Personal Attendance

Class Diary fields:
- Date
- Class
- Subject
- Topic Covered
- Homework
- Class Performance
- Teacher Remarks

Parents should see relevant published diary entries.

## 17. PARENT PORTAL

Create a dedicated parent dashboard.

Support multiple children under one parent account.

Dashboard:
- Children
- Attendance
- Pending Fees
- Upcoming Exams
- Homework
- Recent Results
- Announcements
- Notifications

Features:
- Child Daily Diary
- Attendance History
- Attendance Percentage
- Homework
- Assignments
- Examination Results
- Progress Reports
- Fee Vouchers
- Payment History
- Leave Applications
- Teacher Communication
- Complaints
- Suggestions
- Complaint Tracking
- Parent-Teacher Meetings

Complaint statuses:
- Submitted
- Received
- Under Review
- Assigned
- In Progress
- Resolved
- Closed

Maintain complete complaint history.

## 18. ACCOUNTING AND FEE MANAGEMENT

Create a complete accounting module.

Fee Management:
- Fee Structures
- Class-wise Fees
- Student-wise Fees
- Monthly Fees
- Annual Fees
- Admission Fees
- Examination Fees
- Transport Fees
- Library Fees
- Discounts
- Scholarships
- Late Fines
- Outstanding Balances
- Fee Vouchers
- Fee Receipts
- Payment History

Voucher Generation:
- School Logo
- School Name
- Student Name
- Admission Number
- Class
- Section
- Fee Month
- Fee Breakdown
- Previous Balance
- Discount
- Fine
- Total Payable
- Due Date
- Payment Instructions

Accounting:
- Chart of Accounts
- Income
- Expenses
- Expense Categories
- Cashbook
- Bank Accounts
- General Ledger
- Accounts Receivable
- Accounts Payable
- Trial Balance
- Profit and Loss
- Balance Sheet
- Cash Flow

Implement financial transaction approval and audit history.

## 19. PAYROLL MANAGEMENT

Features:
- Employee Salary Structure
- Basic Salary
- Allowances
- Bonuses
- Deductions
- Salary Advances
- Loan Installments
- Overtime
- Monthly Payroll
- Payroll Approval
- Salary Slip Generation
- Payment History

Generate downloadable PDF salary slips using school branding.

## 20. HR AND LEAVE MANAGEMENT

Features:
- Employee Records
- Departments
- Designations
- Employee Documents
- Leave Types
- Leave Applications
- Leave Approvals
- Leave Balances
- Attendance Reports
- Employee Performance

## 21. NOTIFICATION SYSTEM

Create centralized notifications.

Channels:
- In-App
- Email
- SMS
- Push Notifications

Events:
- Student Absent
- Fee Due
- Fee Paid
- New Homework
- Assignment Deadline
- Examination Announced
- Results Published
- Complaint Updated
- Leave Approved
- New Announcement

Implement notification preferences.

## 22. REPORTING AND ANALYTICS

Create exportable reports.

Reports:
- Student Reports
- Teacher Reports
- Attendance Reports
- Fee Collection Reports
- Outstanding Fee Reports
- Expense Reports
- Salary Reports
- Examination Reports
- Academic Performance
- Admission Reports

Support:
- PDF Export
- Excel Export
- CSV Export
- Print

## 23. DATABASE REQUIREMENTS

Use PostgreSQL and Prisma.

Create normalized database schemas.

Core entities:
- Users
- Institutes
- Campuses
- Roles
- Permissions
- UserRoles
- Subscriptions
- Plans
- AcademicSessions
- Students
- Guardians
- Teachers
- Employees
- Classes
- Sections
- Subjects
- Timetables
- Attendance
- AttendanceDevices
- Exams
- ExamSubjects
- Marks
- Results
- Assignments
- Submissions
- FeeStructures
- FeeVouchers
- FeePayments
- Accounts
- Transactions
- Expenses
- Payrolls
- SalarySlips
- Complaints
- Notifications
- Documents
- AuditLogs

Use proper:
- Primary Keys
- Foreign Keys
- Unique Constraints
- Indexes
- Relationships
- Timestamps
- Tenant Identifiers

Never expose one institute's records to another institute.

## 24. SECURITY REQUIREMENTS

Implement:
- Password Hashing
- Secure Authentication
- Refresh Token Rotation
- Session Revocation
- RBAC
- Tenant Isolation
- API Rate Limiting
- Input Validation
- File Validation
- Audit Logs
- Secure File Access
- Financial Approval Workflows
- Backup Strategy

Protect sensitive student and financial information.

## 25. DEVELOPMENT RULES

Follow these rules throughout development:

1. Build real functional features, not static UI demonstrations.
2. Never use fake buttons.
3. Never leave unfinished navigation links.
4. Every form must have validation.
5. Every table must support appropriate filtering and pagination.
6. Every important action must have feedback.
7. Use reusable components.
8. Maintain strict TypeScript types.
9. Use modular architecture.
10. Keep frontend and backend separated.
11. Use environment variables for secrets.
12. Never hardcode credentials.
13. Never expose secrets in frontend code.
14. Use database migrations.
15. Create realistic seed data for development.
16. Implement loading, error and empty states.
17. Maintain API documentation.
18. Add automated tests.
19. Keep code readable and maintainable.
20. Do not claim a feature is complete until it has been implemented and tested.

## 26. EXPECTED FINAL PRODUCT

Deliver:
- Complete Vue frontend
- Complete NestJS backend
- PostgreSQL database
- Prisma schema
- Database migrations
- Authentication
- All role-based portals
- Multi-tenant architecture
- Subscription management
- School branding
- Academic modules
- Financial modules
- Attendance management
- Reporting
- API documentation
- Automated tests
- Docker configuration
- Installation documentation

The application must be production-oriented, responsive, secure, and scalable.

IMPORTANT:
Do not attempt to implement the entire application in one response.

First inspect the project directory and existing code.

Then create a detailed implementation plan.

Develop the application phase by phase.

After each phase:
- Verify the implementation.
- Run TypeScript checks.
- Run linting.
- Run relevant tests.
- Fix errors.
- Update project documentation.
- Report completed features.
- Identify remaining tasks.

Never silently skip requirements.

Prioritize working functionality, clean architecture, security, and maintainability over development speed
