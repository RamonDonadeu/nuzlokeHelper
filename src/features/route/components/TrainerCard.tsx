import { useI18n } from '@/i18n'
import {
  routeAbilityName,
  routeItemName,
  routePokemonName,
} from '@/features/route/lib/routeNames'
import { moveLabel } from '@/lib/moveLabel'
import type { GameTrainer, TrainerPokemon, TrainerVariant } from '@/types/gameRoutes'
import type { PokemonSummary } from '@/types/pokemon'

interface TrainerCardProps {
  trainer: GameTrainer
  pokemon: Map<string, PokemonSummary>
  loading: boolean
  onFight: () => void
}

function TeamMember({ member, summary }: { member: TrainerPokemon; summary?: PokemonSummary }) {
  const { t, locale } = useI18n()
  const abilities = (member.abilities ?? []).map((slug) => routeAbilityName(slug, locale))
  return (
    <li className="route-member">
      <span className="route-sprite">
        {summary?.sprite && <img src={summary.sprite} alt="" loading="lazy" />}
      </span>
      <div className="route-member-details">
        <p>
          <strong>{routePokemonName(member.species, locale)}</strong>{' '}
          <span className="muted">{t('team.level', { level: member.level })}</span>{' '}
          {summary?.types.map((type) => (
            <span key={type} className={`type-badge type-${type}`}>
              {type}
            </span>
          ))}
        </p>
        <p>
          {abilities.join(` ${t('route.or')} `)}
          {member.item && ` · ${routeItemName(member.item, locale)}`}
        </p>
        <ul className="route-moves">
          {member.moves?.map((slug) => <li key={slug}>{moveLabel(slug, locale)}</li>)}
        </ul>
      </div>
    </li>
  )
}

export function TrainerCard({ trainer, pokemon, loading, onFight }: TrainerCardProps) {
  const { t, locale } = useI18n()
  const variantLabel = ({ number, total, species }: TrainerVariant) =>
    species
      ? t('route.variantWith', { name: routePokemonName(species, locale) })
      : t('route.variant', { number, total })
  const topLevel = Math.max(...trainer.team.map((member) => member.level))
  return (
    <details className={`route-trainer${trainer.boss ? ' route-trainer--boss' : ''}`} open={trainer.boss}>
      <summary>
        <span className="route-trainer-name">
          <span className="muted">{trainer.trainerClass}</span> <strong>{trainer.name}</strong>
          {trainer.variant && (
            <span className="muted"> · {variantLabel(trainer.variant)}</span>
          )}
        </span>
        <span className="route-trainer-team" aria-hidden="true">
          {trainer.team.map((member, index) => {
            const sprite = pokemon.get(member.species)?.sprite
            return sprite && <img key={index} src={sprite} alt="" loading="lazy" />
          })}
        </span>
        <span className="muted">{t('team.level', { level: topLevel })}</span>
        <button
          type="button"
          className={`btn btn-sm${trainer.boss ? ' btn-primary' : ''}`}
          disabled={loading}
          onClick={(event) => {
            event.preventDefault()
            onFight()
          }}
        >
          {t(loading ? 'route.fightLoading' : 'route.fight')}
        </button>
      </summary>
      <ul className="route-team">
        {trainer.team.map((member, index) => (
          <TeamMember key={index} member={member} summary={pokemon.get(member.species)} />
        ))}
      </ul>
    </details>
  )
}
