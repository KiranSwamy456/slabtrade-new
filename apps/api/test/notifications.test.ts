import assert from "node:assert/strict";
import { test } from "node:test";

import { prisma } from "../src/database/prisma";

import {
  admin,
  admin2,
  api,
  customer,
  inbox,
  lot,
  otherVendor,
  person,
  vendor,
  type Person,
} from "./helpers";

const VENDOR_PRICE = 111;
const CUSTOMER_PRICE = 777;

/** Uploads a lot and approves it, then empties every inbox. */
async function lotForSale(who: Person, country: "India" | "USA") {
  const { id } = (
    await api(
      who,
      "POST",
      "/slabs",
      lot(country, { unitPrice: String(VENDOR_PRICE) }),
    )
  ).body.data;

  await api(admin, "PATCH", `/slabs/${id}/approve`, {
    customerPrice: CUSTOMER_PRICE,
  });
  await prisma.notification.deleteMany();

  return id as string;
}

const placeOrder = (items: { slabListingId: string; quantity: number }[]) =>
  api(customer, "POST", "/orders", {
    items,
    paymentMethod: "COD",
    shippingName: "Cara Customer",
    shippingPhone: "5551234567",
    shippingAddressLine1: "1 Main St",
    shippingCity: "Austin",
    shippingState: "TX",
    shippingPostalCode: "73301",
    shippingCountry: "USA",
  });

const setStatus = (id: string, status: string) =>
  api(admin, "PATCH", `/orders/${id}/status`, { status });

/** Fills an inbox directly: number 1 is the oldest. */
const fill = (who: Person, count: number, type = "order.placed") =>
  prisma.notification.createMany({
    data: Array.from({ length: count }, (_, index) => ({
      recipientId: who.id,
      type,
      title: `Number ${index + 1}`,
      message: "x",
      // Pairs share a time, as when several are saved at once.
      createdAt: new Date(Date.UTC(2026, 0, 1, 0, Math.floor(index / 2))),
    })),
  });

test("new lot: every active admin is asked to act, until one does", async () => {
  const retired = await person("Admin", undefined, false);
  const form = lot("India");
  form.append(
    "images",
    new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], {
      type: "image/jpeg",
    }),
    "a.jpg",
  );
  const { id, images } = (await api(vendor, "POST", "/slabs", form)).body.data;

  for (const who of [admin, admin2]) {
    const { items, unreadCount } = await inbox(who);
    assert.equal(unreadCount, 1);
    assert.equal(items[0].type, "slab.submitted");
    assert.equal(items[0].title, "New lot waiting for approval");
    assert.match(items[0].message, /^Stainless Steel from Vendor No\d+$/);
    assert.equal(items[0].link, "/admin/slabs");
    assert.equal(items[0].image, images[0]);
    assert.equal(items[0].needsAction, true);
  }
  assert.equal(
    await prisma.notification.count({ where: { recipientId: retired.id } }),
    0,
  );
  assert.equal((await inbox(vendor)).items.length, 0);

  await api(admin, "PATCH", `/slabs/${id}/approve`, { customerPrice: 150 });
  assert.equal((await inbox(admin2)).items[0].needsAction, false);

  // Leaves nothing behind in the uploads folder.
  const { default: fs } = await import("node:fs");
  fs.rmSync(`.${images[0]}`);
});

test("lot approved and rejected: only its vendor, only on a real change", async () => {
  const { id } = (await api(vendor, "POST", "/slabs", lot("India"))).body.data;
  const approve = (price: number) =>
    api(admin, "PATCH", `/slabs/${id}/approve`, { customerPrice: price });

  assert.equal((await approve(150)).status, 200);
  let box = await inbox(vendor);
  assert.equal(box.items.length, 1);
  assert.equal(box.items[0].title, "Stainless Steel was approved");
  assert.equal(box.items[0].message, "Buyers can now see this lot.");
  assert.equal(box.items[0].link, "/vendor/my-slabs");
  assert.equal(box.items[0].needsAction, false);

  // Approved again to change the price: saved, but not news.
  assert.equal((await approve(175)).status, 200);
  assert.equal(
    Number(
      (await prisma.slabListing.findUnique({ where: { id } }))?.customerPrice,
    ),
    175,
  );
  assert.equal((await inbox(vendor)).items.length, 1);

  await api(admin, "PATCH", `/slabs/${id}/reject`);
  await api(admin, "PATCH", `/slabs/${id}/reject`);
  box = await inbox(vendor);
  assert.equal(box.items.length, 2);
  assert.equal(box.items[0].type, "slab.rejected");
  assert.equal(box.items[0].title, "Stainless Steel was rejected");
  assert.equal((await inbox(otherVendor)).items.length, 0);
});

