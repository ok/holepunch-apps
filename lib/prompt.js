// The prompt authors paste into their own coding agent. Served at /submit/prompt.txt and shown on /submit/.
import { SITE, CATEGORIES, PLATFORMS, LIMITS } from './config.js'

export const PROMPT = `Help me list this app on ${SITE.name} (${SITE.url}), a directory of apps built on Pear, Bare and the Hypercore stack.

Read this repository: package.json, the README, and any Pear or Bare configuration. Then reply with only this YAML, filled in:

name:        # the name people see
tagline:     # one plain sentence, 120 characters at most, on what the app does
description: # two to four plain sentences on what the app does and for whom, on one line in double quotes, 1200 characters at most, else empty
author:      # the person or organisation behind the app, as the README or package.json names them, without an email address, else empty
pear:        # the pear:// link if one is published, else empty
get:         # the best https link to download or install it
category:    # one of: ${Object.keys(CATEGORIES).join(', ')}
platforms:   # any of: ${Object.keys(PLATFORMS).join(', ')}
built_with:  # Pear, Bare and Hypercore-stack modules in the dependencies, comma separated
source:      # https link to the source code, if it is public
website:     # https link to the app's own website, if it has one, else empty
license:     # SPDX id from package.json or the LICENSE file, else empty
video:       # a YouTube link to a video of the app, if the README or website has one, else empty
icon:        # an https link straight to the app's icon: square PNG or WebP, 512 px, ${LIMITS.icon / 1024} KB at most, else empty

Rules:
- Use only what you find in the repository. Leave a field empty rather than guess.
- The tagline says what the app does for its user, not what it is built with.
- For an icon that is a file in a public GitHub repository, give its https://raw.githubusercontent.com/ address. Leave it empty if the repository is private.
- Include no secrets, keys, tokens or private addresses.

After the YAML, on separate lines, list the paths of up to ${LIMITS.screenshots} screenshots of the app that are already in this repository, if any, so I can attach them myself. Do not create or edit images.

The field rules are at ${SITE.url}/schema/app.json.
`
