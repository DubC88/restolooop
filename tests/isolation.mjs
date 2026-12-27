import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const p = await b.newPage();
  const pilot = "http://localhost:3001";
  await p.goto(pilot + "/me/passport");
  await p.getByText("Pilote en attente").waitFor({ timeout: 8000 });
  await p.goto(pilot + "/demo");
  await p.waitForTimeout(500);
  assert.equal(await p.locator(".toolbar,.notice").count(), 0);
  for (const [host, origin, op] of [
    [pilot, pilot, "reset"],
    [pilot, pilot, "init"],
    ["http://localhost:3000", pilot, "init"],
  ]) {
    const r = await fetch(host + "/api/counter", {
      method: "POST",
      headers: { origin, "content-type": "application/json" },
      body: JSON.stringify({ op }),
    });
    assert.ok(r.status >= 400);
  }
  console.log("Unconfigured pilot and cross-origin checks passed");
} finally {
  await b.close();
}
