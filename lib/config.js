// The few facts about this site that everything else reads.
export const SITE = {
  name: 'Holepunch Apps',
  url: 'https://hpa.zsapping.net',
  repo: 'ok/holepunch-apps',
  branch: 'main',
  report: 'https://hpr.zsapping.net'
}

export const CATEGORIES = {
  communication: 'Communication',
  ai: 'AI',
  games: 'Games',
  family: 'Family',
  media: 'Media',
  productivity: 'Productivity',
  'developer-tools': 'Developer tools',
  tools: 'Tools',
  other: 'Other'
}

export const PLATFORMS = { desktop: 'Desktop', ios: 'iOS', android: 'Android', terminal: 'Terminal', web: 'Web' }

// Sizes are in bytes. A screenshot may be a desktop (wide) or a phone (tall) capture:
// shotMin and shotMax bound its shorter and longer side in pixels, shotRatio how long and thin it may be.
export const LIMITS = { icon: 100 * 1024, screenshot: 500 * 1024, screenshots: 5, shotMin: 320, shotMax: 3840, shotRatio: 2.5 }
