export function normalizeGamerId(value: string) { return value.trim().toUpperCase(); }
export function simpleGamerId(value: string) { return /^[A-Z]{3,5}-[A-Z]{3,5}-[0-9]{3}$/.test(value); }
export function validGamerId(value: string) {
  return simpleGamerId(value) || /^(?:[A-Z]{1,4}-[A-Z]{2,3}-[0-9]{4}|[A-F0-9]{12})$/.test(value);
}
export const ID_FIRST_WORDS = ["AMBER", "BLUE", "CORAL", "GOLD", "GREEN", "IVORY", "JADE", "LILAC", "MINT", "PEARL", "PINK", "PLUM", "RED", "ROSE", "RUBY", "SAGE", "TEAL", "WHITE", "BRAVE", "CALM", "CLEAR", "DEAR", "FAIR", "GENTLE", "GLAD", "HAPPY", "KIND", "LIGHT", "NOBLE", "QUIET", "SOFT", "WARM"] as const;
export const ID_WORDS = ["BEE", "BIRD", "BROOK", "CLOUD", "DOVE", "FERN", "FIELD", "FINCH", "FLAME", "GROVE", "HILL", "LAKE", "LARK", "LEAF", "LIGHT", "LILY", "MOON", "OLIVE", "OWL", "PALM", "PEAK", "RAIN", "RIVER", "ROBIN", "SKY", "STAR", "SUN", "TREE", "WAVE", "WIND", "WREN", "BLOOM", "BERRY", "COVE", "DAWN", "DEER", "DELTA", "DUSK", "EAGLE", "EARTH", "ELM", "FAITH", "FALL", "FIRE", "FOX", "FROST", "GLEN", "GRAIN", "HARBOR", "HAWK", "HOPE", "IRIS", "IVY", "JOY", "LEMON", "LOTUS", "MAPLE", "MIST", "NEST", "PINE", "PLUM", "SHELL", "SHORE", "SNOW", "WHEAT"] as const;
