export function normalizeGamerId(value: string) { return value.trim().toUpperCase(); }
export function validGamerId(value: string) {
  return /^(?:[A-Z]{1,4}-[A-Z]{2,3}-[0-9]{4}|[A-F0-9]{12})$/.test(value);
}
export function gamerIdPrefix(name: string, denomination: string) {
  const letters = (value: string) => value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[^A-Z]/g, "");
  const player = letters(name).slice(0, 3) || "PLY";
  const church = (letters(denomination).slice(0, 2) || "CH").padEnd(2, "X");
  return `${player}-${church}`;
}
