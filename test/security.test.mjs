import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { randomBytes } from "node:crypto";
import { readBody, csvCell, throttle, validPage, dateOnly, routeId } from "../src/lib/security.mjs";

// Resolve the same aliases as Next, with a strictly in-memory database.
registerHooks({
  resolve(name, context, next) {
    if (name === "@/lib/db") return { shortCircuit: true, url: "data:text/javascript,export default {}" };
    if (name.startsWith("@/")) {
      const path = name.slice(2) + (name.endsWith(".mjs") ? "" : ".js");
      return { shortCircuit: true, url: new URL("../src/" + path, import.meta.url).href };
    }
    return next(name, context);
  }
});
const { default: db } = await import("@/lib/db");
const { signSession, verifyAuth, checkPermission, canManageAccount } = await import("@/lib/auth");
const assets = await import("../src/app/api/assets/route.js");
const users = await import("../src/app/api/users/route.js");
process.env.JWT_SECRET = randomBytes(32).toString("hex");
const user = { id: 5, email: "employee@example.invalid", role: "employee", passwordHash: "fixture" };
const request = (query = "") => ({
  cookies: { get: () => ({ value: signSession(user) }) },
  url: "https://example.invalid/api/assets" + query,
  headers: new Headers()
});

test("current account, password, role and forced change govern access", async () => {
  for (const row of [undefined, { passwordHash: "changed" }, { role: "admin" }]) {
    db.execute = async sql => {
      assert.match(sql, /status = 'active'/);
      return [row ? [{ ...user, ...row }] : []];
    };
    assert.equal((await verifyAuth(request())).ok, false);
  }
  db.execute = async () => [[{ ...user, must_change_password: 1, allowed: 1 }]];
  assert.equal((await checkPermission(request(), "view_assets")).ok, false);
  const pending = await verifyAuth(request(), { allowPending: true });
  assert.equal(pending.user.must_change_password, true);
  assert.equal("passwordHash" in pending.user, false);
  assert.equal(await canManageAccount(user, null, "admin"), false);
  assert.equal(await canManageAccount(user, user.id, "manager"), false);
});

test("directory requires transfer management and excludes contact details", async () => {
  let allowed = 0;
  db.execute = async (_, [permission]) => {
    assert.equal(permission, "manage_transfers");
    return [[{ ...user, allowed }]];
  };
  db.query = async sql => {
    assert.doesNotMatch(sql, /phone|email/i);
    return [[]];
  };
  assert.equal((await users.GET(request())).status, 403);
  allowed = 1;
  assert.equal((await users.GET(request())).status, 200);
});

test("paginated responses and unpaged dropdowns keep their contracts", async () => {
  db.execute = async () => [[{ ...user, allowed: 1 }]];
  db.query = async (sql, args) => {
    if (sql.startsWith("SELECT COUNT")) return [[{ total: 11 }]];
    if (sql.includes("OFFSET")) assert.deepEqual(args.slice(-2), [10, 10]);
    return [[{ id: 11 }]];
  };
  assert.deepEqual(await (await assets.GET(request("?page=2&limit=10"))).json(),
    { data: [{ id: 11 }], total: 11 });
  assert.deepEqual(await (await assets.GET(request("?available=true"))).json(), [{ id: 11 }]);
  assert.equal((await assets.GET(request("?page=1&limit=201"))).status, 400);
  assert.equal(validPage(new URLSearchParams("page=-1")), false);
});

test("reject structured inputs, preserve scalar IDs and neutralize spreadsheet text", async () => {
  const parse = value => readBody(new Request("https://example.invalid", { method: "POST", body: JSON.stringify(value) }));
  assert.equal(await parse({ email: {} }), null);
  assert.equal(await parse({ permanent: "false" }), null);
  assert.deepEqual(await parse({ userId: "4" }), { userId: 4 });
  assert.equal(csvCell(" =text"), "' =text");
  assert.equal(csvCell(-12), "-12");
  assert.equal(csvCell('a"b'), 'a""b');
});

test("temporary throttling separates accounts and honors explicitly trusted proxy IPs", () => {
  process.env.TRUST_NGINX_IP = "true";
  const req = request();
  req.headers.set("x-real-ip", "192.0.2.1");
  for (let id = 1; id <= 5; id++) assert.equal(throttle(req, "test", id, 1), null);
  assert.equal(throttle(req, "test", 6, 1).status, 429);
  delete process.env.TRUST_NGINX_IP;
  assert.equal(throttle(req, "test", 6, 1), null);
  assert.equal(throttle(req, "test", 6, 1).status, 429);
});

