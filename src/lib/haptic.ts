/** The light tick newsac.mn gives on phones that can vibrate */
export const haptic = (ms = 10) => {
  // Browsers refuse, with a console error, before the first tap on a page
  if (!navigator.userActivation?.hasBeenActive) return
  try { navigator.vibrate?.(ms) } catch { /* not allowed here */ }
}
