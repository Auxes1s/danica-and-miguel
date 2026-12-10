import { createFileRoute } from '@tanstack/react-router'

import { NotFound } from '@/components/site/not-found'

// The address 404.html is built from: the app's empty shell (spa.maskPath in vite.config.ts),
// which GitHub Pages serves for any address the site doesn't have.
export const Route = createFileRoute('/404')({
  component: NotFound,
})
