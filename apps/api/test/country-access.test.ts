import assert from "node:assert/strict";
import fs from "node:fs";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import path from "node:path";
import { after, before, beforeEach, test } from "node:test";

import app from "../src/app";
import { generateAccessToken } from "../src/common/utils/jwt";
import { prisma } from "../src/database/prisma";

let server: Server;
let base = "";
const roles: Record<string, string> = {};

type Person = { id: string; token: string };
let vendor: Person;
let otherVendor: Person;
let homeless: Person;
let admin: Person;
let admin2: Person;
let customer: Person;

let counter = 0;

async function person(role: string, country?: string, isActive = true) {
  counter += 1;
  const user = await prisma.user.create({
    data: {
      firstName: role,
      lastName: `No${counter}`,
      email: `${role}${counter}@test.local`.toLowerCase(),
      password: "x",
      roleId: roles[role],
      country,
      isActive,
    },
  });

  return {
    id: user.id,
    token: generateAccessToken({ userId: user.id, email: user.email, role }),
  };
}

async function api(
  who: Person | null,
  method: string,
  url: string,
  body?: unknown,
) {
  const form = body instanceof FormData;
  const response = await fetch(base + url, {
    method,
    headers: {
      ...(who && { Authorization: `Bearer ${who.token}` }),
      ...(body && !form ? { "Content-Type": "application/json" } : {}),
    },
    body: form ? body : body ? JSON.stringify(body) : undefined,
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return { status: response.status, body: (await response.json()) as any };
}

const PORTS = { India: "Mundra", Italy: "Genoa", USA: "Houston" };

function lot(country: keyof typeof PORTS, extra: Record<string, string> = {}) {
  const form = new FormData();
  const fields = {
    country,
    portOfLoading: PORTS[country],
    productCategory: "Sinks",
    product: "Stainless Steel",
    thickness: "3cm",
    slabsPerLot: "6",
    lengthMin: "110",
    lengthMax: "120",
    widthMin: "60",
    widthMax: "70",
    unitPrice: "100",
    colorCategory: "Dark",
    veinPattern: "Long",
    ...extra,
  };

  for (const [key, value] of Object.entries(fields)) form.append(key, value);

  return form;
}

const ask = (who: Person, country = "IT") =>
  api(who, "POST", "/country-access/requests", {
    country,
    reason: "New quarry",
  });
const inbox = async (who: Person) =>
  (await api(who, "GET", "/notifications")).body.data;
const codes = async (who: Person) =>
  (await api(who, "GET", "/country-access/mine")).body.data.countries.map(
    (item: { code: string }) => item.code,
  );

before(async () => {
  for (const name of ["Admin", "Vendor", "Customer", "Support"]) {
    roles[name] = (await prisma.role.create({ data: { name } })).id;
  }

  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  base = `http://localhost:${(server.address() as AddressInfo).port}`;
});

beforeEach(async () => {
  await prisma.slabListing.deleteMany();
  await prisma.user.deleteMany();
  [vendor, otherVendor, homeless, admin, admin2, customer] = [
    await person("Vendor", "IN"),
    await person("Vendor", "US"),
    await person("Vendor"),
    await person("Admin"),
    await person("Admin"),
    await person("Customer", "US"),
  ];
});

after(async () => {
  server.close();
  await prisma.$disconnect();
});

test("a new vendor has only the registered country", async () => {
  const { body } = await api(vendor, "GET", "/country-access/mine");

  assert.deepEqual(body.data, {
    registeredCountry: "IN",
    countries: [{ code: "IN", catalogName: "India", registered: true }],
  });
  assert.equal((await api(vendor, "POST", "/slabs", lot("India"))).status, 201);
});

test("US vendors can upload under the catalog name USA", async () => {
  assert.equal(
    (await api(otherVendor, "POST", "/slabs", lot("USA"))).status,
    201,
  );
});

test("uploading for another country is a 403 and keeps no photos", async () => {
  const dir = path.join(process.cwd(), "uploads", "slab-listings");
  const before = fs.readdirSync(dir).length;
  const form = lot("Italy", { vendorId: otherVendor.id });
  form.append("images", new Blob(["x"], { type: "image/png" }), "a.png");

  const { status } = await api(vendor, "POST", "/slabs", form);

  assert.equal(status, 403);
  assert.equal(await prisma.slabListing.count(), 0);
  await new Promise((resolve) => setTimeout(resolve, 200));
  assert.equal(fs.readdirSync(dir).length, before);
});

test("vendorId in the body is ignored", async () => {
  const form = lot("India", { vendorId: otherVendor.id });
  const { body } = await api(vendor, "POST", "/slabs", form);

  assert.equal(body.data.vendorId, vendor.id);
});

test("request > admins notified > approve > vendor notified > country usable", async () => {
  const retired = await person("Admin", undefined, false);
  const created = await ask(vendor);
  const id = created.body.data.id;

  assert.equal(created.status, 201);

  for (const who of [admin, admin2]) {
    const box = await inbox(who);
    assert.equal(box.unreadCount, 1);
    assert.equal(box.items[0].link, `/admin/country-requests/${id}`);
  }
  assert.equal(
    await prisma.notification.count({ where: { recipientId: retired.id } }),
    0,
  );
  assert.deepEqual(await codes(vendor), ["IN"]);

  const approved = await api(
    admin,
    "PATCH",
    `/country-access/requests/${id}/approve`,
  );
  assert.equal(approved.status, 200);
  assert.equal(approved.body.data.accessActive, true);

  const box = await inbox(vendor);
  assert.equal(box.items[0].type, "country_request.approved");
  assert.equal(box.items[0].link, "/vendor/countries");

  // Same token as before: no new login needed.
  assert.deepEqual(await codes(vendor), ["IN", "IT"]);
  assert.equal((await api(vendor, "POST", "/slabs", lot("Italy"))).status, 201);
  assert.equal((await ask(vendor)).status, 409);
});

test("reject needs a reason, shows it, gives no access, allows asking again", async () => {
  const id = (await ask(vendor)).body.data.id;
  const url = `/country-access/requests/${id}/reject`;

  assert.equal(
    (await api(admin, "PATCH", url, { adminNote: " " })).status,
    400,
  );
  assert.equal(
    (await api(admin, "PATCH", url, { adminNote: "Missing papers" })).status,
    200,
  );

  const mine = await api(vendor, "GET", "/country-access/requests/mine");
  assert.equal(mine.body.data[0].status, "Rejected");
  assert.equal(mine.body.data[0].adminNote, "Missing papers");
  assert.match((await inbox(vendor)).items[0].message, /Missing papers/);
  assert.equal((await api(vendor, "POST", "/slabs", lot("Italy"))).status, 403);
  assert.equal((await ask(vendor)).status, 201);
});

test("only one pending request, even when sent at the same moment", async () => {
  const results = await Promise.all([ask(vendor), ask(vendor), ask(vendor)]);

  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409, 409]);
  assert.equal(await prisma.countryAccessRequest.count(), 1);
  assert.equal((await inbox(admin)).total, 1);
  // Someone else can still ask for the same country.
  assert.equal((await ask(otherVendor)).status, 201);
});

