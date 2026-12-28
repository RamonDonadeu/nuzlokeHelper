import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { useI18n } from '@/i18n'
import { getGameLabel, searchGames } from '@/lib/gameCatalog'
import { useSuggestionKeyboard } from '@/shared/hooks/useSuggestionKeyboard'
import type { CatalogGame, GameKind } from '@/types/game'
import {
  DEFAULT_CUSTOM_CONFIG,
  getProfileGame,
  getProfileGeneration,
  type ProfileConfig,
} from '@/types/profile'

interface GamePickerProps {
  config: ProfileConfig
  onChange: (config: ProfileConfig) => void
}

type PickerOption = CatalogGame | 'custom'

const GROUP_LABELS: Record<GameKind, string> = {
  official: 'profile.gameKindOfficial',
  hackrom: 'profile.gameKindHackrom',
  fangame: 'profile.gameKindFangame',
}

function kindOf(option: PickerOption | undefined): GameKind | null {
  return option && option !== 'custom' ? option.kind : null
}

function toCustomConfig(config: ProfileConfig): ProfileConfig {
  const game = getProfileGame(config)
  if (!game) return config.kind === 'custom' ? config : DEFAULT_CUSTOM_CONFIG
  return {
    kind: 'custom',
    baseGeneration: game.generation,
    pokemonGenerationScope: game.pokemonGenerationScope,
    ...(game.mechanics ? { mechanics: game.mechanics } : {}),
  }
}

function toConfig(option: PickerOption, current: ProfileConfig): ProfileConfig {
  return option === 'custom' ? toCustomConfig(current) : { kind: 'game', gameId: option.id }
}

export function GamePicker({ config, onChange }: GamePickerProps) {
  const { t, locale } = useI18n()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const labelId = useId()
  const triggerId = useId()
  const triggerRef = useRef<HTMLButtonElement>(null)
  const popupRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const options = useMemo<PickerOption[]>(() => [...searchGames(query), 'custom'], [query])
  const currentGame = getProfileGame(config)
  const unlistedLabel = config.kind === 'game' ? config.gameId : t('profile.customGame')
  const currentLabel = currentGame ? getGameLabel(currentGame, locale) : unlistedLabel
  const currentKey = config.kind === 'game' ? config.gameId : 'custom'

  useEffect(() => {
    if (!open) return
    inputRef.current?.focus()
    popupRef.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: 'center' })
    popupRef.current?.scrollIntoView({ block: 'nearest' })
  }, [open])

  const close = () => {
    setOpen(false)
    setQuery('')
    triggerRef.current?.focus()
  }

  const select = (option: PickerOption) => {
    onChange(toConfig(option, config))
    close()
  }

  const { highlightedIndex, listRef, handleKeyDown } = useSuggestionKeyboard({
    enabled: open,
    results: options,
    resetKey: query,
    onSelect: select,
  })

  const hasMatches = options.length > 1
  const canSelectWithEnter = highlightedIndex >= 0 || (hasMatches && query.trim() !== '')

  return (
    <div
      className="control-group game-picker"
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !open) return
        event.stopPropagation()
        close()
      }}
    >
      <span className="control-label" id={labelId}>
        {t('profile.game')}
      </span>
      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        className="game-picker-trigger"
        aria-expanded={open}
        aria-labelledby={`${labelId} ${triggerId}`}
        onClick={() => (open ? close() : setOpen(true))}
      >
        <span className="game-picker-name">{currentLabel}</span>
        <span className="muted">
          {t('profile.gameGeneration', { generation: getProfileGeneration(config) })}
        </span>
        <span aria-hidden="true">▾</span>
      </button>

      {open && (
        <div ref={popupRef} className="game-picker-popup">
          <input
            ref={inputRef}
            type="text"
            value={query}
            placeholder={t('profile.gameSearch')}
            aria-label={t('profile.gameSearch')}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !canSelectWithEnter) event.preventDefault()
              else handleKeyDown(event)
            }}
          />
          {!hasMatches && <p className="muted">{t('profile.gameNoMatches')}</p>}
          <ul ref={listRef} className="game-picker-list">
            {options.map((option, index) => {
              const kind = kindOf(option)
              const startsGroup = kind !== null && kind !== kindOf(options[index - 1])
              const key = option === 'custom' ? 'custom' : option.id
              return (
                <li key={key}>
                  {startsGroup && (
                    <span className="game-picker-group">{t(GROUP_LABELS[kind])}</span>
                  )}
                  <button
                    type="button"
                    className={`game-picker-option${index === highlightedIndex ? ' is-highlighted' : ''}`}
                    aria-current={key === currentKey ? 'true' : undefined}
                    onClick={() => select(option)}
                  >
                    <span className="game-picker-name">
                      {option === 'custom' ? t('profile.customGame') : getGameLabel(option, locale)}
                    </span>
                    <span className="muted">
                      {option === 'custom'
                        ? t('profile.customGameHint')
                        : t('profile.gameGeneration', { generation: option.generation })}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </div>
  )
}
