import tailwindcss from '@tailwindcss/vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import { nitro } from 'nitro/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  server: {
    // Reachable from a phone on the same Wi-Fi: open http://<this-machine's-LAN-IP>:3000.
    host: true,
    port: 3000,
  },
  resolve: { tsconfigPaths: true },
  plugins: [
    tailwindcss(),
    // TanStack Start: file routes in src/routes, SSR, and server functions (the RSVP API).
    tanstackStart(),
    // Nitro turns the build into a deployable server (.output/). Node by default; set
    // NITRO_PRESET (vercel, netlify, cloudflare-module, …) on the host to target it.
    nitro(),
    viteReact(),
  ],
})
