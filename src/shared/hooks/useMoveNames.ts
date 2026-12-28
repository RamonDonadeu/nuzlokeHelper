import { useEffect, useState } from 'react'
import { ensureMoveIndex } from '@/lib/localizedNames'

/** Renders again once move names can be shown in the player's language. */
export function useMoveNames(): void {
  const [, setReady] = useState(false)

  useEffect(() => {
    let cancelled = false
    ensureMoveIndex().then(
      () => {
        if (!cancelled) setReady(true)
      },
      () => undefined,
    )
    return () => {
      cancelled = true
    }
  }, [])
}
