# Holepunch Apps

**[hpa.zsapping.net](https://hpa.zsapping.net)**

A community directory of apps built on Pear, Bare and the Hypercore stack, listed by the people who make them. It is the sister site of [Holepunch Report](https://hpr.zsapping.net) and shares its look.

This is a community project. It is not affiliated with Holepunch.

## List your app

Use the form at [hpa.zsapping.net/submit](https://hpa.zsapping.net/submit/), or see [CONTRIBUTING.md](CONTRIBUTING.md) to open a pull request yourself. Every listing is reviewed and merged by a maintainer; nothing is merged automatically.

## How it works

The site has no backend, no database and no accounts. Everything is files in this repository.

**Listings** (`apps/`). One folder per app: `app.yml`, plus an optional icon and up to five screenshots. The rules are in `lib/validate.js`, and published for other tools as `schema/app.schema.json`.

**Submission** (`.github/`). The form on the site sends nothing to the site. It opens a pre-filled GitHub issue (`ISSUE_TEMPLATE/submit-app.yml`). The `Submission` workflow reads the issue, checks it, copies in the icon, the screenshots and the video's thumbnail, and opens a pull request that adds the listing. If something is wrong it says so in a comment on the issue, and runs again when the issue is edited.

**Checks** (`npm run validate`, `npm test`). Required fields, link forms, image sizes, unknown files and duplicates. They run on every pull request and again in the Netlify build, so a listing that is not valid cannot be deployed.

**Review.** `CODEOWNERS` asks a maintainer to approve every change. Netlify adds a preview of the site to each pull request. To see whether a pull request comes from someone named in the `maintainers` of every listing it changes, run `npm run owner-check -- <number>` on a checkout of `main`. The answer is a hint for the reviewer and approves nothing.

**Site** (`site/`, `lib/`, `npm run build`). Static HTML built with [Eleventy](https://www.11ty.dev/), with the same Netlify set-up as the report. Search, the category filter and the submission form run in the browser and add to pages that work without JavaScript. The site makes no requests to other hosts, with one exception: a listing's video, which loads a player from `youtube-nocookie.com` only when a visitor presses play.

**Design system** (`ui/`). One stylesheet and one script, lifted from the report so both sites can share them. See [ui/README.md](ui/README.md).

```sh
npm ci
npm run validate   # check every listing
npm test           # unit tests for the checks and the issue parser
npm run build      # validate, then build the site into _site/
npm start          # serve it locally with live reload
```

## For tools and agents

| Address | What it is |
| --- | --- |
| [`/apps.json`](https://hpa.zsapping.net/apps.json) | Every listing, as data |
| [`/feed.xml`](https://hpa.zsapping.net/feed.xml) | New listings, as an Atom feed |
| [`/schema/app.json`](https://hpa.zsapping.net/schema/app.json) | The rules for a listing, as JSON Schema |
| [`/submit/prompt.txt`](https://hpa.zsapping.net/submit/prompt.txt) | A prompt that asks a coding agent to collect a listing's details from a repository |

## Setting up the repository and the host

These are one-time steps for whoever runs the registry.

1. **GitHub.** In the repository settings, protect `main`: require a pull request and the `validate` check, for administrators too, and forbid force pushes and deletion. Do not require an approving review while there is one maintainer: GitHub does not let anyone approve their own pull request, so the maintainer's own changes could never be merged. Merging is the approval. Under Actions, allow workflows to create pull requests. Create the label `submission`: the issue form adds it, and GitHub silently skips a label that does not exist.
2. **Netlify.** Connect the repository. `netlify.toml` holds the build command and headers. Turn on deploy previews for pull requests, and set the domain to `hpa.zsapping.net`.
3. **Holepunch repository names.** `data/holepunch-repos.json` decides which "Built with" modules link to Holepunch Report. Refresh it now and then with `npm run sync-repos -- /path/to/holepunch-report/data/repos.json`.

One thing to know: a pull request opened by the `Submission` workflow does not start the `Validate` workflow by itself, because GitHub does not let one workflow's token trigger another. The submission workflow therefore starts `Validate` on the branch it pushes, which gives the pull request the `validate` check that `main` requires.
