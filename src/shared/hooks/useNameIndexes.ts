import { useEffect, useState } from 'react'
import { ensureEditorIndexes } from '@/lib/localizedNames'

/** Renders again once moves and items can be shown in the player's language. */
export function useNameIndexes(): void {
  const [, setReady] = useState(false)

  useEffect(() => {
    let cancelled = false
    ensureEditorIndexes().then(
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
