import { useEffect, useMemo, useState } from 'react'
import { fetchMoveDetails, type MoveDetails } from '@/lib/moveTypes'
import type { PokemonSlot } from '@/types/profile'

/** Details of every move set on these slots, keyed by the name as stored on the slot. */
export function useMatchupMoveDetails(slots: PokemonSlot[]): Map<string, MoveDetails | null> {
  const [details, setDetails] = useState<Map<string, MoveDetails | null>>(() => new Map())
  const names = useMemo(
    () => [...new Set(slots.flatMap((slot) => slot.moves ?? []).map((name) => name.trim()).filter(Boolean))],
    [slots],
  )

  useEffect(() => {
    let cancelled = false
    void Promise.all(
      names.map(async (name) => [name, await fetchMoveDetails(name).catch(() => null)] as const),
    ).then((entries) => {
      if (!cancelled) setDetails(new Map(entries))
    })
    return () => {
      cancelled = true
    }
  }, [names])

  return details
}
