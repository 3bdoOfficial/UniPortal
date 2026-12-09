# UniPortal

UniPortal is a university services portal. Students browse the services the university offers (for example an enrollment certificate or a replacement ID card), send requests, and follow their status. Staff create and manage the services and review the incoming requests.

Built as the team project for CS 309 (University Projects).

## Tech Stack

| Layer        | Technology                                         |
| ------------ | -------------------------------------------------- |
| Frontend     | React 19, Vite, React Router, Axios                |
| Backend      | Node.js, Express 5                                 |
| Database     | MongoDB (MongoDB Atlas) with Mongoose              |
| Auth         | JWT (JSON Web Tokens), bcrypt for password hashing |
| File uploads | Multer (payment receipt images)                    |

## Features

### Student

- Register and log in with a student account
- View and edit the profile
- Browse and search the services catalog
- View service details and add services to the cart
- Submit service requests (with uploaded payment receipt when the service has a fee)
- View, edit (while pending), cancel, and delete own requests
- Add, edit, and delete own reviews

### Staff

- Log in from a separate staff login page
- Create, edit, and delete services, and build each service's request form
- Activate or deactivate services
- View incoming requests and update their status (Pending, In Review, Approved, Rejected, Completed) with a staff note

### Admin

- Log in from a separate admin login page
- Create staff accounts

### General

- Role-based access: protected routes in the frontend and `protect` / `authorize` middleware in the backend
- Reviews page visible to everyone, writable by students only

## Project Structure

```
UniPortal/
├── backend/    Express API (models, controllers, routes, middlewares, seeds)
└── frontend/   React app (pages, components, services, context)
```

## Getting Started

### Prerequisites

- Node.js 18 or newer
- A MongoDB database (a free MongoDB Atlas cluster works)

### 1. Clone the repository

```bash
git clone https://github.com/3bdoOfficial/UniPortal.git
cd UniPortal
```

### 2. Run the backend

```bash
cd backend
npm install
```

Create a `.env` file from the example and fill in your own values:

```bash
cp .env.example .env
```

On Windows PowerShell use `copy .env.example .env`.

| Variable                                                               | Meaning                                                      |
| ---------------------------------------------------------------------- | ------------------------------------------------------------ |
| `PORT`                                                                 | Backend port (default 5000)                                  |
| `NODE_ENV`                                                             | Environment name (development or production)                 |
| `CLIENT_URL`                                                           | Frontend URL allowed by CORS (default http://localhost:5173) |
| `MONGODB_URI`                                                          | Your MongoDB connection string                               |
| `JWT_SECRET`                                                           | Any long random string used to sign tokens                   |
| `JWT_EXPIRES_IN`                                                       | Token lifetime (default 7d)                                  |
| `ADMIN_FIRST_NAME`, `ADMIN_LAST_NAME`                                  | Name of the first admin account                              |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`                                        | Credentials for the first admin account                      |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Cloudinary account used to store uploaded images             |
| `CLOUDINARY_URL`                                                       | Cloudinary folder where uploads are saved                    |

Optional seed scripts:

```bash
npm run seed:admin      # creates the first admin account
npm run seed:services   # inserts the initial services
```

Start the server:

```bash
npm run dev
```

The API runs on http://localhost:5000. Health check: http://localhost:5000/api/health

### 3. Run the frontend

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

The app runs on http://localhost:5173.

By default the frontend calls `http://localhost:5000/api`. To point it to another backend, create `frontend/.env` with:

```
VITE_API_BASE_URL=https://your-backend-url/api
```

## API Overview

| Route                | Description                                                                        |
| -------------------- | ---------------------------------------------------------------------------------- |
| `/api/auth`          | Register, login, get and update profile                                            |
| `/api/services`      | Public service list and details; staff create, update, delete                      |
| `/api/requests`      | Student requests; staff manage requests                                            |
| `/api/reviews`       | Read reviews; students add, edit, delete                                           |
| `/api/admin`         | Admin creates staff accounts                                                       |
| `/api/health`        | Server health check                                                                |
| `/api/announcements` | Announcements shown on the home page; public read, staff create, update and delete |

## Live Demo

- **Website:** https://uni-portal-rouge.vercel.app/
- **Frontend:** https://github.com/3bdoOfficial/UniPortal/tree/main/frontend
- **Backend:** https://github.com/3bdoOfficial/UniPortal/tree/main/backend
  
## Team

- Hadeer Ebrahim Mossad
- Mai Gamal Mohammed
- Salma Mohammed Ahmed
- Nouran Yahya Shata
- Abdelrahman Ashraf Mohammed
- Mohammed Adel Mohammed
