import { describe, expect, it } from 'vitest'
import { normalizePhone } from '../src/common/utils/phone'
import { companySlugBase, jobSlug, slugify, SLUG_RE, isReservedSlug } from '../src/common/utils/slug'
import { contrastRatio } from '../src/common/utils/contrast'
import { sniffMime, MIME } from '../src/common/utils/filesniff'
import { sanitizeSearch, terms } from '../src/common/utils/search'

describe('phone', () => {
  it('normalizes Algerian numbers to E.164', () => {
    expect(normalizePhone('0550 12 34 56')).toBe('+213550123456')
    expect(normalizePhone('+213 550 12 34 56')).toBe('+213550123456')
    expect(normalizePhone('00213550123456')).toBe('+213550123456')
    expect(normalizePhone('021 23 45 67')).toBe('+21321234567')
  })
  it('rejects garbage', () => {
    expect(normalizePhone('abc')).toBeNull()
    expect(normalizePhone('123')).toBeNull()
  })
})

describe('slugs', () => {
  it('slugifies accents and symbols', () => {
    expect(slugify('Société Générale d’Alger !')).toBe('societe-generale-d-alger')
  })
  it('always produces slugs accepted by the DB constraint', () => {
    for (const name of ['Atlas Tech Alger', 'شركة الأطلس', 'AB', 'Admin', 'A very long company name that keeps going and going forever']) {
      const s = companySlugBase(name)
      expect(SLUG_RE.test(s), `${name} -> ${s}`).toBe(true)
      expect(isReservedSlug(s)).toBe(false)
    }
  })
  it('job slugs are unique-ish and lowercase', () => {
    const a = jobSlug('Développeur Full-Stack'), b = jobSlug('Développeur Full-Stack')
    expect(a).toMatch(/^developpeur-full-stack-[a-z0-9]{6}$/)
    expect(a).not.toBe(b)
  })
})

describe('contrast', () => {
  it('computes WCAG ratios', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 0)
    expect(contrastRatio('#FFFFFF', '#FFFFFF')).toBeCloseTo(1, 5)
    expect(contrastRatio('#751e30', '#FFFFFF')).toBeGreaterThan(7)
    expect(contrastRatio('#FFE066', '#FFFFFF')).toBeLessThan(3) // too light for white text
  })
})

describe('file sniffing', () => {
  const pad = (b: number[]) => Buffer.from([...b, ...new Array(16).fill(0)])
  it('detects real types from magic bytes', () => {
    expect(sniffMime(pad([0x25, 0x50, 0x44, 0x46, 0x2d]))).toBe(MIME.pdf)
    expect(sniffMime(pad([0x89, 0x50, 0x4e, 0x47]))).toBe(MIME.png)
    expect(sniffMime(pad([0xff, 0xd8, 0xff, 0xe0]))).toBe(MIME.jpeg)
    expect(sniffMime(pad([0x50, 0x4b, 0x03, 0x04]))).toBe('application/zip')
  })
  it('rejects scripts disguised as documents', () => {
    expect(sniffMime(Buffer.from('<script>alert(1)</script>'))).toBeNull()
    expect(sniffMime(Buffer.from('MZ\x90\x00 executable payload....'))).toBeNull()
  })
})

describe('search sanitising', () => {
  it('strips PostgREST filter metacharacters', () => {
    expect(sanitizeSearch('a,b)or(id.eq.1')).not.toMatch(/[,()]/)
    expect(terms('  Nadia   Benali  ')).toEqual(['Nadia', 'Benali'])
  })
})
