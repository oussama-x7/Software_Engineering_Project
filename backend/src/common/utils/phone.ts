/** Normalizes Algerian/international phone numbers to E.164 (matches the DB CHECK on profiles.phone). */
export function normalizePhone(input: string): string | null {
  let s = input.replace(/[\s().-]/g, '')
  if (s.startsWith('00')) s = '+' + s.slice(2)
  else if (/^0[5-7]\d{8}$/.test(s)) s = '+213' + s.slice(1) // mobiles 05/06/07 XX XX XX XX
  else if (/^0\d{8}$/.test(s)) s = '+213' + s.slice(1) // landlines 0XX XX XX XX
  else if (/^213\d{8,9}$/.test(s)) s = '+' + s
  return /^\+[1-9][0-9]{7,14}$/.test(s) ? s : null
}