test("two admins at once: one wins, the other sees Already reviewed", async () => {
  const id = (await ask(vendor)).body.data.id;
  const results = await Promise.all([
    api(admin, "PATCH", `/country-access/requests/${id}/approve`),
    api(admin2, "PATCH", `/country-access/requests/${id}/approve`),
  ]);
  const lost = results.find((r) => r.status !== 200);

  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
  assert.equal(lost?.body.message, "Already reviewed");
  assert.equal(await prisma.vendorCountryAccess.count(), 1);
  assert.equal((await inbox(vendor)).total, 1);

  const late = await api(
    admin2,
    "PATCH",
    `/country-access/requests/${id}/reject`,
    {
      adminNote: "Too late",
    },
  );
  assert.equal(late.status, 409);
});

test("a failed notification undoes the approval", async () => {
  const id = (await ask(vendor)).body.data.id;
  await prisma.$executeRawUnsafe(
    `ALTER TABLE notifications ADD CONSTRAINT boom CHECK (type <> 'country_request.approved')`,
  );

  const { status } = await api(
    admin,
    "PATCH",
    `/country-access/requests/${id}/approve`,
  );
  await prisma.$executeRawUnsafe(
    `ALTER TABLE notifications DROP CONSTRAINT boom`,
  );

  assert.equal(status, 500);
  assert.equal(await prisma.vendorCountryAccess.count(), 0);
  assert.equal(
    (await prisma.countryAccessRequest.findUnique({ where: { id } }))?.status,
    "Pending",
  );
});

