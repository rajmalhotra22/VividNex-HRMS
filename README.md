# VividNex HRMS

A JavaScript training project for managing employee workflows. The existing React and Tailwind application communicates with an Express API using a session-bound JWT cookie. Mongoose stores records in MongoDB. Private files live outside the frontend.

[Open the hosted college demo](https://vividnex-hrms-frontend.onrender.com) · [API readiness](https://vividnex-hrms-backend.onrender.com/ready). Use only training accounts. Hosted email is disabled, so invitations and password recovery cannot deliver codes or links.

**Start with the [Render deployment report](FINAL_DEPLOYMENT_REPORT.md), [test report](TEST_REPORT.md) and [feature checklist](docs/FEATURES.md).** The project has a working local baseline and open roadmap items. Brevo HTTPS, SMTP, identity and document partners and calendar publication are opt-in. No payment execution is implemented. See [release status](FINAL_PROJECT_STATUS.md), [provider setup](docs/PROVIDERS.md) and the [container checklist](docs/DOCKER.md). No real employee records are needed for validation.

## Safe first run

Use a clean working copy for dependency installation. Keep an existing local environment file intact. The QA script ignores the configured Atlas database and starts its own temporary MongoDB replica set. It may download a MongoDB binary on first use.

```sh
npm ci --prefix backend
npm ci --prefix frontend
npm ci --prefix qa
npm --prefix backend test
node qa/static.js
node qa/config.js
node qa/checkDocs.js
npm --prefix frontend run lint
npm --prefix frontend run build
QA_VOLUME=1 node qa/isolated.js
```

See [validation instructions](TEST_REPORT.md) to run Chrome checks. Local verification used Node 20.20.2. Mongoose 9 requires at least Node 20.19.

## Interactive development

Use a dedicated training database with replica-set support. Starting the normal backend connects to MONGO_URI and initializes indexes. Check the target outside shared logs before starting. Compare the variable names in [backend/.env.example](backend/.env.example) and [frontend/.env.example](frontend/.env.example) with your local configuration. Never copy examples over existing secrets.

1. Set a unique JWT_SECRET, training MONGO_URI and CLIENT_URL of `http://localhost:5173` in the development environment. Keep AI_ENABLED false for local FAQ mode. Optional settings are explained in the [deployment guide](docs/DEPLOYMENT.md).
2. In one terminal run `npm --prefix backend run dev`. Check `http://localhost:5001/ready`.
3. In another terminal run `npm --prefix frontend run dev -- --port 5173 --strictPort`. Open `http://localhost:5173`. The default API prefix is `http://localhost:5001/api`.
4. Use an authorized training account. For a new empty training database, follow the [bootstrap steps](FINAL_DEPLOYMENT_REPORT.md). The script uses VN001, ADMIN_EMAIL, ADMIN_PASSWORD and an optional ADMIN_NAME. The synthetic QA users disappear after the suite exits.

## Reading guide

| Goal | Guide |
|---|---|
| Understand one request from the browser to MongoDB | [Architecture](docs/ARCHITECTURE.md) and [beginner Hinglish walkthrough](docs/HINGLISH.md) |
| Explore interfaces | [API guide](docs/API.md), [operation list](docs/ENDPOINTS.md), [OpenAPI inventory](docs/openapi.json), [collections and indexes](docs/DATABASE.md) |
| Review boundaries and operations | [Privacy](docs/PRIVACY.md), [deployment](docs/DEPLOYMENT.md), [notifications and AI](docs/AUTOMATION.md) |
| Prepare a presentation | [Project report](docs/PROJECT_REPORT.md), [demo scripts](docs/DEMO.md), [20 slides](docs/PRESENTATION.md), [100 interview answers](docs/INTERVIEW.md) |
| Continue development | [Progress](PROJECT_PROGRESS.md), [roadmap](DEVELOPMENT_ROADMAP.md), [next actions](NEXT_ACTIONS.md) |

Run `node qa/reference.js` after changing registered routes or schemas. It regenerates the endpoint index, OpenAPI inventory and database dictionary without connecting to a database.
