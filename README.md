# DeployPulse

DeployPulse is a lightweight deployment and incident tracking dashboard. It helps a small engineering team record releases, monitor deployment health, and connect incidents to the deployments that caused or exposed them.

**Public repository:** [github.com/Umashankar12345/deploypulse](https://github.com/Umashankar12345/deploypulse)

**Live demo:** Not hosted yet. Follow the local setup below to run the application.

## 1. Project Name and Description

DeployPulse provides one place to review recent deployments across development, staging, and production. Teams can record service versions and release notes, update deployment statuses, and track linked incidents through resolution.

## 2. Features and Functionality

- Create, read, update, and delete deployments.
- Filter deployments by environment and status; search by service, version, deployer, or notes.
- Track deployment outcomes: success, failed, rolled back, or in progress.
- View summary metrics for total deployments, success rate, and active incidents.
- Compare deployment counts across production, staging, and development.
- Preview release notes in the deployment table.
- Update deployment status with immediate dashboard metric updates and feedback.
- Report incidents linked to deployments, track severity and status, and mark incidents as investigating or resolved.
- Cascade-delete incidents when their deployment is deleted.
- Validate deployment inputs, MongoDB ObjectIds, and API request bodies.
- Show loading, error, empty, and API-health states in the dashboard.
- Confirm before deleting a deployment.
- Seed six sample deployments and two linked incidents for a populated demo.

## 3. Technologies Used

- **Frontend:** React 18, Vite 6, JavaScript, CSS
- **Backend:** Node.js, Express 5, Mongoose 9
- **Database:** MongoDB
- **Supporting packages:** CORS, dotenv, Morgan, Nodemon

## 4. Application Architecture

The React client calls the Express REST API. Controllers validate requests and use Mongoose models to read and write MongoDB documents.

```mermaid
flowchart LR
  Browser[React + Vite dashboard] -->|HTTP / JSON| API[Express API]
  API --> DeploymentRoutes[/api/deployments]
  API --> IncidentRoutes[/api/incidents]
  DeploymentRoutes --> DeploymentController[Deployment controller]
  IncidentRoutes --> IncidentController[Incident controller]
  DeploymentController --> DeploymentModel[Deployment model]
  IncidentController --> IncidentModel[Incident model]
  DeploymentModel --> MongoDB[(MongoDB)]
  IncidentModel --> MongoDB
```

The active API includes:

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Check API availability |
| `GET`, `POST` | `/api/deployments` | List/filter or create deployments |
| `GET`, `PUT`, `PATCH`, `DELETE` | `/api/deployments/:id` | Read, update, or delete a deployment |
| `GET`, `POST` | `/api/incidents` | List/filter or create incidents |
| `GET`, `PUT`, `PATCH`, `DELETE` | `/api/incidents/:id` | Read, update, or delete an incident |

Incident records reference their deployment through `deploymentId`. Deleting a deployment also deletes its linked incidents.

## 5. Setup and Installation

### Prerequisites

- Node.js 20 or newer and npm
- A running MongoDB instance

Clone the repository and enter the project directory:

```powershell
git clone https://github.com/Umashankar12345/deploypulse.git
cd deploypulse
```

Create local environment files from the examples:

```powershell
Copy-Item server\.env.example server\.env
Copy-Item client\.env.example client\.env
```

The backend `.env` uses `PORT=5000` and `MONGO_URI=mongodb://127.0.0.1:27017/deploypulse` by default. Change `MONGO_URI` if your MongoDB instance uses a different connection string. The client defaults to `VITE_API_URL=http://localhost:5000`.

Install dependencies from each application directory:

```powershell
cd server
npm install
cd ..\client
npm install
cd ..
```

## 6. Running the Application

Start MongoDB first. Then use two PowerShell terminals from the repository root.

**Terminal 1 — backend:**

```powershell
cd server
npm run dev
```

To load or refresh the sample data, run `npm run seed` from `server\` before or while the API is running. The seed script upserts the six named demo deployments and two linked incidents; it does not clear the database.

**Terminal 2 — frontend:**

```powershell
cd client
npm run dev
```

Open the Vite URL shown in the terminal, usually [http://localhost:5173](http://localhost:5173). Check the API at [http://localhost:5000/api/health](http://localhost:5000/api/health); a healthy server returns `{"status":"ok"}`.

## 7. Screenshots and Demonstration

The screenshots below were captured from the running application with sample data.

### Dashboard

![DeployPulse dashboard showing deployment metrics, environment counts, release form, health status, and deployment table](./screenshots/dashboard-overview.png)

### Linked incident

![Incident modal showing an open incident linked to the payment-gateway deployment](./screenshots/linked-incidents.png)

### Form validation

![Deployment form showing inline errors for missing service name, invalid version, and missing deployer](./screenshots/form-validation.png)

There is no hosted demo at this time; use the local run instructions above.

## 8. AI Development Experience

I used the Code0 VS Code extension as a development assistant to trace the application flow, review related frontend and backend behavior, and identify validation and data-integrity issues. I checked suggestions against the source, ran the application and build, and verified key behavior with API and browser checks before including the changes.

## 9. Specific Tasks Where I Used Code0 (4 Tasks)

1. **Create Deployment End-to-End Flow Trace**
   - **How Code0 helped:** Traced `DeploymentForm.jsx` → `App.jsx` (`POST /api/deployments`) → `deploymentRoutes.js` → `deploymentController.js` → `Deployment` Mongoose model.
   - **Independently verified:** Confirmed all field names (`serviceName`, `version`, `environment`, `status`, `deployedBy`, `notes`) matched with no mismatches and that `timestamps: true` and default `in-progress` status worked. Also noted that `GET /api/deployments/:id` and `PUT /api/deployments/:id` exist on the API but aren't called by the current UI.
   - **Outcome:** Verified consistent frontend-to-database data flow and documented unused endpoints cleanly.

2. **Incident Linkage & Orphaned Record Audit**
   - **How Code0 helped:** Checked `Incident` references (`deploymentId`) against `deleteDeployment` in `deploymentController.js:64–69` and frontend state in `App.jsx:110–113`.
   - **Independently verified:** Confirmed that deleting a Deployment left its Incidents orphaned, which didn't crash the UI (thanks to null checks) but inflated the Active Incidents stat count.
   - **Outcome:** Added cascade deletion (`Incident.deleteMany`) on backend delete and synced frontend state filtering so Active Incidents remains accurate.

3. **Validation & Error-Handling Audit**
   - **How Code0 helped:** Reviewed shared error middleware and controllers (`deploymentController`, `incidentController`, `releaseController`, `serviceController`, `server.js`).
   - **Independently verified:** Confirmed consistent `{ error }` responses (`400`, `404`, `409`, `500`), and verified the finding that `releaseController.createRelease` could throw a `500 TypeError` on a missing/null `req.body` before validation.
   - **Outcome:** Added an explicit `req.body` guard returning `400` in `createRelease`, and documented remaining minor gaps (`serviceController` query validation, `app.listen` error handler) under Known Limitations.

4. **Git Tree & Pre-Submission Hygiene Check**
   - **How Code0 helped:** Used Code0's Command Palette (`CodeZero: Git Tree`) to review commit history and diffs.
   - **Independently verified:** Confirmed `.env`, `node_modules`, and database credentials are excluded by `.gitignore` and that `.env.example` templates are committed.
   - **Outcome:** Clean public repository ready for evaluation.

### Known Limitations

- Only deployment and incident routes are mounted by the current Express app. Service and release controller/route modules are present in the repository but are not active API endpoints.
- The service controller does not validate query filters, and the server does not register a dedicated `app.listen` error handler.
- `npm test` is currently a placeholder; automated test coverage has not been added.
- Authentication and hosted deployment are outside this project's scope.
