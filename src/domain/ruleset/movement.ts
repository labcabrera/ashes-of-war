/**
 * Movement in inches from historical speeds in km/h.
 */
import type { Ruleset } from '../schema/ruleset.ts';
import type { MovementProfile } from '../schema/unit.ts';

export function movementFromSpeed(speed: { road: number; offRoad: number }, ruleset: Ruleset): MovementProfile {
  const { paces, roughFactor } = ruleset.movement;
  const atPace = (inchesPerKmh: number) => ({
    road: Math.round(speed.road * inchesPerKmh),
    crossCountry: Math.round(speed.offRoad * inchesPerKmh),
    rough: Math.round(speed.offRoad * inchesPerKmh * roughFactor),
  });

  return { tactical: atPace(paces.tactical), cruise: atPace(paces.cruise), dash: atPace(paces.dash) };
}
