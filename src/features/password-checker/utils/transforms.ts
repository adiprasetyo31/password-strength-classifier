import { LEET_MAP, WORD_BANK, randomFrom, randomInt, randomSymbol } from './wordbank'
import type { PasswordWeaknesses, TransformLog } from './weaknesses'

export function minimalFix(
  password: string,
  weaknesses: PasswordWeaknesses
): { password: string; logs: TransformLog[] } {
  const logs: TransformLog[] = []
  let result = password

  if (weaknesses.isCommon || weaknesses.lowEntropy || weaknesses.noUppercase
      || weaknesses.isAllDigits || weaknesses.isAllLetters
      || weaknesses.isWordPlusDigit || weaknesses.hasShortRepeat
      || weaknesses.isNamePlusYear) {
    let leet = ''
    for (const char of password) {
      const lower = char.toLowerCase()
      if (LEET_MAP[lower] && Math.random() > 0.5) {
        leet += LEET_MAP[lower]
      } else {
        leet += char
      }
    }
    if (leet !== result) {
      result = leet
      logs.push('applied_leet')
    }
  }

  if (weaknesses.hasYear) {
    result = result.replace(/19\d{2}|20[0-2]\d/, String(randomInt(10, 99)))
    logs.push('removed_year')
  }

  if (weaknesses.hasRepeated || weaknesses.hasShortRepeat) {
    result = result.replace(/(.)\1{2,}/g, '$1$1')
    logs.push('removed_repeat')
  }

  if (weaknesses.noUppercase && !/[A-Z]/.test(result)) {
    result = result.charAt(0).toUpperCase() + result.slice(1)
    logs.push('added_uppercase')
  }

  if (!/[^a-zA-Z0-9]/.test(result)) {
    result = result + randomSymbol()
    logs.push('added_symbol')
  }

  if (weaknesses.noDigit && !/[0-9]/.test(result)) {
    result = result + randomInt(10, 99)
    logs.push('added_digit')
  }

  if (weaknesses.tooShort || result.length < 8) {
    result = result + randomSymbol() + randomInt(10, 99)
    logs.push('extended_length')
  }

  return { password: result, logs }
}

export function enhanced(
  password: string,
  weaknesses: PasswordWeaknesses
): { password: string; logs: TransformLog[] } {
  const logs: TransformLog[] = []
  let base = password

  if (weaknesses.hasKeyboardWalk) {
    let replaced = ''
    for (const char of password) {
      const lower = char.toLowerCase()
      replaced += LEET_MAP[lower] ?? char
    }
    base = replaced
    logs.push('removed_keyboard')
  }

  if (weaknesses.hasRepeated || weaknesses.hasShortRepeat) {
    base = base.replace(/(.)\1{2,}/g, '$1$1')
    logs.push('removed_repeat')
  }

  if (weaknesses.hasYear) {
    base = base.replace(/19\d{2}|20[0-2]\d/, '')
    logs.push('removed_year')
  }

  if (
    weaknesses.isAllDigits ||
    weaknesses.isCommon ||
    (weaknesses.hasKeyboardWalk && base.length < 6)
  ) {
    const inject = randomFrom(WORD_BANK)
    const digits = base.match(/\d+/)?.[0] ?? ''
    base = inject + digits
    logs.push('replaced_weak_base')
  }

  base = base.replace(/^[^a-zA-Z0-9]+/, '')
  base = base.replace(/[^a-zA-Z0-9]+$/, '')

  if (base.length === 0) base = randomFrom(WORD_BANK)

  base = base.charAt(0).toUpperCase() + base.slice(1).toLowerCase()
  logs.push('capitalized')

  const prefix = randomSymbol()
  const suffix = `${randomSymbol()}${randomInt(10, 99)}`
  logs.push('added_prefix_suffix')

  return { password: `${prefix}${base}${suffix}`, logs }
}

export function reimagined(): string {
  const shortWords = WORD_BANK.filter(w => w.length <= 5)
  const word1 = randomFrom(shortWords)
  const word2 = randomFrom(shortWords)
  const num   = randomInt(10, 99)

  const sep1 = randomSymbol()
  let sep2 = randomSymbol()
  while (sep2 === sep1) {
    sep2 = randomSymbol()
  }

  return `${word1}-${word2}${sep2}${num}`
}