test("a vendor can't touch another vendor's requests or notifications", async () => {
  const id = (await ask(vendor)).body.data.id;
  await api(admin, "PATCH", `/country-access/requests/${id}/approve`);
  const pending = (await ask(vendor, "BR")).body.data.id;
  const note = (await inbox(vendor)).items[0];

  assert.deepEqual(
    (await api(otherVendor, "GET", "/country-access/requests/mine")).body.data,
    [],
  );
  assert.equal((await inbox(otherVendor)).total, 0);
  assert.equal(
    (await api(otherVendor, "PATCH", `/notifications/${note.id}/read`)).status,
    404,
  );
  assert.equal(
    (
      await api(
        otherVendor,
        "PATCH",
        `/country-access/requests/${pending}/cancel`,
      )
    ).status,
    404,
  );
  await api(otherVendor, "PATCH", "/notifications/read-all");
  assert.equal((await inbox(vendor)).unreadCount, 1);
});

test("only an active admin can list, review, revoke or set a country", async () => {
  const id = (await ask(vendor)).body.data.id;
  const calls: [string, string, unknown?][] = [
    ["GET", "/country-access/requests"],
    ["GET", "/country-access/requests/pending-count"],
    ["GET", `/country-access/requests/${id}`],
    ["PATCH", `/country-access/requests/${id}/approve`],
    [
      "PATCH",
      `/country-access/requests/${id}/reject`,
      { adminNote: "Nope nope" },
    ],
    ["DELETE", `/country-access/vendors/${vendor.id}/IT`],
    ["PATCH", `/users/${vendor.id}/country`, { country: "IT" }],
  ];

  for (const [method, url, body] of calls) {
    assert.equal((await api(vendor, method, url, body)).status, 403, url);
    assert.equal((await api(customer, method, url, body)).status, 403, url);
    assert.equal((await api(null, method, url, body)).status, 401, url);
  }

  await prisma.user.update({
    where: { id: admin.id },
    data: { isActive: false },
  });
  assert.equal(
    (await api(admin, "PATCH", `/country-access/requests/${id}/approve`))
      .status,
    401,
  );
  assert.deepEqual(await codes(vendor), ["IN"]);
});

test("revoke: live lots stay on sale, can be turned off but not on", async () => {
  const id = (await ask(vendor)).body.data.id;
  await api(admin, "PATCH", `/country-access/requests/${id}/approve`);
  const slab = (await api(vendor, "POST", "/slabs", lot("Italy"))).body.data.id;
  await api(admin, "PATCH", `/slabs/${slab}/approve`, { customerPrice: 150 });

  assert.equal(
    (await api(admin, "DELETE", `/country-access/vendors/${vendor.id}/IT`))
      .status,
    200,
  );
  assert.equal((await inbox(vendor)).items[0].type, "country_access.revoked");
  assert.equal(
    (await api(customer, "GET", "/slabs/marketplace")).body.data.length,
    1,
  );
  assert.equal((await api(vendor, "GET", "/slabs")).body.data.length, 1);
  assert.equal((await api(vendor, "POST", "/slabs", lot("Italy"))).status, 403);

  const set = (status: number) =>
    api(vendor, "PATCH", `/slabs/${slab}/status`, { status });
  assert.equal((await set(0)).status, 200);
  assert.equal((await set(1)).status, 403);

  // The registered country is protected, and a second revoke says so.
  for (const country of ["IN", "IT"]) {
    assert.equal(
      (
        await api(
          admin,
          "DELETE",
          `/country-access/vendors/${vendor.id}/${country}`,
        )
      ).status,
      409,
    );
  }

  const mine = await api(vendor, "GET", "/country-access/requests/mine");
  assert.equal(mine.body.data[0].accessActive, false);
  assert.equal((await ask(vendor)).status, 201);
});

test("cancel: admins are told, and it can't be reviewed after", async () => {
  const id = (await ask(vendor)).body.data.id;
  const url = `/country-access/requests/${id}/cancel`;

  assert.equal((await api(vendor, "PATCH", url)).status, 200);
  assert.equal((await api(vendor, "PATCH", url)).status, 409);
  assert.equal((await inbox(admin)).items[0].type, "country_request.cancelled");
  assert.equal(
    (await api(admin, "PATCH", `/country-access/requests/${id}/approve`))
      .status,
    409,
  );
  assert.equal((await ask(vendor)).status, 201);
});

test("no registered country: nothing allowed, clear message", async () => {
  assert.deepEqual(await codes(homeless), []);

  for (const result of [
    await api(homeless, "POST", "/slabs", lot("India")),
    await ask(homeless),
  ]) {
    assert.equal(result.status, 403);
    assert.equal(
      result.body.message,
      "Your country isn't set. Please contact support.",
    );
  }

  await api(admin, "PATCH", `/users/${homeless.id}/country`, { country: "IN" });
  assert.deepEqual(await codes(homeless), ["IN"]);
});

