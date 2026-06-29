# Project Manager

A split project management app with a Node.js/Express backend and a Vite/React frontend. The backend handles authentication, project collaboration, task tracking, notes, file uploads, and email workflows backed by MongoDB, JWT cookies, AWS SES, and AWS S3.

## Overview

This repository contains two separate applications:

- Backend API at the repository root
- Frontend app in `frontend/projectManager-frontend`

The backend is the core of the system today. It exposes REST APIs for user auth, projects, members, tasks, subtasks, notes, and health checks. The frontend is a Vite React app that can be developed independently against the API.

## Features

- User registration with OTP email verification
- Login, logout, current-user lookup, forgot-password, and reset-password flows
- Project creation, listing, update, and deletion
- Project member management with role-based permissions
- Task creation, editing, deletion, and subtask management
- Project notes CRUD
- File attachments for tasks through Multer and S3
- Email delivery through AWS SES
- MongoDB persistence through Mongoose
- JWT-based protected routes with cookie support

## Tech Stack

- Node.js
- Express 5
- MongoDB and Mongoose 9
- JWT authentication
- Cookie-based session handling
- CORS
- Multer
- AWS SDK for S3 and SES
- React 19
- Vite

## Project Structure

```text
projectManager/
├── src/
│   ├── app.js
│   ├── index.js
│   ├── controllers/
│   ├── db/
│   ├── middlewares/
│   ├── models/
│   ├── routes/
│   ├── utils/
│   └── validators/
├── public/
└── frontend/
	└── projectManager-frontend/
```

## Getting Started

### Prerequisites

- Node.js 20 or newer is recommended
- MongoDB connection string
- AWS credentials with SES and S3 access if you want email and attachment support

### Install Backend Dependencies

```bash
npm install
```

### Install Frontend Dependencies

```bash
cd frontend/projectManager-frontend
npm install
```

## Environment Variables

Create a `.env` file in the repository root for the backend:

```env
PORT=3000
MONGO_URI=your_mongodb_connection_string
ACCESS_TOKEN_SECRET=your_access_token_secret
ACCESS_TOKEN_EXPIRY=1d
CORS_ORIGIN=http://localhost:5173
CLIENT_URL=http://localhost:5173

AWS_REGION=your_aws_region
AWS_ACCESS_KEY_ID=your_access_key_id
AWS_SECRET_ACCESS_KEY=your_secret_access_key
AWS_S3_BUCKET=your_s3_bucket_name
SES_FROM_EMAIL=noreply@yourdomain.com
```

Notes:

- `CORS_ORIGIN` can accept a comma-separated list if you want to allow multiple origins.
- `CLIENT_URL` is used when generating links inside emails.
- `SES_FROM_EMAIL` defaults to `noreply@projectmanager.page` if not provided.

## Running the App

### Backend

```bash
npm run dev
```

This starts the Express server with Nodemon.

To run without Nodemon:

```bash
npm start
```

### Frontend

```bash
cd frontend/projectManager-frontend
npm run dev
```

The Vite app runs on the default Vite port, usually `http://localhost:5173`.

## API Overview

Base path: `/api/v1`

### Health Check

- `GET /api/v1/healthcheck`

### Auth

- `POST /api/v1/auth/register`
- `POST /api/v1/auth/verify-otp`
- `POST /api/v1/auth/resend-otp`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/forgot-password`
- `POST /api/v1/auth/reset-password/:resetToken`
- `POST /api/v1/auth/logout`
- `GET /api/v1/auth/current-user`

### Projects

All project routes require authentication.

- `GET /api/v1/projects`
- `POST /api/v1/projects`
- `GET /api/v1/projects/:projectId`
- `PUT /api/v1/projects/:projectId`
- `DELETE /api/v1/projects/:projectId`

### Project Members

- `GET /api/v1/projects/:projectId/members`
- `POST /api/v1/projects/:projectId/members`
- `PUT /api/v1/projects/:projectId/members/:userId`
- `DELETE /api/v1/projects/:projectId/members/:userId`

### Project Notes

- `GET /api/v1/projects/:projectId/notes`
- `POST /api/v1/projects/:projectId/notes`
- `PUT /api/v1/projects/:projectId/notes/:noteId`
- `DELETE /api/v1/projects/:projectId/notes/:noteId`

### Tasks and Subtasks

- `GET /api/v1/projects/:projectId/tasks`
- `POST /api/v1/projects/:projectId/tasks`
- `GET /api/v1/projects/:projectId/tasks/:taskId`
- `PUT /api/v1/projects/:projectId/tasks/:taskId`
- `DELETE /api/v1/projects/:projectId/tasks/:taskId`
- `POST /api/v1/projects/:projectId/tasks/:taskId/subtasks`
- `PUT /api/v1/projects/:projectId/tasks/:taskId/subtasks/:subtaskId`
- `DELETE /api/v1/projects/:projectId/tasks/:taskId/subtasks/:subtaskId`

## Data Models

The backend currently uses these core models:

- User
- Project
- ProjectMember
- Task
- Subtask
- ProjectNote

## Permission Model

The API uses JWT authentication and project-level permission checks.

- Protected routes require a valid access token
- Admin-only actions are enforced for sensitive project and member operations
- Project access is filtered through middleware before controller logic runs

## File Uploads

Task routes support file attachments through Multer. Uploaded files are stored in S3, and the backend can also generate presigned download URLs.

## Email Workflows

The backend sends emails for:

- Registration OTP verification
- Password reset requests
- Member added notifications
- Member removed notifications
- Member role updates

## Development Notes

- The backend uses `express.json()` and `express.urlencoded()` with a `16kb` limit.
- Static files are served from `public/`.
- CORS is configured with credentials enabled for the frontend origin.
- The frontend is currently a separate Vite app and is not yet fully wired into the backend UI flow.

## Contributing

1. Create a feature branch.
2. Make your changes.
3. Run the backend and frontend locally.
4. Verify the relevant API flows.
5. Open a pull request with a clear summary.

## License

ISC
