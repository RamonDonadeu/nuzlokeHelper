import { GamePicker } from '@/features/profiles/components/GamePicker'
import { useI18n } from '@/i18n'
import { getGenerationMechanics, getProfileMechanics } from '@/lib/gameMechanics'
import { hasGameSpecies } from '@/lib/gameSpecies'
import { GENERATION_OPTIONS } from '@/lib/versionGroups'
import type { GameMechanics, TypeChartVersion } from '@/types/game'
import { getProfileGame, type CustomProfileConfig, type ProfileConfig } from '@/types/profile'

interface GameSettingsProps {
  config: ProfileConfig
  onChange: (config: ProfileConfig) => void
}

const TYPE_CHART_LABELS: Record<TypeChartVersion, string> = {
  gen1: 'profile.typeChartGen1',
  gen2: 'profile.typeChartGen2',
  gen6: 'profile.typeChartGen6',
}

function GenerationSelect({
  label,
  hint,
  value,
  onChange,
}: {
  label: string
  hint?: string
  value: number
  onChange: (generation: number) => void
}) {
  return (
    <label className="control-group">
      <span className="control-label">{label}</span>
      <select value={value} onChange={(event) => onChange(Number(event.target.value))}>
        {GENERATION_OPTIONS.map((generation) => (
          <option key={generation} value={generation}>
            Gen {generation}
          </option>
        ))}
      </select>
      {hint && <span className="control-label">{hint}</span>}
    </label>
  )
}

function CustomGameFields({
  config,
  onChange,
}: {
  config: CustomProfileConfig
  onChange: (config: ProfileConfig) => void
}) {
  const { t } = useI18n()
  const mechanics = getProfileMechanics(config)
  const override = (changes: Partial<GameMechanics>) =>
    onChange({ ...config, mechanics: { ...config.mechanics, ...changes } })

  return (
    <>
      <GenerationSelect
        label={t('profile.baseGen')}
        hint={t('profile.baseGenHint')}
        value={config.baseGeneration}
        onChange={(baseGeneration) =>
          onChange({ ...config, baseGeneration, mechanics: undefined })
        }
      />
      <GenerationSelect
        label={t('profile.monScope')}
        value={config.pokemonGenerationScope}
        onChange={(pokemonGenerationScope) => onChange({ ...config, pokemonGenerationScope })}
      />
      <label className="checkbox-row">
        <input
          type="checkbox"
          checked={mechanics.hasFairyType}
          onChange={(event) =>
            override({
              hasFairyType: event.target.checked,
              typeChart: event.target.checked
                ? 'gen6'
                : getGenerationMechanics(Math.min(config.baseGeneration, 5)).typeChart,
            })
          }
        />
        {t('profile.customFairy')}
      </label>
      <label className="checkbox-row">
        <input
          type="checkbox"
          checked={mechanics.hasPhysicalSpecialSplit}
          onChange={(event) => override({ hasPhysicalSpecialSplit: event.target.checked })}
        />
        {t('profile.customSplit')}
      </label>
    </>
  )
}

function MechanicsSummary({ mechanics }: { mechanics: GameMechanics }) {
  const { t } = useI18n()
  const facts = [
    t(TYPE_CHART_LABELS[mechanics.typeChart]),
    t(mechanics.hasFairyType ? 'profile.withFairy' : 'profile.withoutFairy'),
    t(mechanics.hasPhysicalSpecialSplit ? 'profile.withSplit' : 'profile.withoutSplit'),
    ...(mechanics.hasAbilities ? [] : [t('profile.withoutAbilities')]),
    ...(mechanics.hasHeldItems ? [] : [t('profile.withoutItems')]),
  ]
  return (
    <ul className="game-mechanics" aria-label={t('profile.mechanics')}>
      {facts.map((fact) => (
        <li key={fact}>{fact}</li>
      ))}
    </ul>
  )
}

export function GameSettings({ config, onChange }: GameSettingsProps) {
  const { t } = useI18n()
  const game = getProfileGame(config)
  const usesOfficialData = game && game.kind !== 'official' && !hasGameSpecies(game.id)
  return (
    <>
      <GamePicker config={config} onChange={onChange} />
      {config.kind === 'custom' ? (
        <CustomGameFields config={config} onChange={onChange} />
      ) : (
        <MechanicsSummary mechanics={getProfileMechanics(config)} />
      )}
      {usesOfficialData && <p className="muted game-note">{t('profile.officialDataNote')}</p>}
    </>
  )
}
