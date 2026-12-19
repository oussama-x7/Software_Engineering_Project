import { z } from 'zod'
import { normalizePhone } from '../utils/phone'

export const emailSchema = z.string().trim().toLowerCase().email().max(254)
export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128)
  .refine((v) => /[A-Za-z]/.test(v) && /\d/.test(v), 'Password must contain letters and digits')
export const nameSchema = z.string().trim().min(1).max(80)
export const langSchema = z.enum(['ar', 'fr', 'en'])

export const phoneSchema = z.string().trim().transform((v, ctx) => {
  const p = normalizePhone(v)
  if (!p) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Invalid phone number (use +213… or 05…)' })
    return z.NEVER
  }
  return p
})

export const httpUrl = z
  .string()
  .trim()
  .max(500)
  .url()
  .refine((v) => /^https?:\/\//i.test(v), 'Only http(s) URLs are allowed')

export const hexColor = z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Expected a #RRGGBB color')

/** Optional text that may be cleared (empty string -> null). */
export const nullableText = (max: number) =>
  z.string().trim().max(max).nullable().optional().transform((v) => (v === '' ? null : v))

export const positiveInt = z.number().int().positive()
export const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD')
