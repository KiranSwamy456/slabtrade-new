/** A running API and one signed-in person of each kind, fresh for each test. */
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, beforeEach } from "node:test";

import app from "../src/app";
import { generateAccessToken } from "../src/common/utils/jwt";
import { prisma } from "../src/database/prisma";

let server: Server;
let base = "";
let counter = 0;

export const roles: Record<string, string> = {};

export type Person = { id: string; token: string };

export let vendor: Person;
export let otherVendor: Person;
/** A vendor without a registered country. */
export let homeless: Person;
export let admin: Person;
export let admin2: Person;
export let customer: Person;

export async function person(role: string, country?: string, isActive = true) {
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

export async function api(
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

export function lot(
  country: keyof typeof PORTS,
  extra: Record<string, string> = {},
) {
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

export const inbox = async (who: Person, query = "") =>
  (await api(who, "GET", `/notifications${query}`)).body.data;

before(async () => {
  for (const name of ["Admin", "Vendor", "Customer", "Support"]) {
    roles[name] = (await prisma.role.create({ data: { name } })).id;
  }

  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  base = `http://localhost:${(server.address() as AddressInfo).port}`;
});

/** Test files share the database, one after the other. */
async function clear() {
  await prisma.order.deleteMany();
  await prisma.slabListing.deleteMany();
  await prisma.user.deleteMany();
}

beforeEach(async () => {
  await clear();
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
  await clear();
  await prisma.role.deleteMany();
  await prisma.$disconnect();
});
