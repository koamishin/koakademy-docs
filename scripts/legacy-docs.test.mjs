import { strict as assert } from "node:assert"
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { test } from "node:test"
import { writeLegacyRedirects } from "./legacy-docs.mjs"

const manifest = JSON.parse(readFileSync(new URL("../legacy-docs.json", import.meta.url), "utf8"))
const site = "https://koakademy.koamishin.com"
function fixture(fn) {
  const dir = mkdtempSync(join(tmpdir(), "doc-redirect-test-"))
  try { fn(dir) } finally { rmSync(dir, { recursive: true, force: true }) }
}
function makePage(dir, route) {
  const folder = join(dir, route.slice(1))
  mkdirSync(folder, { recursive: true })
  writeFileSync(join(folder, "index.html"), "Canonical documentation test fixture")
}
test("all old paths generate redirects and retain search/hash on navigation", () => fixture(dir => {
  for (const target of new Set(Object.values(manifest))) makePage(dir, target)
  writeLegacyRedirects(dir, manifest, site)
  for (const [from, target] of Object.entries(manifest)) {
    const html = readFileSync(join(dir, from.slice(1), "index.html"), "utf8")
    assert.ok(html.includes(site + target))
    assert.ok(html.includes('href="' + target + '"'))
    assert.ok(html.includes("location.search + location.hash"))
    assert.ok(html.includes('name="robots" content="noindex, follow"'))
  }
}))
test("missing destinations fail before a redirect is published", () => fixture(dir => {
  makePage(dir, "/koakademy/")
  assert.throws(() => writeLegacyRedirects(dir, { "/docs": "/koakademy/", "/api": "/koakademy/missing/" }, site), /Missing canonical/)
  assert.equal(existsSync(join(dir, "docs", "index.html")), false)
}))
test("reject path traversal and refuse to overwrite surviving old pages", () => fixture(dir => {
  makePage(dir, "/koakademy/")
  assert.throws(() => writeLegacyRedirects(dir, { "/docs/..": "/koakademy/" }, site), /Invalid documentation/)
  makePage(dir, "/docs")
  assert.throws(() => writeLegacyRedirects(dir, { "/docs": "/koakademy/" }, site), /still exists/)
}))
