import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { Writable } from "node:stream";
import { test } from "node:test";

import pino from "pino";
import pinoHttp from "pino-http";

import { redact } from "../src/common/logger";

test("request logs never contain login tokens or cookies", async () => {
  let output = "";
  const stream = new Writable({
    write(chunk, _encoding, done) {
      output += String(chunk);
      done();
    },
  });
  const log = pinoHttp({ logger: pino({ redact }, stream) });
  const server = createServer((req, res) => {
    log(req, res);
    res.setHeader("Set-Cookie", "session=SECRET-SET");
    res.end("ok");
  }).listen(0);

  await new Promise((resolve) => server.once("listening", resolve));
  await fetch(`http://localhost:${(server.address() as AddressInfo).port}/me`, {
    headers: {
      Authorization: "Bearer SECRET-TOKEN",
      Cookie: "a=SECRET-COOKIE",
    },
  });
  await new Promise((resolve) => server.close(resolve));

  assert.match(output, /"url":"\/me"/);
  assert.match(output, /\[Redacted\]/);
  assert.doesNotMatch(output, /SECRET/);
});