test("email templates use the in-memory transport and escape user input", async t => {
  const mailer = (await import("nodemailer")).default;
  const { sendWelcomeEmail, sendPasswordResetEmail } = await import("../src/lib/email.js");
  const transport = mailer.createTransport({ jsonTransport: true });
  const sent = [];
  t.mock.method(mailer, "createTransport", () => ({
    async sendMail(message) {
      const result = await transport.sendMail(message);
      sent.push(JSON.parse(result.message));
    }
  }));
  for (const send of [sendWelcomeEmail, sendPasswordResetEmail]) {
    await send({ firstName: "<Name>", to: user.email, role: "employee",
      loginUrl: "https://example.invalid", tempPassword: "fixture" });
  }
  assert.equal(sent.length, 2);
  for (const message of sent) {
    assert.match(message.html, /&lt;Name&gt;/);
    assert.equal(message.to[0].address, user.email);
  }
});

function post(body) {
  const req = new Request("https://example.invalid", { method: "POST", body: JSON.stringify(body) });
  req.cookies = request().cookies;
  return req;
}

test("transfer rejects stale ownership and uses database recipient details", async () => {
  const { POST } = await import("../src/app/api/transfers/route.js");
  db.execute = async () => [[{ ...user, allowed: 1 }]];
  const events = [];
  db.getConnection = async () => ({
    beginTransaction() {}, release() {}, rollback() { events.push("rollback"); },
    commit() { events.push("commit"); },
    async query(sql, values) {
      if (sql.includes("SELECT status")) return [[{ status: "ISSUED" }]];
      if (sql.includes("UPDATE issues")) events.push(values[1]);
      if (sql.includes("INSERT INTO asset_history")) events.push("history");
      return [{}];
    },
    async execute(sql) {
      return [[sql.includes("FOR UPDATE") ? { emp_code: "old" } :
        { emp_code: "new", employee_name: "Verified" }]];
    }
  });
  const data = { asset_code: "A", from_emp_code: "old", to_emp_code: "new" };
  assert.equal((await POST(post({ ...data, from_emp_code: "stale" }))).status, 409);
  assert.equal((await POST(post(data))).status, 201);
  assert.deepEqual(events, ["rollback", "Verified", "history", "commit"]);
});

test("assignment locks software before checking seats and rolls back at capacity", async () => {
  const { POST } = await import("../src/app/api/software/assign/route.js");
  db.execute = async () => [[{ ...user, allowed: 1 }]];
  const events = [];
  db.getConnection = async () => ({
    beginTransaction() {}, release() {}, rollback() { events.push("rollback"); },
    async query(sql) {
      events.push(sql.includes("FOR UPDATE") ? "lock" : "lookup");
      return sql.includes("seats_total") ? [[{ seats_total: 2, seats_used: 2 }]] : [[]];
    }
  });
  assert.equal((await POST(post({ software_id: 1, asset_id: 2 }))).status, 409);
  assert.deepEqual(events, ["lock", "lookup", "rollback"]);
});

test("pages and edit links open only for roles that hold the permission", async () => {
  const { canOpen } = await import("../src/lib/access.js");
  const view = ["view_dashboard", "view_assets", "view_issues", "view_reports", "view_software", "view_history"];
  const as = (list) => (permission) => list.includes(permission);
  const employee = as(view);
  const manager = as([...view, "manage_assets", "manage_issues", "manage_transfers", "view_transfers"]);

  for (const path of ["/dashboard", "/dashboard/assets", "/dashboard/assets/5", "/dashboard/issues/5", "/dashboard/change-password"]) {
    assert.equal(canOpen(employee, path), true, path);
  }
  for (const path of ["assets/new", "assets/new/", "assets/return", "garbage", "issues/new", "transfer/new", "transfer/history", "software/new", "users", "unlisted"]) {
    assert.equal(canOpen(employee, "/dashboard/" + path), false, path);
  }
  for (const path of ["assets/5", "issues/5", "software/5"]) assert.equal(canOpen(employee, "/dashboard/" + path, true), false, path);
  assert.equal(canOpen(manager, "/dashboard/assets/5", true), true);
  assert.equal(canOpen(manager, "/dashboard/issues/new"), true);
  for (const path of ["software/new", "users"]) assert.equal(canOpen(manager, "/dashboard/" + path), false, path);
});

test("record ids and dates are validated before they reach the database", async () => {
  const id = (value) => routeId({ params: Promise.resolve({ id: value }) });
  assert.equal(await id("42"), 42);
  for (const value of ["42abc", "0", "-1", "1 OR 1=1", ""]) assert.ok(!(await id(value)), value);
  assert.equal(dateOnly("2026-05-10"), "2026-05-10");
  assert.equal(dateOnly("2026-02-31"), undefined);
});
