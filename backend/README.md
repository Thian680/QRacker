# QRacker Backend

Express 5 + MySQL API for the QRacker QR attendance tracker.

## Setup

```bash
cd backend
npm install
cp .env.example .env     # then edit DB_*, JWT_SECRET, ADMIN_PASSWORD
npm run db:init          # creates the database and tables
npm run db:seed          # creates the admin account from ADMIN_* in .env
npm run dev              # http://localhost:5000
```

## Install commands (`npm install` already covers these)

```bash
npm install express cors helmet dotenv mysql2 bcrypt jsonwebtoken multer nodemailer express-validator express-rate-limit
npm install -D nodemon
```

## API

Everything except register, login, and health needs `Authorization: Bearer <token>`.

| Method | Route | Who | What |
|---|---|---|---|
| POST | /api/auth/register | public | multipart: student_id, last_name, first_name, email, year_level, password, id_photo, selfie |
| POST | /api/auth/login | public | `{ identifier, password }` (student ID or email) |
| GET | /api/auth/me | any | current user |
| GET | /api/users/stats | admin | dashboard counts |
| GET | /api/users | admin | `?status=pending or approved`, `year_level`, `search` |
| GET | /api/users/:id/photos/id or selfie | admin | view a pending photo |
| POST | /api/users/:id/approve | admin | approve (ID photo deleted, selfie kept as avatar) |
| POST | /api/users/:id/reject | admin | reject (photos and row deleted), optional `{ reason }` |
| DELETE | /api/users/:id | admin | remove a student |
| GET, POST | /api/sessions | admin | list, create |
| GET, PUT, DELETE | /api/sessions/:id | admin | read, update, delete |
| POST | /api/sessions/:id/regenerate-token | admin | new QR token |
| POST | /api/attendance/scan | student | `{ token }`: the QR content, or the 8-character code a student typed |
| GET | /api/attendance/me | student | own history |
| GET | /api/attendance/session/:sessionId | admin | all students with status, sorted by year level then surname |
| GET | /api/attendance/session/:sessionId/export | admin | downloads the attendance sheet as a Word (.docx) file |
| PUT | /api/attendance/session/:sessionId/student/:userId | admin | manual override `{ status, remarks }` |
| DELETE | /api/attendance/session/:sessionId/student/:userId | admin | clear a record |

Approved avatars are served from `/uploads/avatars/<file>`. ID photos are never public.

## Student ID format

IDs look like `ESU-PAGA-1234-12345`. Students may type just `1234-12345`: the server always stores the full form, and
login accepts either form.

## Session codes

Each session has an 8-character code (letters and numbers, no 0/O/1/I). It is what the QR code contains, and students
without a camera can type it on the Scan page. Spaces, dashes, and lowercase are ignored.

## Emails (approved / rejected)

Emails are only sent when `SMTP_HOST` is set in `.env`. If it is empty, the email text is printed in the backend
terminal instead, which is what you see in local development. To send real emails with Gmail:

1. Turn on 2-Step Verification for the Google account, then create an App Password.
2. In `.env`: `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=587`, `SMTP_USER=<your gmail>`, `SMTP_PASS=<the app password>`,
   `SMTP_FROM="QRacker <your gmail>"`.
3. Restart the backend.

Railway's Free, Trial, and Hobby plans block outgoing SMTP, so emails will not send from a deployed server on those plans.

## Upgrading an older database

If your `qracker` database was created before surnames were added, run `database/migrations/001-add-name-columns.sql`
once in phpMyAdmin (SQL tab).
