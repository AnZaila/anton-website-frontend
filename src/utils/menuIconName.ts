const legacyNames: Record<string, string> = {
  game: 'sports_esports',
  resume: 'description',
  manage: 'admin_panel_settings',
};

export function menuIconName(name: string) {
  return legacyNames[name] ?? name;
}
