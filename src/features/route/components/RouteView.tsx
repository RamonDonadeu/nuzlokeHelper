import { useNavigate } from 'react-router-dom'
import { AreaEncounters } from '@/features/route/components/AreaEncounters'
import { AreaList } from '@/features/route/components/AreaList'
import { TrainerCard } from '@/features/route/components/TrainerCard'
import { useAreaPokemon } from '@/features/route/hooks/useAreaPokemon'
import { useFightTrainer } from '@/features/route/hooks/useFightTrainer'
import { useGameRoutes } from '@/features/route/hooks/useGameRoutes'
import { useI18n } from '@/i18n'
import { getGameLabel } from '@/lib/gameCatalog'
import { ConfirmDialog } from '@/shared/components/ConfirmDialog'
import type { GameArea } from '@/types/gameRoutes'
import { getProfileGame, type PokemonSlot, type ProfileSettings } from '@/types/profile'

interface RouteViewProps extends OpponentProps {
  settings: ProfileSettings
  onSelectArea: (areaId: string) => void
}

interface OpponentProps {
  opponentTeam: PokemonSlot[]
  onOpponentTeamChange: (slots: PokemonSlot[]) => void
}

function AreaPanel({
  area,
  opponentTeam,
  onOpponentTeamChange,
}: OpponentProps & { area: GameArea }) {
  const { t } = useI18n()
  const navigate = useNavigate()
  const pokemon = useAreaPokemon(area)
  const { toConfirm, loadingId, fight, confirm, cancel } = useFightTrainer(
    opponentTeam,
    onOpponentTeamChange,
  )
  return (
    <div className="card route-panel">
      <h2>{area.name}</h2>
      <AreaEncounters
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

export function RouteView({ settings, onSelectArea, ...opponent }: RouteViewProps) {
  const { t, locale } = useI18n()
  const game = getProfileGame(settings.config)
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
  const area = areas.find(({ id }) => id === settings.routeAreaId) ?? areas[0]
  return (
    <div className="route-view">
      <aside className="card route-sidebar">
        <h2>{game && getGameLabel(game, locale)}</h2>
        <p className="muted route-source">{t('route.source', { source, count: areas.length })}</p>
        <AreaList areas={areas} selectedId={area.id} onSelect={onSelectArea} />
      </aside>
      <AreaPanel key={area.id} area={area} {...opponent} />
    </div>
  )
}
