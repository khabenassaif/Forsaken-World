export type Preferences = { low: boolean; audio: boolean; noZoom: boolean };
const key = "forsaken-preferences";
export function readPreferences(
  storage: Pick<Storage, "getItem">,
  defaults: Preferences,
): Preferences {
  try {
    const data = JSON.parse(storage.getItem(key) || "null");
    return Object.fromEntries(
      Object.entries(defaults).map(([name, fallback]) => [
        name,
        typeof data?.[name] === "boolean" ? data[name] : fallback,
      ]),
    ) as Preferences;
  } catch {
    return { ...defaults };
  }
}
export function writePreferences(
  storage: Pick<Storage, "setItem">,
  data: Preferences,
) {
  try {
    storage.setItem(key, JSON.stringify(data));
  } catch {
    /* Settings still apply for this session. */
  }
}