test("order placed: customer, admins, and each vendor once about their own", async () => {
  const [first, second, other] = [
    await lotForSale(vendor, "India"),
    await lotForSale(vendor, "India"),
    await lotForSale(otherVendor, "USA"),
  ];
  const placed = await placeOrder([
    { slabListingId: first, quantity: 1 },
    { slabListingId: second, quantity: 2 },
    { slabListingId: other, quantity: 1 },
  ]);
  const { id, orderNumber } = placed.body.data;

  assert.equal(placed.status, 201);
  assert.equal("customer" in placed.body.data, false);

  const mine = (await inbox(customer)).items;
  assert.equal(mine.length, 1);
  assert.equal(mine[0].title, `Order ${orderNumber} was placed`);
  assert.match(mine[0].message, /^4 items\./);
  assert.equal(mine[0].link, "/customer/orders");

  const task = (await inbox(admin)).items;
  assert.equal(task.length, 1);
  assert.equal(task[0].title, `New order ${orderNumber}`);
  assert.match(task[0].message, /^Customer No\d+ ordered 4 items\.$/);
  assert.equal(task[0].needsAction, true);

  const theirs = (await inbox(vendor)).items;
  assert.equal(theirs.length, 1);
  assert.equal(theirs[0].title, "New order for Stainless Steel");
  assert.equal(theirs[0].message, `3 slabs in order ${orderNumber}.`);
  assert.equal(theirs[0].link, "/vendor");
  assert.match((await inbox(otherVendor)).items[0].message, /^1 slab in/);

  await setStatus(id, "Confirmed");
  assert.equal((await inbox(admin)).items[0].needsAction, false);
});

test("order status: customer and vendors, once per real change", async () => {
  const id = (
    await placeOrder([
      { slabListingId: await lotForSale(vendor, "India"), quantity: 3 },
    ])
  ).body.data.id;
  await prisma.notification.deleteMany();

  // Two admins at the same moment: one change, one notification.
  await Promise.all([setStatus(id, "Confirmed"), setStatus(id, "Confirmed")]);
  assert.equal((await inbox(customer)).items.length, 1);

  await setStatus(id, "Shipped");
  await setStatus(id, "Shipped");
  await setStatus(id, "Delivered");
  await setStatus(id, "Pending");
  await setStatus(id, "Cancelled");

  const expected = [
    "order.cancelled",
    "order.delivered",
    "order.shipped",
    "order.confirmed",
  ];

  for (const who of [customer, vendor]) {
    const { items } = await inbox(who);
    assert.deepEqual(
      items.map((item: { type: string }) => item.type),
      expected,
    );
  }

  const [, , shipped] = (await inbox(customer)).items;
  assert.match(shipped.title, /^Order SLB-\w+ has shipped$/);
  assert.equal(shipped.message, "3 items are on the way.");
  assert.equal(
    (await inbox(vendor)).items[2].message,
    "3 slabs of Stainless Steel.",
  );
  assert.equal((await inbox(admin)).items.length, 0);
  assert.equal((await inbox(otherVendor)).items.length, 0);
});

test("no notification holds a price or a link to another site", async () => {
  const id = await lotForSale(vendor, "India");
  const order = (await placeOrder([{ slabListingId: id, quantity: 1 }])).body
    .data;
  for (const status of ["Confirmed", "Shipped", "Delivered", "Cancelled"]) {
    await setStatus(order.id, status);
  }
  await api(admin, "PATCH", `/slabs/${id}/reject`);

  const all = await prisma.notification.findMany();
  assert.ok(all.length >= 12);

  for (const { title, message, metadata, link } of all) {
    const text = `${title} ${message} ${JSON.stringify(metadata)}`.replace(
      order.orderNumber,
      "",
    );
    assert.doesNotMatch(text, /\$|111|777/);
    assert.match(link ?? "", /^\/(vendor|customer|admin)/);
  }
});

test("a failed notification never fails the upload, approval or order", async () => {
  const forSale = await lotForSale(vendor, "India");
  await prisma.$executeRawUnsafe(
    `ALTER TABLE notifications ADD CONSTRAINT boom CHECK (type NOT LIKE 'slab.%' AND type <> 'order.placed')`,
  );

  try {
    const uploaded = await api(vendor, "POST", "/slabs", lot("India"));
    assert.equal(uploaded.status, 201);
    assert.equal(
      (
        await api(admin, "PATCH", `/slabs/${uploaded.body.data.id}/approve`, {
          customerPrice: 150,
        })
      ).status,
      200,
    );
    assert.equal(
      (await placeOrder([{ slabListingId: forSale, quantity: 1 }])).status,
      201,
    );
  } finally {
    await prisma.$executeRawUnsafe(
      `ALTER TABLE notifications DROP CONSTRAINT boom`,
    );
  }

  // The customer's failed; the others still arrived.
  assert.equal((await inbox(customer)).items.length, 0);
  assert.equal((await inbox(admin)).items[0].type, "order.review");
  assert.equal((await inbox(vendor)).items[0].type, "order.received");
});

