import test from "node:test";
import assert from "node:assert/strict";

import { isSrvDnsError } from "../src/config/db.js";

test("MongoDB SRV DNS errors are recognized", () => {
  assert.equal(
    isSrvDnsError({ code: "ECONNREFUSED", syscall: "querySrv" }),
    true,
  );
  assert.equal(
    isSrvDnsError({ message: "queryTxt ECONNREFUSED _mongodb._tcp.example" }),
    true,
  );
  assert.equal(
    isSrvDnsError({ cause: { code: "ECONNREFUSED", syscall: "querySrv" } }),
    true,
  );
  assert.equal(isSrvDnsError({ message: "MongoServerSelectionError" }), false);
});
