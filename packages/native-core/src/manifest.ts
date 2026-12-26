export interface AppManifestOptions {
  name: string;
  shortName?: string;
  description?: string;
  /** One color for the splash screen and system bars, so that they match the app. */
  color: string;
  /** Square PNG paths. Maskable icons need their artwork inside the central 80%. */
  icons: { small: string; large: string; maskableSmall?: string; maskableLarge?: string };
  startUrl?: string;
  /** Long-press shortcuts on the app icon, where the system supports them. */
  shortcuts?: { name: string; url: string }[];
}

/** A standalone web app manifest with the fields an installed app needs. */
export const createAppManifest = ({ name, shortName, description, color, icons, startUrl = "/", shortcuts }: AppManifestOptions) => {
  const icon = (src: string, size: number, purpose: "any" | "maskable") => ({ src, sizes: `${size}x${size}`, type: "image/png", purpose });
  return {
    name,
    short_name: shortName ?? name,
    ...(description ? { description } : {}),
    id: startUrl,
    start_url: startUrl,
    scope: "/",
    display: "standalone" as const,
    background_color: color,
    theme_color: color,
    icons: [
      icon(icons.small, 192, "any"),
      icon(icons.large, 512, "any"),
      ...(icons.maskableSmall ? [icon(icons.maskableSmall, 192, "maskable")] : []),
      ...(icons.maskableLarge ? [icon(icons.maskableLarge, 512, "maskable")] : []),
    ],
    ...(shortcuts ? { shortcuts } : {}),
  };
};
