# RequestFlow

Choose a demo user to create drafts, submit requests or review submissions. Switch users from the bottom of the sidebar. Search and status filters apply to the active user’s visible requests.

## Local setup

Use Node.js 22 or newer and npm. From the project root, run

```sh
npm ci
npm run dev
```

Open http://localhost:3000. No database or environment variables are required.

Run `npm run lint`, `npm run typecheck`, and `npm run build` to verify the project.
Use `npm start` after building to serve the production build locally.

## Design

The workspace and TypeScript model share one list of request statuses.
The server-only store is an empty Map keyed by request ID. It survives development
module reloads within the same process. Data is lost on restart and is local to
each server process.

## Demo sessions

POST JSON such as `{"userId":"creator-1"}` to `/api/session` to select or switch users.
Valid IDs are `creator-1`, `creator-2` and `reviewer-1`. GET `/api/session` returns
the active user. The server looks up the role from the predefined list on each request.
The HTTP-only, SameSite=Strict session cookie holds a demo ID. Anyone can select
any demo user, so this is demo identity selection, not production authentication.

## Request API

All request endpoints require the demo cookie. GET `/api/requests` lists visible
records. GET `/api/requests/{id}` returns one. Creators see only their own requests.
Reviewers see only Submitted, Approved and Rejected records.

POST to the collection with `title` and `description`. PATCH the individual record
with either or both fields. Strings are trimmed and must be nonempty. Additional
fields are rejected. DELETE the individual record to remove a draft.
Use PATCH on `/api/requests/{id}/{action}` for `submit`, `cancel`, `approve` or
`reject`. Actions and deletion take no body or an empty JSON object.

Success returns `{ "success": true, "data": ... }` except for deletion (204).
Errors return `success: false` and an `error` object with a code, message and
optional field errors. Missing or invalid sessions return 401, permission failures
403, missing records 404, invalid input 400 and workflow conflicts 409.

## Workflow rules

- A Creator creates a Draft with a required title and description. The creator's user ID goes in `createdBy`.
- Only the owning Creator can edit, delete, or submit a Draft. Submission changes its status to Submitted.
- Only the owning Creator can cancel a Draft or Submitted request. Cancellation sets the status to Cancelled.
- A Reviewer can approve or reject only Submitted requests, setting the status to Approved or Rejected.
- Approved, Rejected, and Cancelled are terminal states. No further transitions are allowed.
