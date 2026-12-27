# SplitEasy — shared expenses and Settle Up

A MERN app for sharing costs across a group. Add registered friends or manual participants, record who paid, and see the payments that bring everyone back to zero. Built for the CodGen Week 4 project.

**Live app** — pending Vercel deployment  
**Backend health** — pending Render deployment

## Run locally on Windows

Use Node.js 24 and npm. The React app is at the repository root. The Express app is in backend. Open two PowerShell terminals in this folder.

1. Copy your existing backend .env privately into backend, or copy backend/.env.example to backend/.env and fill it in. Use a separate test database for demos. MONGO_URI must point to a MongoDB replica set (Atlas supports the invitation transactions). Use a random JWT_SECRET of at least 64 characters. Set CLIENT_URL to http://localhost:5173 with no trailing slash. Leave PORT as 5000 locally. Never commit credentials.
2. In terminal one run the following commands.

~~~powershell
Set-Location backend
npm ci
npm start
~~~

3. In terminal two run the commands below. The local API defaults to http://localhost:5000. If you change that address, copy .env.example to .env at the root, adjust VITE_API_URL and restart Vite.

~~~powershell
npm ci
npm test
npm run dev -- --port 5173 --strictPort
~~~

Open http://localhost:5173 and check http://localhost:5000/api/health. The health route returns HTTP 200 and {"status":"ok"} while connected. Run npm run build at the root for a production build. Do not run the legacy expense migration as a setup step.

## Try the sample

Register a test account with display name Aman. Create Weekend trip, then add Riya and Karan as manual members. Record Dinner for ₹900 paid by Aman and Snacks for ₹300 paid by Riya. Each person owes a share of ₹400. Karan pays Aman ₹400 and Riya pays Aman ₹100. A new group with no expenses shows All settled.

## Screenshots from a local test run

![Dashboard](docs/dashboard.png)
![Balances and payments](docs/settlements.png)
[Mobile Settle Up](docs/mobile.png)

## Design and access

- JWT sessions last one hour. The browser stores the token in session storage. Users see groups they belong to. Admins can add and archive manual participants and invite registered accounts. Invitations appear under My groups after refresh. There is no outbound email service. Link invitations are available through the existing API.
- Group members can add, edit and delete shared expenses. Search, date filters, CSV export, a browser-local monthly budget and category analytics are included.
- GET /api/groups/:id/settlements requires a Bearer token and membership. It returns total, average share, individual balances, payments and the group's dashboard data in rupees. The server uses integer paise, allocates any remaining paise in roster order and repeatedly matches the largest debtor and creditor. The displayed average can differ from individual shares by one paisa.
- Splits apply to the current roster, including registered members and active manual participants. Changing membership recalculates past shares. Expenses store payer names. A historical payer stays in the split until their expenses are reassigned. Use distinct display names and check older groups before relying on results. The app labels duplicate names with a suffix. There is no automatic conversion of guests to registered users.
- Mark as Paid is a temporary checklist. It resets on refresh, group changes or ledger updates and does not transfer money or change balances. The monthly budget is local to this browser and group.
- npm test runs six server tests and the original eight client utility tests. The UI uses the server's calculation. The older client utility returns paise and is retained for regression testing only.

## Deployment checklist

1. Commit the extracted project contents in the repo root, including both package-lock files, both .env.example files and docs. Verify neither .env is tracked. Preserve your original local work in a backup or branch before replacing it.
2. On Render create a Node web service with root backend, build npm ci, start npm start, health path /api/health. Set MONGO_URI, JWT_SECRET, NODE_ENV=production and CLIENT_URL to the exact Vercel origin. Use the service-provided port. Allow the service's outbound addresses in Atlas and use a dedicated database user.
3. On Vercel select the repo root and Vite, build npm run build, output dist. Set VITE_API_URL to the Render origin without /api. Redeploy after changing build variables. Update CLIENT_URL on Render to match your final production URL. Only that origin is configured for browser CORS.
4. Confirm /api/health, login, a new group, two accounts, CRUD and the sample payments on the hosted site. A sleeping free backend can take about a minute to wake up.
5. Replace the pending links above. Submit the Vercel link, Render /api/health link and GitHub repository URL using the form in the Week 4 email.

See [demo guide](docs/DEMO.md) for the walkthrough.
