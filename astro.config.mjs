// @ts-check

import tailwindcss from "@tailwindcss/vite"
import { defineConfig } from "astro/config"
import react from "@astrojs/react"
import sitemap from "@astrojs/sitemap"

// ---------------------------------------------------------------------------
// Site URL — change this to your production domain!
// Used for canonical URLs, sitemap generation, and Open Graph tags.
// ---------------------------------------------------------------------------
const SITE = "https://koakademy.koamishin.com"

// https://astro.build/config
export default defineConfig({
  site: SITE,
  trailingSlash: "never",
  vite: {
    plugins: [tailwindcss()],
  },
  integrations: [
    react(),
    sitemap(),
  ],
})
