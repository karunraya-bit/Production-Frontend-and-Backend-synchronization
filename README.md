# To-Do List REST API

A REST API for creating and managing tasks with Express, MongoDB, and Mongoose.
Each task has a required title, optional description and due date, an `isCompleted`
status, and automatically generated timestamps. MongoDB generates the task ID; the
API returns it as `id`.

## Requirements

- Node.js 18 or newer
- MongoDB running locally, or a MongoDB Atlas database
- Postman (for testing the API)

## Setup

Open PowerShell in the project folder and install the server dependencies:

```powershell
Copy-Item .\Server\.env.example .\Server\.env
cd .\Server
npm install
```

Copy `Server/.env.example` to `Server/.env`, then set your MongoDB connection
string and a private JWT signing key:

```env
PORT=4005
MONGO_URL=mongodb://localhost:27017/tasksDB
JWT_SECRET=replace-with-a-long-random-secret
UI_URI=http://localhost:5173
```

`MONGO_URL` must be a MongoDB connection string. For MongoDB Atlas, use your Atlas
connection string and database name instead. `JWT_SECRET` must be a long,
random, stable value; `UI_URI` must match the frontend origin. Keep real
credentials private: do not commit or upload the local `.env` file to the public
GitHub repository. The root `.gitignore` excludes `.env` files.

Generate a strong JWT key locally with Node.js:

```powershell
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

Use the generated value for `JWT_SECRET` and keep it private. Never use a
temporary or publicly shared key for a deployed application. When the API starts,
`MongoDB Connected: ...` confirms that the database connection initialized.

## Run the API

Run the development server from the `Server` folder:

```powershell
npm run dev
```

For normal startup without Nodemon, use `npm start`. The API connects to MongoDB
before listening. A successful start prints the MongoDB host and the server URL:
`http://localhost:4005`. If the connection configuration is missing or MongoDB
cannot be reached, the server reports the error and exits.

## API endpoints

All endpoints use the base URL `http://localhost:4005`.

| Method | Path | Purpose | Success |
| --- | --- | --- | --- |
| POST | `/api/auth/signup` | Create an account | 201 Created |
| POST | `/api/auth/login` | Sign in and receive a JWT | 200 OK |
| POST | `/api/tasks` | Create one task | 201 Created |
| GET | `/api/tasks` | Get all tasks | 200 OK |
| GET | `/api/tasks?completed=true` | Get completed tasks | 200 OK |
| GET | `/api/tasks?completed=false` | Get incomplete tasks | 200 OK |
| GET | `/api/tasks/:id` | Get one task by ID | 200 OK |
| PATCH | `/api/tasks/:id` | Update one or more task fields | 200 OK |
| DELETE | `/api/tasks/:id` | Delete a task | 204 No Content |

POST and PATCH requests with JSON bodies should use `Content-Type: application/json`.
Every `/api/tasks` request requires `Authorization: Bearer <token>`. Signup and
login are public. Task records are scoped to the authenticated user; users cannot
read, update, or delete another user's tasks.
POST creates one task per request. To add multiple tasks, send a separate POST for
each one; GET all returns them together as a JSON array.

Example POST body:

```json
{
  "title": "Read a book before bed",
  "description": "Read one chapter for about 30 minutes",
  "isCompleted": false,
  "dueDate": "2026-12-20T12:00:00.000Z"
}
```

Do not include `id`, `createdAt`, or `updatedAt` when creating a task; the API
generates those values. To update a task, send only the fields to change in the
PATCH body, for example:

```json
{
  "isCompleted": true
}
```

Validation errors and malformed IDs return `400 Bad Request`. A task that does not
exist returns `404 Not Found`; deleting an existing task returns `204 No Content`.
Unexpected server errors return a generic `500 Internal Server Error` response.

## Postman collection

Import [`To-Do API.postman_collection.json`](./To-Do%20API.postman_collection.json)
into Postman. The collection includes sample create requests, list and completion
filter requests, read-by-ID, update, delete, deleted-task, and missing-title
validation requests.

The ID-based requests contain sample MongoDB IDs from the local test database.
When testing against a different database, first create a task, copy its returned
`id`, and replace the ID in the GET, PATCH, or DELETE request URL. Run the shopping
task POST again before testing its DELETE request; after deleting it, the follow-up
GET should return `404 Not Found`.

## Database collection

Mongoose stores user documents in the `users` collection and task documents in
the `tasks` collection in the database named by `MONGO_URL` (the local example
above uses `tasksDB`). Each task stores its owner's user ID. Existing task
documents created before ownership was added do not appear in user task lists;
back them up and assign an owner before migrating them if they need to be kept.

## Frontend

From a second terminal:

```powershell
cd .\todo-ui
npm install
npm run dev
```

Vite proxies `/api` requests to `http://localhost:4005`. To use a different API
base URL, set `VITE_API_BASE_URL` in `todo-ui/.env` and restart Vite. The JWT is
stored in browser local storage and attached to API requests as a Bearer token.
It remains available after a page refresh and is removed when the user signs out.
The dashboard routes redirect unauthenticated users to the login page, and the
API independently verifies the JWT before accessing task data.
