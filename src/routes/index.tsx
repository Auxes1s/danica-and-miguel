import { createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { useState } from 'react'

import { GlassButton } from '@/components/liquid-glass'

// Stack probe: one glass button and one server function. Replaced by the real home page.
const ping = createServerFn({ method: 'GET' }).handler(async () => ({ pong: new Date().toISOString() }))

export const Route = createFileRoute('/')({
  loader: () => ping(),
  component: Probe,
})

function Probe() {
  const first = Route.useLoaderData()
  const [pong, setPong] = useState(first.pong)
  return (
    <main className="relative isolate flex min-h-dvh flex-col items-center justify-center gap-6 bg-[#f6f0e6]">
      <span aria-hidden className="absolute top-1/2 left-1/2 -z-10 size-40 -translate-1/2 rounded-full bg-[#c8643b]" />
      <GlassButton size="lg" tint={0.2} onClick={async () => setPong((await ping()).pong)}>
        Ping the server
      </GlassButton>
      <p className="font-mono text-sm">{pong || '…'}</p>
    </main>
  )
}
