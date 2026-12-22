// The few facts about this site that everything else reads.
export const SITE = {
  name: 'Holepunch Apps',
  url: 'https://hpa.zsapping.net',
  repo: 'ok/holepunch-apps',
  branch: 'main',
  report: 'https://hpr.zsapping.net'
}

// Where this build is actually served, as the host says: the site's main address for a production build,
// a preview's own address otherwise. Away from the host it is SITE.url. Only the tags read when a link
// is shared use it (the page's address and its picture), so a preview and a site whose domain is not set up
// yet still show one. Everything that other people's tools keep (addresses in /apps.json, the feed) stays on SITE.url.
export function deployedUrl (env = process.env) {
  const given = env.CONTEXT === 'production' ? env.URL : env.DEPLOY_PRIME_URL
  try {
    const u = new URL(given)
    if (u.protocol === 'https:' && !u.username && !u.password) return u.origin
  } catch {}
  return SITE.url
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

// Sizes are in bytes. iconMin is the smallest side, in pixels, of an icon taken from a submission. A screenshot may be a desktop (wide) or a phone (tall) capture:
// shotMin and shotMax bound its shorter and longer side in pixels, shotRatio how long and thin it may be.
export const LIMITS = { icon: 100 * 1024, iconMin: 128, screenshot: 500 * 1024, screenshots: 5, shotMin: 320, shotMax: 3840, shotRatio: 2.5 }
