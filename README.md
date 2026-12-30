# Student Management System

A single-page web app to manage students, departments and attendance.
React (Vite) + Node.js/Express REST API + MySQL.

## 1. Requirements
- Node.js 22.12 or newer (24 LTS recommended)
- MySQL 8 and MySQL Workbench
- Postman (optional, for API testing)

## 2. Database setup
In MySQL Workbench: **File > Open SQL Script**, choose `database/database.sql`, then run the whole script (lightning icon).
Command line alternative (Git Bash, macOS, Linux), from the project root:

    mysql -u root -p < database/database.sql

The script creates `student_management_db` with 5 departments, 6 students and 4 days of sample attendance.
To start empty, delete the "Sample data" part before running it.

## 3. Install and run
Terminal 1 (backend):

    cd backend
    npm install
    cp .env.example .env      # then open .env and set DB_PASSWORD
    npm run dev

Terminal 2 (frontend):

    cd frontend
    npm install
    npm run dev

Open http://localhost:5173. The API runs at http://localhost:5000.

In Windows Command Prompt use `copy .env.example .env` instead of `cp`.
The frontend needs no `.env` file unless the API address changes (see `frontend/.env.example`).
If you change the backend `PORT`, set `VITE_API_URL` to match. If the frontend port changes, set `CLIENT_ORIGIN`.

## 4. Architecture

    React page --(JSON over HTTP, Axios)--> Express routes --> validation --> controllers --> MySQL

React never connects to MySQL. Every response has the same shape:

    { "success": true,  "message": "...", "data": ... }
    { "success": false, "message": "..." }

| Folder or file | Purpose |
|---|---|
| `backend/server.js` | Starts Express, CORS, JSON parsing, routes |
| `backend/config/db.js` | MySQL connection pool |
| `backend/routes/` | URL to controller mapping |
| `backend/controllers/` | SQL queries and business rules |
| `backend/middleware/` | Input validation and error responses |
| `frontend/src/App.jsx` | The single page and its shared state |
| `frontend/src/components/` | One component per section, plus dialogs |
| `frontend/src/services/` | API calls and helpers |
| `frontend/src/styles/` | Glassmorphism and responsive CSS |
| `database/database.sql` | Tables, constraints, indexes, sample data |

## 5. Database relationships
- One department has many students (`students.department_id`). A department with students cannot be deleted.
- One student has many attendance records (`attendance.student_id`). Deleting a student deletes their records.
- `UNIQUE (student_id, attendance_date)` allows one record per student per day.

## 6. Workflow
1. Add departments, then register students.
2. In **Attendance**, choose date, department and semester, mark students and save.
   Saving the same date again updates the records instead of duplicating them.
3. Use **Attendance reports** for daily, monthly, date range, student and department reports.
   Change a status in the history table to correct it.

Attendance percentage = present days / recorded days x 100.
It shows "No records" when nothing is recorded, and a warning below 75%.

## 7. API reference
| Method | URL | Notes |
|---|---|---|
| GET | `/api/students` | Optional `search`, `department_id`, `semester` (can be combined) |
| GET, PUT, DELETE | `/api/students/:id` | |
| POST | `/api/students` | name, enrollment, department_id, semester, email, phone, admission_date |
| GET, POST | `/api/departments` | POST: department_name, department_code |
| GET, PUT, DELETE | `/api/departments/:id` | |
| POST | `/api/attendance` | attendance_date, records: [{student_id, status}] (one transaction) |
| GET | `/api/attendance` | Optional `date`, `from`, `to`, `month`, `department_id`, `semester`, `student_id` |
| PUT | `/api/attendance/:id` | status: Present or Absent |
| GET | `/api/attendance/student/:id` | Optional `from`, `to` |
| GET | `/api/attendance/department/:id` | Optional `from`, `to` |
| GET | `/api/attendance/report` | `date`, `month` (YYYY-MM) or `from` and `to` |
| GET | `/api/dashboard/stats` | Optional `date` for present and absent counts |
| GET | `/api/dashboard/departments` | Students and attendance per department |
| GET | `/api/dashboard/recent-students` | Last 5 registrations (API only) |

Status codes: 200 OK, 201 created, 400 invalid input, 404 not found, 409 conflict, 503 database unavailable.

## 8. Testing with Postman
Import `postman_collection.json` (**Import** button), start the backend, then send the requests.
Things to check:
- Send "Add student" twice: the second returns 409.
- Send "Delete department 1": returns 409 because it has students.
- Send "Save attendance" twice: still one record per student for that date.
- Change the phone to `12`: returns 400.
- Stop MySQL and call "List students": returns 503.

## 9. Security and limits
- All SQL uses `?` parameters, and the server validates every request.
- Database credentials stay in `backend/.env`, which Git ignores.
- **There is no login.** Run it on your own computer only. Add authentication before putting it online.
- Department reports group a student's whole history under their current department.

## 10. Common problems
| Problem | Fix |
|---|---|
| "Database is unavailable" | Start MySQL and check `backend/.env` |
| "Cannot reach the server" | Start the backend; open the page at http://localhost:5173 |
| Port 5000 already in use | Change `PORT` and `VITE_API_URL` (macOS AirPlay uses 5000) |
| PowerShell blocks `npm` | Use Command Prompt or Git Bash |
