import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import jsQR from "jsqr";
import { PNG } from "pngjs";
const base = "http://localhost:3000";
const b = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
const p = await b.newPage(),
  s = await b.newPage({ viewport: { width: 390, height: 860 } });
const folder = "docs/screens/";
mkdirSync(folder, { recursive: true });
async function snap(p, name) {
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(350);
  assert.equal(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    true,
    name + " overflow",
  );
  await p.screenshot({
    path: folder + name + ".png",
    fullPage: !name.startsWith("home"),
  });
}
try {
  p.setDefaultTimeout(12000);
  s.setDefaultTimeout(12000);
  p.on("pageerror", (e) => console.log(e.message.slice(0, 150)));
  await p.goto(base);
  for (const width of [360, 390, 768, 1024, 1440]) {
    await p.setViewportSize({ width, height: 900 });
    await snap(p, "home-" + width);
  }
  await p.locator(".locale").click();
  await snap(p, "home-en");
  await p.locator(".locale").click();
  await p.goto(base + "/demo");
  await p.getByText("4/5", { exact: true }).waitFor();
  await p.locator(".queue").waitFor();
  await snap(p, "demo");
  await p.getByText("Jumeler", { exact: false }).first().click();
  await s.goto(await p.getByText("Lien de jumelage").getAttribute("href"));
  await p.getByText("Jumeler", { exact: false }).first().click();
  await s.locator(".queue").click();
  await snap(s, "staff");
  await s.getByText("Confirmer la visite").click();
  await p.getByText("Présenter le code").waitFor();
  await snap(p, "receipt");
  await p.getByText("Présenter le code").click();
  await s.getByText("Prochain client").click();
  await s.locator(".queue").click();
  await s.getByText("Confirmer l’utilisation").click();
  await p
    .getByText(/Récompense utilisée/)
    .first()
    .waitFor();
  await snap(p, "redemption");
  await p.goto(base + "/dashboard");
  await p.locator(".metrics").waitFor();
  assert.deepEqual((await p.locator("strong").allTextContents()).slice(0, 5), [
    "1",
    "5",
    "1",
    "1",
    "1",
  ]);
  await p.getByText("Affiche QR").click();
  await p.waitForTimeout(500);
  await snap(p, "owner");
  const png = PNG.sync.read(await p.locator(".qr").screenshot());
  const result = jsQR(new Uint8ClampedArray(png.data), png.width, png.height);
  assert.equal(result.data, await p.locator(".sign small").textContent());
  await p.pdf({
    path: "docs/sample.pdf",
    preferCSSPageSize: true,
    printBackground: true,
  });
  await p.goto(result.data);
  await p.locator(".diner").waitFor();
  await p.goto(base + "/admin");
  await p.getByText("Corriger").first().waitFor();
  await snap(p, "review");
  await p.goto(base + "/demo");
  await p.getByText("Faire valider ma visite").click();
  await p.locator(".queue").click();
  await p.getByText("Refuser", { exact: true }).click();
  await p.locator(".diner .receipt").filter({ hasText: "Refusée" }).waitFor();
  await snap(p, "rejected");
  await p.context().setOffline(true);
  await p.getByText("Faire valider ma visite").click();
  await p.locator(".diner .alert").waitFor();
  await snap(p, "offline");
  await p.context().setOffline(false);
  await p.locator(".diner .alert").waitFor({ state: "hidden" });
  p.on("dialog", (dialog) => dialog.accept());
  await Promise.all([
    p.waitForNavigation(),
    p.locator(".toolbar select").selectOption("gold"),
  ]);
  await p.waitForLoadState("load");
  await p.goto(base + "/me");
  await p.locator(".gold").waitFor();
  await snap(p, "gold");
  await p.goto(base + "/onboarding");
  await p.locator("input").fill("sainte dorothee");
  await p.getByText("Sainte-Dorothée", { exact: true }).click();
  await p.getByText("Continuer", { exact: true }).click();
  await p.getByText("Brunch", { exact: true }).click();
  await snap(p, "onboarding");
  await p.getByText("Enregistrer", { exact: true }).click();
  await p.waitForURL("**/me/passport");
  await p.goto(base + "/explore");
  await p.locator("input").fill("xyz");
  await snap(p, "empty");
  console.log("Browser checks passed");
} finally {
  await b.close();
}
