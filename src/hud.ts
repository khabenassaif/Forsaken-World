/**
 * HUD bar feedback, kept free of the DOM so it can be tested.
 *
 * A trail is the pale "ghost" behind a bar: when the value drops it stays
 * where the bar was for a moment, showing the chunk just lost, then drains
 * down to meet it. Each new loss restarts the wait. A rise moves it at once.
 */
export type Trail = {
  /** Where the ghost stands, in the bar's own units. */
  at: number;
  /** The value last seen, to tell a new loss from an old one. */
  last: number;
  /** Seconds since the last loss. */
  held: number;
  /** 1 on a loss, fading to 0: the bar flashes. */
  flash: number;
};

export const trailDelay = 0.2,
  trailDrain = 0.4,
  flashTime = 0.12;

export function trail(value: number): Trail {
  return { at: value, last: value, held: trailDelay, flash: 0 };
}

export function follow(t: Trail, value: number, dt: number): Trail {
  let { at, held, flash } = t;
  if (value < t.last - 1e-6) {
    // A fresh loss: hold the ghost where the bar was, and flash.
    held = 0;
    flash = 1;
  } else held += dt;
  flash = Math.max(0, flash - dt / flashTime);
  if (value >= at) at = value;
  else if (held >= trailDelay) {
    // Drain quickly at first and ease in at the end, as a quadratic tween.
    const gap = at - value;
    at = Math.max(value, at - Math.max(gap * 3, 8) * (dt / trailDrain) * 1.1);
  }
  return { at, last: value, held, flash };
}

/** Low enough that the bar should warn without relying on colour alone. */
export const lowHp = 25;
