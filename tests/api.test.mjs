import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import { after, before, test } from "node:test";
import next from "next";

const app = next({ dev: false });
const server = createServer(app.getRequestHandler());
let base;
let creator, other, reviewer;

before(async () => {
  await app.prepare();
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  base = "http://127.0.0.1:" + server.address().port + "/api/";
  creator = await session("creator-1");
  other = await session("creator-2");
  reviewer = await session("reviewer-1");
});

after(async () => {
  if (server.listening) {
    server.close();
    await once(server, "close");
  }
  await app.close();
});

function send(cookie, method, path, body) {
  return fetch(base + path, {
    method,
    headers: { cookie, "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

async function session(userId) {
  const response = await send("", "POST", "session", { userId });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).data.id, userId);
  const header = response.headers.get("set-cookie");
  assert.match(header, /HttpOnly/i);
  assert.match(header, /SameSite=Strict/i);
  assert.match(header, /; Secure/i);
  return header.split(";")[0];
}

async function check(response, status) {
  assert.equal(response.status, status, response.url);
  if (status === 204) return assert.equal(await response.text(), "");
  const result = await response.json();
  assert.equal(result.success, status < 400);
  if (result.success) return result.data;
  assert.ok(result.error.code && result.error.message);
  assert.ok(!("stack" in result.error));
  return result.error;
}

async function request(user, method, path, status, body) {
  return check(await send(user, method, path, body), status);
}

const fields = { title: "  Headset  ", description: "  Customer calls  " };
async function draft(user = creator) {
  const record = await request(user, "POST", "requests", 201, fields);
  return "requests/" + record.id;
}
async function submitted() {
  const path = await draft();
  const item = await request(creator, "PATCH", path + "/submit", 200);
  assert.equal(item.status, "Submitted");
  return path;
}

test("sessions resolve roles and reject unknown users and supplied roles", async () => {
  assert.deepEqual(await request(reviewer, "GET", "session", 200), {
    id: "reviewer-1",
    role: "Reviewer",
  });
  await request("", "POST", "session", 400, { userId: "unknown" });
  await request("", "POST", "session", 400, {
    userId: "creator-1",
    role: "Reviewer",
  });
  for (const cookie of ["", "demo-user=unknown"]) {
    await request(cookie, "GET", "session", 401);
    await request(cookie, "GET", "requests", 401);
    await request(cookie, "POST", "requests", 401, fields);
  }
});

test("invalid JSON returns a structured 400", async () => {
  const error = await request(creator, "POST", "requests", 400, "{");
  assert.equal(error.code, "INVALID_JSON");
});

for (const [name, body, field] of [
  ["missing title", { description: "x" }, "title"],
  ["missing description", { title: "x" }, "description"],
  ["empty title", { ...fields, title: "" }, "title"],
  ["blank description", { ...fields, description: " \t\n" }, "description"],
  ["numeric title", { ...fields, title: 4 }, "title"],
  ["null description", { ...fields, description: null }, "description"],
  ["unexpected key", { ...fields, extra: true }, "extra"],
  ["client ID", { ...fields, id: "1" }, "id"],
  ["client status", { ...fields, status: "Approved" }, "status"],
  ["client owner", { ...fields, createdBy: "creator-2" }, "createdBy"],
]) {
  test("creation rejects " + name, async () => {
    const error = await request(creator, "POST", "requests", 400, body);
    assert.ok(error.fields[field].length);
  });
}

test("draft lifecycle trims input, assigns unique IDs and supports partial edits", async () => {
  const path = await draft();
  const record = await request(creator, "GET", path, 200);
  assert.deepEqual(record, {
    id: path.split("/")[1],
    title: "Headset",
    description: "Customer calls",
    createdBy: "creator-1",
    status: "Draft",
  });
  assert.notEqual(path, await draft());
  const updated = await request(creator, "PATCH", path, 200, {
    description: " Updated ",
  });
  assert.deepEqual(updated, { ...record, description: "Updated" });
  await request(creator, "DELETE", path, 204);
  await request(creator, "GET", path, 404);
  await request(creator, "PATCH", path, 404, fields);
  await request(creator, "PATCH", path + "/submit", 404);
  await request(creator, "DELETE", path, 404);
});

test("invalid edits and action bodies leave the draft intact", async () => {
  const path = await draft();
  const original = await request(creator, "GET", path, 200);
  for (const body of [
    {},
    { title: "  " },
    { description: 42 },
    { createdBy: "creator-2" },
    { status: "Approved" },
    { id: "replacement" },
    { role: "Reviewer" },
    "{",
  ]) {
    await request(creator, "PATCH", path, 400, body);
  }
  await request(creator, "PATCH", path + "/submit", 400, {
    status: "Approved",
  });
  await request(creator, "DELETE", path, 400, { force: true });
  assert.deepEqual(await request(creator, "GET", path, 200), original);
});

test("only the owning creator can read and manage a draft", async () => {
  const path = await draft();
  await request(reviewer, "POST", "requests", 403, fields);
  for (const user of [other, reviewer]) {
    await request(user, "GET", path, 403);
    await request(user, "PATCH", path, 403, fields);
    await request(user, "DELETE", path, 403);
    for (const action of ["submit", "cancel"])
      await request(user, "PATCH", path + "/" + action, 403);
  }
});

test("submission blocks edits, deletion, resubmission and creator decisions", async () => {
  const path = await submitted();
  await request(creator, "PATCH", path, 409, fields);
  await request(creator, "DELETE", path, 409);
  await request(creator, "PATCH", path + "/submit", 409);
  await request(other, "PATCH", path + "/cancel", 403);
  for (const action of ["approve", "reject"])
    await request(creator, "PATCH", path + "/" + action, 403);
});

test("a reviewer cannot decide a draft", async () => {
  const path = await draft();
  for (const action of ["approve", "reject"])
    await request(reviewer, "PATCH", path + "/" + action, 409);
});

for (const [start, action, status] of [
  [draft, "cancel", "Cancelled"],
  [submitted, "cancel", "Cancelled"],
  [submitted, "approve", "Approved"],
  [submitted, "reject", "Rejected"],
]) {
  test(start.name + " → " + status + " is final", async () => {
    const path = await start();
    const user = action === "cancel" ? creator : reviewer;
    const item = await request(user, "PATCH", path + "/" + action, 200);
    assert.equal(item.status, status);
    for (const next of ["submit", "cancel", "approve", "reject"]) {
      const actor = ["submit", "cancel"].includes(next) ? creator : reviewer;
      const error = await request(actor, "PATCH", path + "/" + next, 409);
      assert.equal(error.code, "INVALID_TRANSITION");
    }
    await request(creator, "PATCH", path, 409, fields);
    await request(creator, "DELETE", path, 409);
    assert.deepEqual(await request(creator, "GET", path, 200), item);
  });
}

test("list and detail visibility agree for both roles in every status", async () => {
  const paths = [
    await draft(),
    await submitted(),
    await submitted(),
    await submitted(),
    await draft(),
  ];
  await request(reviewer, "PATCH", paths[2] + "/approve", 200);
  await request(reviewer, "PATCH", paths[3] + "/reject", 200);
  await request(creator, "PATCH", paths[4] + "/cancel", 200);
  const theirs = await draft(other);
  // Only compare records created by this test, regardless of execution order.
  for (const [user, visible] of [
    [creator, paths],
    [other, [theirs]],
    [reviewer, paths.slice(1, 4)],
  ]) {
    const rows = await request(user, "GET", "requests", 200);
    for (const path of [...paths, theirs]) {
      const allowed = visible.includes(path);
      assert.equal(
        rows.some((row) => "requests/" + row.id === path),
        allowed,
      );
      await request(user, "GET", path, allowed ? 200 : 403);
    }
  }
});

test("competing approval and rejection produce one durable winner in this process", async () => {
  const path = await submitted();
  const responses = await Promise.all(
    ["approve", "reject"].map((action) =>
      send(reviewer, "PATCH", path + "/" + action),
    ),
  );
  responses.sort((a, b) => a.status - b.status);
  const winner = await check(responses[0], 200);
  assert.ok(["Approved", "Rejected"].includes(winner.status));
  assert.equal((await check(responses[1], 409)).code, "INVALID_TRANSITION");
  assert.deepEqual(await request(creator, "GET", path, 200), winner);
});
