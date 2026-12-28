import { useI18n } from '@/i18n'
import type { EvolutionCondition } from '@/lib/evolution'
import { displayItemName, getLocalizedPokemonNameBySlug } from '@/lib/localizedNames'
import type { EvolutionChoice } from '@/types/profile'

interface EvolutionPromptProps {
  choice: EvolutionChoice
  onEvolve: (optionIndex: number) => void
  onDismiss: () => void
}

export function EvolutionPrompt({ choice, onEvolve, onDismiss }: EvolutionPromptProps) {
  const { t, locale } = useI18n()
  const isManual = choice.source === 'manual'
  const name = choice.pokemonName

  const describe = ({ kind, level, item }: EvolutionCondition): string => {
    const itemName = item && displayItemName(item, locale)
    if (kind === 'level') return t('evolution.byLevel', { level: level ?? '' })
    if (kind === 'item' && itemName) return t('evolution.byItem', { item: itemName })
    if (kind === 'trade') {
      return itemName ? t('evolution.byTradeWith', { item: itemName }) : t('evolution.byTrade')
    }
    return t(kind === 'friendship' ? 'evolution.byFriendship' : 'evolution.byOther')
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal card">
        <h3>{t(isManual ? 'evolution.manualTitle' : 'evolution.prompt', { name })}</h3>
        {choice.fromLevel !== choice.toLevel && (
          <p className="muted">
            {t('team.level', { level: choice.fromLevel })} → {choice.toLevel}
          </p>
        )}
        {choice.options.length > 1 && <p>{t('evolution.pickStage')}</p>}

        <div className="evolution-options">
          {choice.options.map((option, index) => (
            <button
              key={option.speciesId}
              type="button"
              className="evolution-option btn"
              onClick={() => onEvolve(index)}
            >
              <img src={option.sprite} alt="" />
              <span>{getLocalizedPokemonNameBySlug(option.name, locale)}</span>
              <span className="muted evolution-condition">{describe(option.condition)}</span>
            </button>
          ))}
        </div>

        <button type="button" className="btn btn-ghost btn-block" onClick={onDismiss}>
          {t(isManual ? 'evolution.cancel' : 'evolution.no')}
        </button>
      </div>
    </div>
  )
}
