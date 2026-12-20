export const NIGERIAN_STATES = [
  "Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue", "Borno",
  "Cross River", "Delta", "Ebonyi", "Edo", "Ekiti", "Enugu", "FCT (Abuja)", "Gombe",
  "Imo", "Jigawa", "Kaduna", "Kano", "Katsina", "Kebbi", "Kogi", "Kwara", "Lagos",
  "Nasarawa", "Niger", "Ogun", "Ondo", "Osun", "Oyo", "Plateau", "Rivers", "Sokoto",
  "Taraba", "Yobe", "Zamfara",
];

/** Nigeria first, then countries with large Nigerian/Christian communities, then others. */
export const COUNTRIES = [
  "Nigeria", "Ghana", "Kenya", "South Africa", "Cameroon", "Benin", "Togo", "Uganda",
  "United Kingdom", "United States", "Canada", "Ireland", "Germany", "Netherlands",
  "Italy", "Spain", "France", "United Arab Emirates", "Australia", "Brazil", "India",
  "Philippines", "South Korea", "Other",
];

export function formatLocation(country: string, region: string) {
  return region ? `${region}, ${country}` : country;
}
