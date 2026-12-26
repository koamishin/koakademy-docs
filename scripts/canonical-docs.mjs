import { execFileSync, spawnSync } from "node:child_process"
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { writeLegacyRedirects } from "./legacy-docs.mjs"

const root = fileURLToPath(new URL("../", import.meta.url))
const pinFile = join(root, "docs-source.json")
const pin = JSON.parse(readFileSync(pinFile, "utf8"))
const repository = "https://github.com/yukazakiri/koakademy.git"
const site = "https://koakademy.koamishin.com"
const mode = process.argv[2]
const validSha = (sha) => /^[0-9a-f]{40}$/.test(sha)
if (pin.repository !== repository || !validSha(pin.commit)) {
  throw new Error("docs-source.json must pin the canonical repository and a full commit SHA")
}
if (!["build", "sync"].includes(mode)) throw new Error("Use canonical-docs.mjs build or sync")

const checkout = mkdtempSync(join(tmpdir(), "koakademy-docs-"))
const git = (...args) => execFileSync("git", args, { cwd: checkout, encoding: "utf8" }).trim()
const run = (command, args, cwd, env = process.env) =>
  execFileSync(command, args, { cwd, env, stdio: "inherit" })

try {
  git("init", "--quiet")
  git("remote", "add", "origin", repository)
  git("fetch", "--quiet", "--depth=1", "origin", pin.commit)

  if (mode === "sync") {
    // Snapshot the merged master ref. Compare trees rather than relying on ancestry
    // (a prior pin may have been squash-merged).
    git("fetch", "--quiet", "--depth=1", "origin", "refs/heads/master")
    const latest = git("rev-parse", "FETCH_HEAD")
    if (!validSha(latest)) throw new Error("Invalid canonical master SHA")
    const diff = spawnSync("git", ["diff", "--quiet", pin.commit, latest, "--", "docs", "composer.json", "scripts/check-docs.mjs"], { cwd: checkout })
    if (diff.status !== 0 && diff.status !== 1) throw new Error("Could not compare canonical documentation")
    if (diff.status === 0) {
      console.log("Canonical documentation inputs have not changed.")
    } else {
      writeFileSync(pinFile, JSON.stringify({ repository, commit: latest }, null, 2) + "\n")
      console.log("Updated canonical docs pin to " + latest + ". Review and commit docs-source.json.")
    }
  } else {
    git("checkout", "--quiet", "--detach", pin.commit)
    if (git("rev-parse", "HEAD") !== pin.commit) throw new Error("Canonical checkout does not match pin")

    const canonicalDocs = join(checkout, "docs")
    const output = join(root, "dist")
    if (!existsSync(join(output, "index.html"))) throw new Error("Build the marketing site first")
    run("node", ["scripts/check-docs.mjs"], checkout)
    run("npm", ["ci", "--no-audit", "--no-fund"], canonicalDocs)
    run("npm", ["run", "build"], canonicalDocs, { ...process.env, KOAKADEMY_DOCS_SITE: site })

    // Astro's dist is rooted at the docs home; assets/links already use the
    // canonical /koakademy base. Never publish an old fallback on build failure.
    const published = join(output, "koakademy")
    rmSync(published, { recursive: true, force: true })
    cpSync(join(canonicalDocs, "dist"), published, { recursive: true })
    const routes = JSON.parse(readFileSync(join(root, "legacy-docs.json"), "utf8"))
    writeLegacyRedirects(output, routes, site)
    writeFileSync(join(published, "source-version.json"), JSON.stringify(pin, null, 2) + "\n")
    const docsSitemap = join(published, "sitemap-index.xml")
    const robots = join(output, "robots.txt")
    if (existsSync(docsSitemap) && existsSync(robots)) {
      const line = "Sitemap: " + site + "/koakademy/sitemap-index.xml"
      const current = readFileSync(robots, "utf8")
      if (!current.includes(line)) writeFileSync(robots, current.trimEnd() + "\n" + line + "\n")
    }
    console.log("Published canonical docs from " + pin.commit)
  }
} finally {
  rmSync(checkout, { recursive: true, force: true })
}
