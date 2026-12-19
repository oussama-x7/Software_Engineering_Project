import type { ChangeEvent } from 'react'

interface Props {
  label: string
  placeholder: string
  type?: string
  value?: string
  onChange?: (e: ChangeEvent<HTMLInputElement>) => void
  name?: string
  autoComplete?: string
  required?: boolean
}

/** Works controlled (pass value + onChange) or uncontrolled, like the original prototype field. */
export function AuthField({ label, placeholder, type = 'text', value, onChange, name, autoComplete, required }: Props) {
  return (
    <label className="auth-field">
      {label}
      <input type={type} placeholder={placeholder} value={value} onChange={onChange} name={name} autoComplete={autoComplete} required={required} />
    </label>
  )
}
