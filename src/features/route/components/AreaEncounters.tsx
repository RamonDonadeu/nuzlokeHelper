import { useI18n } from '@/i18n'
import { formatLevels, routePokemonName } from '@/features/route/lib/routeNames'
import { ENCOUNTER_METHODS, type WildEncounter } from '@/types/gameRoutes'
import type { PokemonSummary } from '@/types/pokemon'

interface AreaEncountersProps {
  encounters: WildEncounter[]
  pokemon: Map<string, PokemonSummary>
  onSelectPokemon: (slug: string) => void
}

export function AreaEncounters({ encounters, pokemon, onSelectPokemon }: AreaEncountersProps) {
  const { t, locale } = useI18n()
  const groups = ENCOUNTER_METHODS.map((method) => ({
    method,
    encounters: encounters.filter((encounter) => encounter.method === method),
  })).filter((group) => group.encounters.length > 0)

  return (
    <section>
      <h3>{t('route.wildPokemon')}</h3>
      {groups.length === 0 && <p className="muted">{t('route.noWildPokemon')}</p>}
      {groups.map((group) => (
        <div key={group.method} className="route-method">
          <h4 className="route-method-title">{t(`route.method_${group.method}`)}</h4>
          <ul className="route-encounters">
            {group.encounters.map((encounter) => {
              const { species, minLevel, maxLevel, rate } = encounter
              const summary = pokemon.get(species)
              return (
                <li key={`${species}-${minLevel}`}>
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
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </section>
  )
}
