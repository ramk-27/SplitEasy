# SplitEasy — Expense Splitting & Settlement Manager

SplitEasy is a full-stack expense management application built with **React, Vite, Node.js, Express, and MongoDB Atlas**. It helps users record shared expenses, review spending, manage group members, and track settlement suggestions.

> Project status: Core expense CRUD, MongoDB persistence, analytics, and local multi-tab checks have been tested manually. Some client-side information (such as members and settlement state) currently uses browser localStorage. The app should not yet be described as a fully multi-user or production-ready service.

## Features

- Dashboard with expense and monthly spending summaries
- Add, edit, and delete expenses
- Expense categories: Food, Travel, Shopping, Rent, Entertainment, Other
- Record payer, date, amount, and optional notes
- Expense search and filters
- Expense analytics and category/monthly summaries
- Monthly budget tracking and reports
- CSV export
- Group member management
- Member balances and settlement suggestions
- Mark settlements as paid
- Dark and light themes
- Responsive interface
- MongoDB-backed expense persistence through a REST API

## Tech stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, JavaScript, CSS |
| Backend | Node.js, Express |
| Database | MongoDB Atlas, Mongoose |
| API | REST |
| Development tools | VS Code, Git, npm |

## Project structure

```text
spliteasy/
├── backend/
│   ├── models/
│   │   └── Expense.js
│   ├── routes/
│   │   └── expenseRoutes.js
│   ├── server.js
│   ├── package.json
│   └── .env              # Create locally; do not commit
├── public/
├── src/
│   ├── components/
│   ├── utils/
│   ├── App.jsx
│   └── App.css
├── .gitignore
├── index.html
├── package.json
└── vite.config.js
```

The exact component list may evolve as the project is developed.

## Prerequisites

Install:
- Node.js (LTS recommended)
- npm (included with Node.js)
- Git
- A MongoDB Atlas cluster and database user

## Setup

### 1. Clone the repository

After publishing this project to GitHub, clone it with:

```bash
git clone <your-github-repository-url>
cd spliteasy
```

### 2. Install frontend dependencies

From the project root:

```bash
npm install
```

### 3. Install backend dependencies

```bash
cd backend
npm install
```

### 4. Configure environment variables

Create `backend/.env` locally:

```env
MONGO_URI=mongodb+srv://<database-user>:<URL-encoded-password>@<cluster-host>/spliteasy?retryWrites=true&w=majority
PORT=5000
```

Replace the placeholders with your own MongoDB Atlas details. Never commit this file or publish its contents.

If the project includes a backend `.env.example`, copy it to `.env` and fill in your local values.

### 5. Start the backend

From the `backend` folder:

```bash
node server.js
```

The server should report a successful MongoDB connection and listen on port `5000`.

### 6. Start the frontend

Open a second terminal at the project root:

```bash
npm run dev
```

Open the local URL printed by Vite, commonly:

```text
http://localhost:5173/
```

Keep both frontend and backend terminals running while using the app.

## API endpoints

Base URL: `http://localhost:5000/api/expenses`

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/expenses` | Retrieve expenses |
| POST | `/api/expenses` | Create an expense |
| PUT | `/api/expenses/:id` | Update an expense |
| DELETE | `/api/expenses/:id` | Delete an expense |

The API uses MongoDB ObjectIds for stored expense records. Refer to `backend/routes/expenseRoutes.js` for the current request validation and response format.

## Data persistence notes

- Expenses are stored in MongoDB Atlas through the backend API.
- Theme, group members, settlement state, and monthly budget have been stored in browser localStorage in the current implementation; check the latest source before relying on this list.
- localStorage is specific to a browser profile and origin. It does not automatically synchronize across different devices or different users.
- The current expense API should not be assumed to provide private per-user or per-group data isolation unless authentication and ownership checks are added.

## Manual testing completed

The following checks were reported as successful during development:

- MongoDB connection established
- Add expense
- Edit expense and retain changes after refresh
- Delete expense and retain deletion after refresh
- Analytics refresh after backend connectivity was restored
- Dashboard monthly summary display
- Settlement marked Paid and retained after refresh in the same browser
- Expenses visible in two tabs after refresh
- Expense created in one tab appeared in the other after refresh
- Expense deleted in one tab disappeared from the other after refresh

These are manual development checks, not a formal automated test suite.

## Security

- Do not commit `.env` files, MongoDB credentials, API keys, or access tokens.
- Keep `backend/.env` local.
- Use environment variables in deployment platforms.
- If a database password is exposed, rotate it in MongoDB Atlas.
- Review `git status` before every commit.

## Roadmap

- Persist group members, settlements, and budgets in MongoDB.
- Add authentication and user/group ownership.
- Add backend and frontend automated tests.
- Improve API validation and error handling.
- Deploy the frontend and backend.
- Add screenshots and a live demo link.

## Screenshots

Add screenshots of the real running application here, for example:

```text
screenshots/
├── dashboard.png
├── expenses.png
└── analytics.png
```

Then embed them in this README:

```markdown
![SplitEasy Dashboard](screenshots/dashboard.png)
```

## Author

Add your preferred name and GitHub profile link here.

---

Built as a full-stack learning project to practice React, REST APIs, Node.js, Express, MongoDB, and Git.
