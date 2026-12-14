import { getCurrentPassageId } from '@/store/postes.js'

export function passagePush(router, to) {
  return router.push({
    ...to,
    params: { passageId: getCurrentPassageId(), ...to.params },
  });
}
