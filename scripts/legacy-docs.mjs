import { existsSync, mkdirSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"

// Manifest paths are deliberately restricted to known static directory routes.
// Validate every destination before writing anything.
export function writeLegacyRedirects(dist, routes, site) {
  const entries = Object.entries(routes)
  if (entries.length === 0) throw new Error("Empty legacy documentation route map")
  for (const [from, to] of entries) {
    if (!/^\/(docs|api|dev)(\/[a-z0-9-]+)*$/.test(from) ||
        !/^\/koakademy\/(?:[a-z0-9-]+\/)*$/.test(to)) {
      throw new Error("Invalid documentation redirect: " + from + " -> " + to)
    }
    if (!existsSync(join(dist, to.slice(1), "index.html"))) {
      throw new Error("Missing canonical documentation target: " + to)
    }
    if (existsSync(join(dist, from.slice(1), "index.html"))) {
      throw new Error("Legacy documentation page still exists: " + from)
    }
  }
  for (const [from, to] of entries) {
    const output = join(dist, from.slice(1), "index.html")
    mkdirSync(dirname(output), { recursive: true })
    writeFileSync(output, redirectHtml(to, site))
  }
  console.log("Verified and generated " + entries.length + " legacy documentation redirects.")
}

// Static-host-compatible redirect with a usable link when scripts are disabled.
export function redirectHtml(target, site) {
  const canonical = new URL(target, site).href
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, follow">
<link rel="canonical" href="${canonical}">
<title>KoAkademy documentation has moved</title>
<script>location.replace(${JSON.stringify(target)} + location.search + location.hash)</script>
<noscript><meta http-equiv="refresh" content="0;url=${target}"></noscript>
</head>
<body>
<h1>KoAkademy documentation has moved</h1>
<p><a href="${target}">Continue to the current guide</a>.</p>
</body>
</html>
`
}
