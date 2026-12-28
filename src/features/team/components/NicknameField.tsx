import { useState } from 'react'
import { useI18n } from '@/i18n'

const MAX_NICKNAME_LENGTH = 20

interface NicknameFieldProps {
  value: string | undefined
  onChange: (nickname: string | undefined) => void
}

export function NicknameField({ value, onChange }: NicknameFieldProps) {
  const { t } = useI18n()
  // The draft keeps the spaces being typed; only the trimmed name is saved.
  const [draft, setDraft] = useState(value ?? '')
  return (
    <label className="control-group">
      <span className="control-label">{t('editor.nickname')}</span>
      <input
        type="text"
        value={draft}
        maxLength={MAX_NICKNAME_LENGTH}
        placeholder={t('editor.nicknamePlaceholder')}
        autoComplete="off"
        onChange={(event) => {
          setDraft(event.target.value)
          onChange(event.target.value.trim() || undefined)
        }}
      />
    </label>
  )
}
