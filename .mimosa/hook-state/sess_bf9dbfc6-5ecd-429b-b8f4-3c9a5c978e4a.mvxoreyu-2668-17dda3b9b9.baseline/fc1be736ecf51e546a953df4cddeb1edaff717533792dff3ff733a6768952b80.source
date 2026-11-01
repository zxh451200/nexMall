import { ArrowUp } from 'lucide-react'
import { useEffect, useState } from 'react'

export function BackToTop() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 600)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  if (!visible) return null
  return (
    <button
      type="button"
      aria-label="Back to top"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      className="fixed bottom-20 end-4 z-40 hidden h-10 w-10 items-center justify-center border border-border bg-card text-foreground shadow-md transition hover:border-primary hover:text-primary md:flex"
    >
      <ArrowUp className="h-4 w-4" aria-hidden="true" />
    </button>
  )
}
