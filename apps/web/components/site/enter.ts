/**
 * Entrance for the first screen of the public pages: the element rises and
 * fades in after `delay` seconds. Spread it onto the element, as in
 * `<p {...fadeUp(0.3)}>`. It runs in CSS (the [data-enter] rule in
 * globals.css), so the text shows as soon as the page paints instead of
 * waiting for the scripts to load.
 */
export function fadeUp(delay = 0) {
  return { "data-enter": "", style: { animationDelay: `${delay}s` } };
}
