import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { buildTrainerTeam } from '@/features/route/lib/trainerTeam'
import { useI18n } from '@/i18n'
import { useToast } from '@/shared/components/Toast'
import type { GameTrainer } from '@/types/gameRoutes'
import type { PokemonSlot } from '@/types/profile'

export function useFightTrainer(
  opponentTeam: PokemonSlot[],
  setOpponentTeam: (slots: PokemonSlot[]) => void,
) {
  const { t } = useI18n()
  const { showErrorToast } = useToast()
  const navigate = useNavigate()
  const [toConfirm, setToConfirm] = useState<GameTrainer | null>(null)
  const [loadingId, setLoadingId] = useState<string | null>(null)

  const start = async (trainer: GameTrainer) => {
    setToConfirm(null)
    setLoadingId(trainer.id)
    try {
      setOpponentTeam(await buildTrainerTeam(trainer))
      navigate('/battle')
    } catch {
      showErrorToast(t('route.fightError', { name: trainer.name }))
      setLoadingId(null)
    }
  }

  return {
    toConfirm,
    loadingId,
    fight: (trainer: GameTrainer) => {
      if (opponentTeam.length > 0) setToConfirm(trainer)
      else void start(trainer)
    },
    confirm: () => {
      if (toConfirm) void start(toConfirm)
    },
    cancel: () => setToConfirm(null),
  }
}
