# Request Management System

Phase 1 provides a read-only homepage listing demo users and request statuses.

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

The homepage and TypeScript model share one list of request statuses.
The server-only store is an empty Map keyed by request ID. It survives development
module reloads within the same process. Data is lost on restart and is local to
each server process.

## Workflow assumptions for future phases

These rules are documented only. Phase 1 has no API, authentication, or validation.

- A Creator creates a Draft with a required title and description. The creator's user ID goes in `createdBy`.
- Only the owning Creator can edit, delete, or submit a Draft. Submission changes its status to Submitted.
- Only the owning Creator can cancel a Draft or Submitted request. Cancellation sets the status to Cancelled.
- A Reviewer can approve or reject only Submitted requests, setting the status to Approved or Rejected.
- Approved, Rejected, and Cancelled are terminal states. No further transitions are allowed.
