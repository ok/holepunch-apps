# Adding or changing a listing

The easy way is the form at [hpa.zsapping.net/submit](https://hpa.zsapping.net/submit/). This page is for people, and agents, who would rather open a pull request.

## What can be listed

Any app, tool or service a person can get and run that uses at least one module from the Pear, Bare or Hypercore stack. It does not have to ship as a `pear://` link, and it does not have to be open source. Libraries are not apps.

You should be the author, or have the author's say-so.

## Add a listing

1. Create a folder `apps/<slug>/`. The slug is lower-case letters, digits and hyphens, 40 characters at most.
2. Add `app.yml`:

```yaml
name: "Orchard Notes"
tagline: "Shared notebooks that sync between your devices without a server."
description: |
  Optional. Plain paragraphs, 1,200 characters at most.
  `code` spans are the only formatting.
author: "Orchard Labs"          # optional, the person or organisation shown; else the first maintainer
category: productivity          # communication, ai, games, family, media, productivity, developer-tools, tools, other
platforms: [desktop, ios]       # desktop, ios, android, terminal, web
pear: pear://your-app-link      # give `pear`, `get`, or both
get:
  - label: "App Store"
    url: https://apps.apple.com/app/your-app
source: https://github.com/you/orchard-notes   # optional
video: https://www.youtube.com/watch?v=XXXXXXXXXXX   # optional, one YouTube link
website: https://example.com                   # optional
license: Apache-2.0                            # optional, SPDX id
built_with: [hyperswarm, autobase, corestore]  # modules from the stack, as named on npm
maintainers: [your-github-name]                # who looks after this listing
added: "2026-12-21"                            # today's date, quoted
```

3. Optionally add images to the same folder:
   - `icon.png` (or `.webp`, `.svg`): square, 512 px, 100 KB at most. The form takes a link to a PNG or WebP instead and copies the picture here; in a pull request, add the file itself.
   - `screenshot-1.png` to `screenshot-5.png` (or `.jpg`, `.webp`): 500 KB each at most. Desktop or phone screenshots, or a mix; the shorter side at least 320 px. They appear in number order, and the first one is shown on the home page.
   - `video.webp` (or `.jpg`, `.png`): the picture behind the video's play button, 500 KB at most. `npm run video-picture -- <slug>` fetches the video's own thumbnail; run it again if you change the link. The form does this for you.
4. Run `npm ci && npm run validate`.
5. Open a pull request. You get a preview link of your page, and a maintainer reviews and merges it.

The exact rules are in [`schema/app.schema.json`](schema/app.schema.json).

## Change or remove a listing

Edit or delete the files in your folder and open a pull request. A maintainer of the registry reviews it, and checks that you are named in the listing's `maintainers`.

## Claim a listing the registry added

Some listings carry `claimed: false`: the registry added them from public information. If one is yours, open a pull request that adds `maintainers`, corrects anything that is wrong, and removes the `claimed` line. If you would rather not be listed, open an issue and it will be removed.

## What the review looks for

- The app really uses the stack, as `built_with` says.
- The tagline says plainly what the app does.
- The links lead to the app.
- The submitter is the author, or has their say-so.

The review does not audit an app's code.
