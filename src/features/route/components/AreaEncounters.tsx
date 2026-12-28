import { useI18n } from '@/i18n'
import { formatLevels, routePokemonName } from '@/features/route/lib/routeNames'
import { ENCOUNTER_METHODS, type WildEncounter } from '@/types/gameRoutes'
import type { PokemonSummary } from '@/types/pokemon'

interface AreaEncountersProps {
  encounters: WildEncounter[]
  pokemon: Map<string, PokemonSummary>
  onSelectPokemon: (slug: string) => void
  /** The area already had its one encounter. */
  isUsed: boolean
  onCatch: (encounter: WildEncounter) => void
}

export function AreaEncounters({
  encounters,
  pokemon,
  onSelectPokemon,
  isUsed,
  onCatch,
}: AreaEncountersProps) {
  const { t, locale } = useI18n()
  const groups = ENCOUNTER_METHODS.flatMap((method) => {
    const ofMethod = encounters.filter((encounter) => encounter.method === method)
    const parts = [...new Set(ofMethod.map((encounter) => encounter.part))]
    return parts.map((part) => ({
      key: `${method}-${part ?? 0}`,
      title:
        t(`route.method_${method}`) + (part ? ` · ${t('route.part', { number: part })}` : ''),
      encounters: ofMethod.filter((encounter) => encounter.part === part),
    }))
  })

  return (
    <section>
      <h3>{t('route.wildPokemon')}</h3>
      {groups.length === 0 && <p className="muted">{t('route.noWildPokemon')}</p>}
      {groups.map((group) => (
        <div key={group.key} className="route-method">
          <h4 className="route-method-title">{group.title}</h4>
          <ul className="route-encounters">
            {group.encounters.map((encounter) => {
              const { species, minLevel, maxLevel, rate } = encounter
              const summary = pokemon.get(species)
              return (
                <li key={`${species}-${minLevel}`} className="route-encounter-row">
                  <button
                    type="button"
                    className="route-encounter"
                    title={t('route.comparePokemon')}
                    onClick={() => onSelectPokemon(species)}
                  >
                    <span className="route-sprite">
                      {summary?.sprite && <img src={summary.sprite} alt="" loading="lazy" />}
                    </span>
                    <span className="route-encounter-text">
                      <span className="route-encounter-name">{routePokemonName(species, locale)}</span>
                      <span className="muted">
                        {t('team.level', { level: formatLevels(minLevel, maxLevel) })}
                        {rate !== undefined && ` · ${rate}%`}
                      </span>
                    </span>
                    <span className="route-types">
                      {summary?.types.map((type) => (
                        <span key={type} className={`type-badge type-${type}`}>
                          {type}
                        </span>
                      ))}
                    </span>
                  </button>
                  <button
                    type="button"
                    className={`route-catch-button${isUsed ? ' route-catch-button--used' : ''}`}
                    title={t('route.catch')}
                    aria-label={t('route.catchName', { name: routePokemonName(species, locale) })}
                    onClick={() => onCatch(encounter)}
                  >
                    <img src="/pokeball.svg" alt="" />
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </section>
  )
}
