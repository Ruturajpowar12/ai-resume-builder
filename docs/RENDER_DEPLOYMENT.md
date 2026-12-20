# Deploy CareerPilot AI to Render

This project deploys as two Render services:

1. **Web Service** for the Express API in `server/`.
2. **Static Site** for the React/Vite app in `client/`.

MongoDB runs separately on MongoDB Atlas. Render provides the API and static web hosting; this repository does not include a managed MongoDB service.

## 1. Prepare MongoDB Atlas

1. Create an Atlas cluster in a region close to the Render region you plan to use.
2. Create a database user with a strong password. Give it access only to the CareerPilot database where practical.
3. In Atlas **Network Access**, add the outbound IP addresses shown for your Render web service. Avoid opening database access to every IP address.
4. Copy the Atlas application connection string. Replace its username and password, URL-encoding special characters in either value. Use `careerpilot_ai` as the database name, for example:

   ```text
   mongodb+srv://<db-user>:<encoded-password>@<cluster-host>/careerpilot_ai?retryWrites=true&w=majority
   ```

Keep this URI private. Add it to the Render service environment in the next section, not to Git or the client.

## 2. Deploy the Express API

In the Render dashboard, create a **Web Service** connected to this repository:

| Setting | Value |
| --- | --- |
| Root Directory | `server` |
| Runtime | Node |
| Build Command | `npm ci` |
| Start Command | `npm start` |
| Health Check Path | `/api/health` |

If Render asks for a Node version, choose Node 22 or newer. The repository's README requires Node 22+. You can set `NODE_VERSION` in the service environment to pin the version.

Add these variables under the web service's **Environment** settings:

| Variable | Value |
| --- | --- |
| `NODE_ENV` | `production` |
| `MONGODB_URI` | Your private Atlas connection string |
| `JWT_SECRET` | A new, long, random secret used only by this deployment |
| `JWT_EXPIRES_IN` | `1d` (or your chosen token lifetime) |
| `CLIENT_ORIGIN` | The exact public origin of the deployed frontend, such as `https://careerpilot-ai.onrender.com` |
| `LLM_BASE_URL` | The base URL for your OpenAI-compatible provider |
| `LLM_API_KEY` | The provider key; keep it only on the API service |
| `LLM_MODEL` | A model identifier supported by that provider |
| `LLM_TIMEOUT_MS` | `30000` |
| `LLM_MAX_RETRIES` | `2` |

`LLM_BASE_URL`, `LLM_API_KEY`, and `LLM_MODEL` are needed for AI-powered features. Use a key and model that belong to the same provider. Do not add these values to the Static Site, any `VITE_*` variable, or a committed file. Render supplies `PORT`; do not set a fixed production port.

After the first deploy, open `https://<your-api-service>.onrender.com/api/health`. It should return a JSON response with `status` set to `ok`.

## 3. Deploy the Vite frontend

Create a **Static Site** from the same repository:

| Setting | Value |
| --- | --- |
| Root Directory | `client` |
| Build Command | `npm ci && npm run build` |
| Publish Directory | `dist` |

Set this build environment variable on the Static Site:

| Variable | Value |
| --- | --- |
| `VITE_API_URL` | `https://<your-api-service>.onrender.com/api` |

Vite embeds `VITE_API_URL` into the generated browser files during the build. If the API URL changes, update this variable and deploy the Static Site again. Never put database, JWT, or LLM credentials in frontend environment variables.

### Enable React route refreshes

In the Static Site's **Redirects/Rewrites** settings, add:

| Source | Destination | Action |
| --- | --- | --- |
| `/*` | `/index.html` | Rewrite |

This lets the client-side router serve nested pages when a user opens or refreshes a URL directly.

## 4. Set the final frontend origin

Once Render gives the Static Site its URL, set the API Web Service's `CLIENT_ORIGIN` to that exact origin, with no path and no trailing slash. For example:

```text
https://careerpilot-ai.onrender.com
```

Save the variable and redeploy the API if Render does not deploy it automatically. If you add a custom domain later, update `CLIENT_ORIGIN` to the custom frontend origin and set `VITE_API_URL` to the API service URL, then redeploy both services as needed.

## 5. Seed the verified job listings

Job matching reads the curated listings stored in MongoDB. After the API can connect to Atlas, run the server's existing seed command once against that same database:

```bash
npm run seed:jobs
```

Run it from the `server/` directory in an environment that has the production `MONGODB_URI` configured, such as a Render Shell when available. The command upserts the repository's curated jobs. Review their employer source and apply links before running it; do not add invented listings. Do not paste the database URI into a public issue or commit it to the repository.

## 6. Verify the deployment

1. Confirm `/api/health` returns HTTP 200 and the Render API logs show a successful MongoDB connection.
2. Open the Static Site URL and check that the browser can load the frontend without failed API requests.
3. Register, sign in, refresh a nested route, and confirm the session and route load correctly.
4. Create and save a resume, then check the dashboard and resume builder.
5. Run job matching after seeding the verified jobs.
6. Try an AI enhancement or practice flow after configuring the provider settings.
7. Check both services' deploy and runtime logs for CORS, database, and provider errors.

## Storage and service notes

- Uploaded PDF/DOCX files are currently written to the API's local `server/uploads/resumes` directory. Render service filesystems are ephemeral by default, so uploads can disappear after a restart or deploy. For durable uploads, attach a persistent disk mounted at the runtime path used by this upload directory (paid web services only; disks limit scaling to one instance), or change the app to use object storage. MongoDB-backed resume data does not make these local files durable.
- Free Render web services can spin down when idle and take time to respond to the next request. This is expected on a free instance and can make the first request feel slow.
- Use HTTPS Render URLs for both services. Keep `.env` files local; use the Render dashboard for production secrets.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Browser reports a CORS error | Confirm API `CLIENT_ORIGIN` exactly matches the frontend origin, then redeploy the API. |
| Requests go to `localhost:3000` | Set the Static Site's `VITE_API_URL` and trigger a fresh frontend build/deploy. |
| API fails to connect to MongoDB | Verify the Atlas URI and database user's permissions, URL-encode credentials, and allow the Render service's outbound IP addresses in Atlas Network Access. |
| Nested page returns 404 after refresh | Add the `/*` to `/index.html` Rewrite rule to the Static Site. |
| AI feature reports provider/key/model errors | Verify the server-side `LLM_BASE_URL`, `LLM_API_KEY`, and `LLM_MODEL` all refer to the same provider. |
| Uploaded file is missing after redeploy | The current local upload directory is ephemeral; use a persistent disk or object storage for durable files. |

## Render references

- [Deploy a Node/Express app](https://render.com/docs/deploy-node-express-app)
- [Static Sites](https://render.com/docs/static-sites)
- [Static Site redirects and rewrites](https://render.com/docs/redirects-rewrites)
- [Connect to MongoDB Atlas](https://render.com/docs/connect-to-mongodb-atlas)
- [Configure environment variables](https://render.com/docs/configure-environment-variables)
- [Set the Node.js version](https://render.com/docs/node-version)
- [Health checks](https://render.com/docs/health-checks)
- [Persistent disks](https://render.com/docs/disks)
