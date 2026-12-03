import './globals.css'
import { BRAND } from '@/lib/brand'

export const metadata = {
  title: `${BRAND} — qualified customers, every day`,
  description: 'AI agent that finds companies that genuinely need your service and sends you up to 3 a day.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="sq">
      <body>{children}</body>
    </html>
  )
}
