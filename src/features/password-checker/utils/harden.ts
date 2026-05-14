import { analyzeLocal } from '../services/checkPassword'
import type { HardenedAlternative, HardenedAlternatives } from '../types'
import { detectWeaknesses, buildReason } from './weaknesses'
import { minimalFix, enhanced, reimagined } from './transforms'

export function generateHardenedAlternatives(
  password: string
): HardenedAlternatives {
  const originalScore  = analyzeLocal(password).score
  const weaknesses     = detectWeaknesses(password)

  const minimalResult  = minimalFix(password, weaknesses)
  const enhancedResult = enhanced(password, weaknesses)
  const reimaginedPwd  = reimagined()

  function makeAlternative(
    pwd: string,
    why: string
  ): HardenedAlternative {
    const score = analyzeLocal(pwd).score
    return {
      password: pwd,
      score,
      boost: Math.max(0, score - originalScore),
      why,
    }
  }

  return {
    minimal: makeAlternative(
      minimalResult.password,
      buildReason(minimalResult.logs, 'minimal')
    ),
    enhanced: makeAlternative(
      enhancedResult.password,
      buildReason(enhancedResult.logs, 'enhanced')
    ),
    reimagined: makeAlternative(
      reimaginedPwd,
      buildReason([], 'reimagined')
    ),
  }
}
