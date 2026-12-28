import { useNavigate } from 'react-router-dom'
import { AreaCatchStatus } from '@/features/route/components/AreaCatchStatus'
import { AreaEncounters } from '@/features/route/components/AreaEncounters'
import { AreaList } from '@/features/route/components/AreaList'
import { TrainerCard } from '@/features/route/components/TrainerCard'
import { useAreaPokemon } from '@/features/route/hooks/useAreaPokemon'
import { useCatchPokemon, type CatchHandler } from '@/features/route/hooks/useCatchPokemon'
import { useFightTrainer } from '@/features/route/hooks/useFightTrainer'
import { useGameRoutes } from '@/shared/hooks/useGameRoutes'
import { useI18n } from '@/i18n'
import { getAreaCatches, toggleLostArea } from '@/lib/areaCatches'
import { getGameLabel } from '@/lib/gameCatalog'
import { ConfirmDialog } from '@/shared/components/ConfirmDialog'
import type { GameArea } from '@/types/gameRoutes'
import { getProfileGame, type PokemonSlot, type RunProfile } from '@/types/profile'

interface RouteViewProps extends RunProps {
  onSelectArea: (areaId: string) => void
}

interface RunProps {
  profile: RunProfile
  onOpponentTeamChange: (slots: PokemonSlot[]) => void
  onCatch: CatchHandler
  onLostAreasChange: (areaIds: string[]) => void
}

function AreaPanel({
  area,
  profile,
  onOpponentTeamChange,
  onCatch,
  onLostAreasChange,
}: RunProps & { area: GameArea }) {
  const { t } = useI18n()
  const navigate = useNavigate()
  const pokemon = useAreaPokemon(area)
  const { toConfirm, loadingId, fight, confirm, cancel } = useFightTrainer(
    profile.opponentTeam,
    onOpponentTeamChange,
  )
  const catches = getAreaCatches(profile, area.id)
  const { toConfirm: catchToConfirm, catchPokemon, confirmCatch, cancelCatch } = useCatchPokemon(
    area,
    profile,
    catches,
    onCatch,
  )
  return (
    <div className="card route-panel">
      <h2>{area.name}</h2>
      {(area.encounters.length > 0 || catches.status !== 'free') && (
        <AreaCatchStatus
          catches={catches}
          fallenIds={new Set(profile.deathBox.map((slot) => slot.slotId))}
          onToggleLost={() =>
            onLostAreasChange(toggleLostArea(profile.settings.lostAreaIds, area.id))
          }
        />
      )}
      <AreaEncounters
        isUsed={catches.status !== 'free'}
        onCatch={catchPokemon}
        encounters={area.encounters}
        pokemon={pokemon}
        onSelectPokemon={(slug) => navigate(`/search?q=${encodeURIComponent(slug)}`)}
      />
      <section>
        <h3>{t('route.trainers', { count: area.trainers.length })}</h3>
        {area.trainers.length === 0 && <p className="muted">{t('route.noTrainers')}</p>}
        {area.trainers.map((trainer) => (
          <TrainerCard
            key={trainer.id}
            trainer={trainer}
            pokemon={pokemon}
            loading={loadingId === trainer.id}
            onFight={() => fight(trainer)}
          />
        ))}
      </section>
      {catchToConfirm && (
        <ConfirmDialog
          title={t('route.catchAgainTitle')}
          message={t(catches.status === 'lost' ? 'route.catchLost' : 'route.catchAgain', {
            area: area.name,
          })}
          confirmLabel={t('route.catch')}
          onConfirm={confirmCatch}
          onCancel={cancelCatch}
        />
      )}
      {toConfirm && (
        <ConfirmDialog
          title={t('route.fightConfirmTitle')}
          message={t('route.fightConfirm', { name: toConfirm.name })}
          confirmLabel={t('route.fight')}
          onConfirm={confirm}
          onCancel={cancel}
        />
      )}
    </div>
  )
}

export function RouteView({ onSelectArea, ...run }: RouteViewProps) {
  const { profile } = run
  const { t, locale } = useI18n()
  const game = getProfileGame(profile.settings.config)
  const state = useGameRoutes(game?.id ?? null)

  if (state.status !== 'ready') {
    return (
      <section className="card">
        <h2>{t('tabs.route')}</h2>
        <p className="muted" role="status">
          {t(`route.${state.status}`)}
        </p>
      </section>
    )
  }

  const { areas, source } = state.routes
  const area = areas.find(({ id }) => id === profile.settings.routeAreaId) ?? areas[0]
  return (
    <div className="route-view">
      <aside className="card route-sidebar">
        <h2>{game && getGameLabel(game, locale)}</h2>
        <p className="muted route-source">{t('route.source', { source, count: areas.length })}</p>
        <AreaList
          areas={areas}
          selectedId={area.id}
          statusOf={(areaId) => getAreaCatches(profile, areaId).status}
          onSelect={onSelectArea}
        />
      </aside>
      <AreaPanel key={area.id} area={area} {...run} />
    </div>
  )
}