test("user A can't see, mark or delete user B's notifications", async () => {
  await fill(vendor, 1);
  const { id } = (await inbox(vendor)).items[0];

  for (const intruder of [otherVendor, customer, admin]) {
    assert.equal((await inbox(intruder)).items.length, 0);
    // Asking for someone else's in the request changes nothing.
    assert.equal(
      (await inbox(intruder, `?recipientId=${vendor.id}&userId=${vendor.id}`))
        .items.length,
      0,
    );

    for (const [method, path] of [
      ["PATCH", `/notifications/${id}/read`],
      ["PATCH", `/notifications/${id}/unread`],
      ["DELETE", `/notifications/${id}`],
    ] as const) {
      const response = await api(intruder, method, path, {
        recipientId: vendor.id,
        userId: vendor.id,
      });
      assert.equal(response.status, 404);
    }

    await api(intruder, "PATCH", "/notifications/read-all");
  }

  const { items, unreadCount } = await inbox(vendor);
  assert.equal(unreadCount, 1);
  assert.equal(items[0].readAt, null);

  for (const [method, path] of [
    ["GET", "/notifications"],
    ["GET", "/notifications/unread-count"],
    ["DELETE", `/notifications/${id}`],
  ] as const) {
    assert.equal((await api(null, method, path)).status, 401);
  }
});

test("read, unread, read all and delete", async () => {
  await fill(admin, 3);
  await fill(admin2, 3);
  const count = async (who: Person) =>
    (await api(who, "GET", "/notifications/unread-count")).body.data;
  const { items } = await inbox(admin);
  const url = `/notifications/${items[0].id}`;

  assert.deepEqual(await count(admin), {
    unreadCount: 3,
    latestId: items[0].id,
  });

  assert.equal((await api(admin, "PATCH", `${url}/read`)).status, 200);
  const { readAt } = (await inbox(admin)).items[0];
  await api(admin, "PATCH", `${url}/read`);
  assert.equal((await inbox(admin)).items[0].readAt, readAt);
  assert.equal((await count(admin)).unreadCount, 2);

  assert.equal((await api(admin, "PATCH", `${url}/unread`)).status, 200);
  assert.equal((await count(admin)).unreadCount, 3);

  assert.equal((await api(admin, "DELETE", url)).status, 200);
  assert.equal((await api(admin, "DELETE", url)).status, 404);
  assert.deepEqual(await count(admin), {
    unreadCount: 2,
    latestId: items[1].id,
  });

  // Gone for its owner, in every way, but still in the database.
  assert.equal((await inbox(admin)).items.length, 2);
  for (const action of ["read", "unread"]) {
    assert.equal((await api(admin, "PATCH", `${url}/${action}`)).status, 404);
  }

  await api(admin, "PATCH", "/notifications/read-all");
  assert.equal((await count(admin)).unreadCount, 0);

  const kept = await prisma.notification.findUniqueOrThrow({
    where: { id: items[0].id },
  });
  assert.ok(kept.deletedAt);
  assert.equal(kept.readAt, null);
  assert.equal((await count(admin2)).unreadCount, 3);
});

test("filters, and loading more without gaps or repeats", async () => {
  await fill(admin, 5);
  await fill(admin, 2, "slab.submitted");
  await fill(admin, 1, "country_request.created");

  const types = async (query: string) =>
    (await inbox(admin, query)).items.map(
      (item: { type: string }) => item.type,
    );

  assert.equal((await types("")).length, 8);
  assert.deepEqual(
    new Set(await types("?filter=orders")),
    new Set(["order.placed"]),
  );
  assert.equal((await types("?filter=orders")).length, 5);
  assert.equal((await types("?filter=slabs")).length, 2);

  const [first] = (await inbox(admin, "?filter=orders")).items;
  await api(admin, "PATCH", `/notifications/${first.id}/read`);
  assert.equal((await types("?filter=unread")).length, 7);

  const seen: string[] = [];
  let cursor: string | null = null;

  do {
    const page: { items: { id: string }[]; nextCursor: string | null } =
      await inbox(
        admin,
        `?limit=3${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`,
      );
    seen.push(...page.items.map((item) => item.id));
    cursor = page.nextCursor;

    // The row the next page starts after is deleted meanwhile.
    if (seen.length === 3) {
      await api(admin, "DELETE", `/notifications/${seen[2]}`);
    }
  } while (cursor);

  assert.equal(seen.length, 8);
  assert.equal(new Set(seen).size, 8);

  // Nonsense falls back to the first page of everything.
  assert.equal((await types("?filter=bad&cursor=bad&limit=bad")).length, 7);
});
