/** Resolve the device's current position in the browser. Coordinates are never stored by the app. */
export async function detectCountry(): Promise<string> {
  if (!window.isSecureContext || !navigator.geolocation) {
    throw new Error("Location requires a supported browser on HTTPS or localhost.");
  }
  const position = await new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, (error) => {
      reject(new Error(error.code === 1
        ? "Location permission was denied. Enable it in your browser settings and try again."
        : "Your location could not be found. Please try again."));
    }, { enableHighAccuracy: false, timeout: 15_000, maximumAge: 0 });
  });
  const params = new URLSearchParams({
    latitude: String(position.coords.latitude),
    longitude: String(position.coords.longitude),
    localityLanguage: "en",
  });
  let response: Response;
  try {
    response = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?${params}`, {
      signal: AbortSignal.timeout(15_000),
      referrerPolicy: "no-referrer",
    });
  } catch {
    throw new Error("Country lookup failed. Check your connection and try again.");
  }
  if (!response.ok) throw new Error("Country lookup is unavailable. Please try again.");
  const data = await response.json() as { countryCode?: string };
  if (!data.countryCode || !/^[A-Z]{2}$/.test(data.countryCode)) {
    throw new Error("Your country could not be determined. Please try again.");
  }
  return new Intl.DisplayNames(["en"], { type: "region" }).of(data.countryCode) ?? data.countryCode;
}