test("admin sets a vendor's country; other roles and countries are refused", async () => {
  await ask(vendor);
  const set = (id: string, country: string) =>
    api(admin, "PATCH", `/users/${id}/country`, { country });

  assert.equal((await set(vendor.id, "DE")).status, 400);
  assert.equal((await set(customer.id, "IN")).status, 404);
  assert.equal((await set(vendor.id, "IT")).status, 200);
  assert.deepEqual(await codes(vendor), ["IT"]);
  assert.equal(
    await prisma.countryAccessRequest.count({ where: { status: "Pending" } }),
    0,
  );
});

test("creating a vendor needs a selling country; registering takes any", async () => {
  const user = (extra: object) => ({
    firstName: "Test",
    email: `n${(counter += 1)}@example.com`,
    password: "Test@12345",
    ...extra,
  });

  assert.equal(
    (await api(admin, "POST", "/users", user({ role: "Vendor" }))).status,
    400,
  );
  assert.equal(
    (
      await api(
        admin,
        "POST",
        "/users",
        user({ role: "Vendor", country: "DE" }),
      )
    ).status,
    400,
  );
  const made = await api(
    admin,
    "POST",
    "/users",
    user({ role: "Vendor", country: "IN" }),
  );
  assert.equal(made.status, 201);
  assert.equal(
    (await prisma.user.findUnique({ where: { id: made.body.data.id } }))
      ?.country,
    "IN",
  );
  assert.equal(
    (await api(admin, "POST", "/users", user({ role: "Customer" }))).status,
    201,
  );
  assert.equal(
    (await api(null, "POST", "/auth/register", user({ country: "DE" }))).body
      .data.country,
    "DE",
  );
});

test("phone is optional, international and unique however it is typed", async () => {
  const make = async (url: string, phone?: string) => {
    counter += 1;
    const who = url === "/auth/register" ? null : admin;
    const result = await api(who, "POST", url, {
      firstName: "Test",
      email: `p${counter}@example.com`,
      password: "Test@12345",
      country: "US",
      role: "Customer",
      phone,
    });

    return { status: result.status, phone: result.body.data?.phone };
  };

  // Blank more than once: a saved "" would make the second one clash.
  for (const blank of ["", "   ", undefined]) {
    assert.deepEqual(await make("/users", blank), { status: 201, phone: null });
  }

  for (const bad of ["12345", "call me", "+1234567890123456"]) {
    assert.equal((await make("/users", bad)).status, 400, bad);
  }

  // Registering is limited to 5 an hour, so only four tries here.
  assert.deepEqual(await make("/auth/register", ""), {
    status: 201,
    phone: null,
  });
  assert.equal((await make("/auth/register", "12345")).status, 400);
  assert.equal(
    (await make("/auth/register", "+91 98765 43210")).phone,
    "+919876543210",
  );
  assert.equal((await make("/auth/register", "+91-98765-43210")).status, 409);
  assert.equal((await make("/users", "+919876543210")).status, 409);
  assert.equal((await make("/users", "(713) 555-0142")).phone, "7135550142");
});

test("admin list: search, status filter and pages", async () => {
  await ask(vendor);
  await ask(otherVendor, "BR");
  const id = (await ask(otherVendor, "ES")).body.data.id;
  await api(admin, "PATCH", `/country-access/requests/${id}/approve`);

  const list = async (query: string) =>
    (await api(admin, "GET", `/country-access/requests?${query}`)).body.data;

  assert.equal((await list("")).total, 3);
  assert.equal((await list("")).pendingCount, 2);
  assert.equal((await list("status=Approved")).total, 1);
  assert.equal((await list("search=brazil")).total, 1);
  assert.equal((await list("search=united%20states")).total, 2);
  assert.equal((await list("search=zzz")).total, 0);
  const page2 = await list("pageSize=2&page=2");
  assert.equal(page2.items.length, 1);
  assert.equal((await list("page=abc&status=bad")).items.length, 3);
});

test("notifications: newest first, pages, read one, read all", async () => {
  for (const country of ["IT", "BR", "ES"]) await ask(vendor, country);

  const box = await inbox(admin);
  assert.equal(box.unreadCount, 3);
  assert.match(box.items[0].message, /Spain/);

  await api(admin, "PATCH", `/notifications/${box.items[0].id}/read`);
  assert.equal((await inbox(admin)).unreadCount, 2);
  await api(admin, "PATCH", "/notifications/read-all");
  assert.equal((await inbox(admin)).unreadCount, 0);
  assert.equal((await inbox(admin2)).unreadCount, 3);
  assert.equal(
    (await api(admin, "GET", "/notifications?page=2&pageSize=2")).body.data
      .items.length,
    1,
  );
});
