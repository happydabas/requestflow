# RequestFlow

[Open the live demo](https://requestflow-zl3s.onrender.com) · [Watch the 42-second walkthrough](https://requestflow-zl3s.onrender.com/RequestFlow-demo.mp4)

The free service may take a minute to wake up. Use sample data only. All visitors share the same demo accounts, and requests reset when the server restarts.

RequestFlow lets creators draft and submit requests and lets a reviewer approve or reject them. Each workspace supports search, status filters and a details drawer. The server decides which records a user can see and which actions they can take.

## Run locally

Use Node.js 24 LTS and npm. The installed Next.js version requires Node.js 20.9 or later. No database, credentials or application environment variables are required.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Choose Aarav, create a draft and submit it. Switch to Rohan from the sidebar to review it, then switch back to see the decision.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Check strict TypeScript types |
| `npm test` | Build the app and run the HTTP integration tests |
| `npm run build` | Create a production build |
| `npm start` | Serve the production build on `PORT` (default 3000) |

## Demo users

| Name | ID | Role |
| --- | --- | --- |
| Aarav Sharma | `creator-1` | Creator |
| Meera Kapoor | `creator-2` | Creator |
| Rohan Mehta | `reviewer-1` | Reviewer |

Anyone can choose any demo profile. The HTTP-only, SameSite=Strict cookie holds a demo ID, and the server resolves its role on each request. Production cookies use Secure. Use HTTPS when hosting. This demo provides no proof of identity. Use separate browser profiles for simultaneous users because tabs share cookies. Avoid entering private data.

## Permissions and workflow

| Operation | Creator | Reviewer |
| --- | --- | --- |
| View | Own requests in all states | All Submitted, Approved and Rejected requests |
| Create | Starts as Draft | No |
| Edit, delete or submit | Own Draft only | No |
| Cancel | Own Draft or Submitted request | No |
| Approve or reject | No | Submitted requests only |

```mermaid
stateDiagram-v2
    [*] --> Draft
    Draft --> Submitted : Creator submits
    Draft --> Cancelled : Creator cancels
    Submitted --> Cancelled : Creator cancels
    Submitted --> Approved : Reviewer approves
    Submitted --> Rejected : Reviewer rejects
    Approved --> [*]
    Rejected --> [*]
    Cancelled --> [*]
```

Approved, Rejected and Cancelled are final. Deleting a draft removes the record. Cancelling keeps a record visible to its creator. The service checks role, ownership and current status in `transitionRequest` against one transition table. The check and update run synchronously in one process, so two competing decisions cannot both succeed there.

## HTTP API

All paths below start with `/api`. Select a session before accessing requests.

| Method | Path | Input or result | Success |
| --- | --- | --- | --- |
| POST | `/session` | Select a profile with `{"userId":"creator-1"}` | 200 |
| GET | `/session` | Active user and role | 200 |
| GET | `/requests` | Visible requests | 200 |
| POST | `/requests` | Create with `title` and `description` | 201 |
| GET | `/requests/{id}` | Request details | 200 |
| PATCH | `/requests/{id}` | Update either or both text fields | 200 |
| DELETE | `/requests/{id}` | Remove a draft | 204 |
| PATCH | `/requests/{id}/submit` | Submit for review | 200 |
| PATCH | `/requests/{id}/cancel` | Cancel the request | 200 |
| PATCH | `/requests/{id}/approve` | Approve the request | 200 |
| PATCH | `/requests/{id}/reject` | Reject the request | 200 |

Strict Zod schemas trim strings, reject blank text and unexpected fields, and require at least one field for edits. The server assigns a UUID, owner and initial status. Send no body or `{}` for deletion and workflow actions.

Success responses contain `success: true` and `data`, except for the empty 204 response. Errors contain `success: false` and an `error` object with `code`, `message` and optional field errors. Invalid JSON or input returns 400, missing or invalid sessions 401, denied access 403, missing records 404, and workflow conflicts 409. Unexpected failures return a generic 500 response.

## Architecture

Next.js App Router keeps the React workspace and HTTP handlers in one application. Strict TypeScript shares record types across layers. Zod checks untrusted JSON at runtime. Tailwind CSS, shared styles and Lucide icons keep the interface consistent. The browser uses native fetch with relative URLs.

```text
src/
  app/              Page, layout and global styles
    api/            Thin session and request route handlers
  components/       Workspace, navigation, request views and dialogs
  lib/              HTTP helpers, client, sessions and server-only store
  services/         Visibility, ownership and workflow decisions
  types/            User, request and status models
  validations/      Zod schemas
tests/
  api.test.mjs      HTTP integration tests
```

## Testing

Run `npm test` after `npm ci`. Node’s built-in test runner starts a local server on an available loopback port using the production build and closes it after the suite. Tests use real session cookies and API routes. Each case creates its own records and checks only those IDs. The suite covers validation, authorization, visibility, draft management, workflow conflicts and competing review decisions. No separately running service is needed.

## Deployment and limitations

Use one Node.js web service and one process. Build with `npm ci && npm run build` and start with `npm start`. The server-only Map is shared by route modules within the process. It avoids external infrastructure, but restarts, redeployments and host recycling erase all requests. Multiple instances would have separate data.

The workspace refreshes after actions and fetches current details on open. Other sessions do not receive real-time updates. Reload to see changes made elsewhere.

For production use, replace demo selection with verified identities, use durable storage with transactional status checks, and add audit records and cross-session updates.
