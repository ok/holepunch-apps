# AGENTS.md

## What this repo is

**Holepunch Apps** ([hpa.zsapping.net](https://hpa.zsapping.net)): a community directory of apps built on Pear, Bare and the Hypercore stack. Authors list their own apps; a maintainer approves every listing. It is the sister site of Holepunch Report and shares its look. Not affiliated with Holepunch.

Static site: Eleventy 3, Nunjucks, plain CSS and a little browser JavaScript. One runtime dependency (`js-yaml`). Deployed to Netlify. Node 22.

There is no backend, no database and no accounts. Everything the site shows is a file in this repository, and GitHub (issues, pull requests, Actions) is the whole submission system.

Pages: `/` · `/apps/<slug>/` · `/submit/` · `/about/`. Data for tools: `/apps.json` · `/feed.xml` · `/schema/app.json` · `/submit/prompt.txt`.

```sh
npm ci
npm run validate   # check every listing in apps/
npm test           # unit tests for the checks and the issue parser
npm run build      # validate, then build into _site/ — must be clean
npm start          # local server with live reload
```

## Where things live

| Path | What it is |
| --- | --- |
| `apps/<slug>/app.yml` | One listing. Optional `icon.*`, `screenshot-1..5.*` and `video.*` (the video's thumbnail) beside it. |
| `lib/config.js` | Site name, URL, repository, categories, platforms, size limits. The one place these are defined. |
| `lib/validate.js` | The rules for a listing. The single source of truth. Also reads the id out of a listing's YouTube link. |
| `lib/apps.js` | Reads and checks `apps/`, shapes the data for the templates. |
| `lib/issue.js` | Turns a submission issue's body into a listing. |
| `lib/image.js` | Reads an image's kind and pixel size from its bytes; the rules for a screenshot. |
| `lib/download.js` | Fetches an icon or screenshot named in a submission: https only, named hosts only, size-limited. |
| `lib/video.js` | Fetches a video's thumbnail from YouTube, for the Submission workflow and `npm run video-picture`. |
| `lib/prompt.js` | The prompt authors give their own AI agent. |
| `scripts/` | `validate`, `issue-to-listing` (run by the Submission workflow), `owner-check` (run by the reviewer, by hand), `video-picture`, `sync-repos`. |
| `schema/app.schema.json` | The rules again, as JSON Schema, for other tools. |
| `site/` | Templates, browser scripts, icons. `site/_data/registry.js` also writes the data files. |
| `ui/` | The design system shared with Holepunch Report. |
| `.github/` | Issue form, workflows, `CODEOWNERS`, pull request template. |
| `data/holepunch-repos.json` | Names of repositories that have a page on Holepunch Report. |

## Obligatory reading

- **Before touching listings or the checks, read [`CONTRIBUTING.md`](CONTRIBUTING.md).** It is the contract with authors: what can be listed, the fields, the image limits, how to claim and remove.
- **Before changing visual design, read [`ui/README.md`](ui/README.md).** The tokens are in `ui/hp-ui.css`; the rules that govern them are only in the README.
- **Before changing the submission flow, read [`README.md`](README.md), "How it works" and "Setting up the repository and the host".**

## Things that must change together

These are not discoverable from any one file, and getting one without the others breaks submissions silently.

- **A listing field.** `lib/validate.js` (rule and the `KEYS` list) · `schema/app.schema.json` · `lib/issue.js` (`LABELS`, `toListing`) · `.github/ISSUE_TEMPLATE/submit-app.yml` · `site/submit.njk` and `site/js/submit.js` (form, preview, the query parameters, the paste parser) · `lib/prompt.js` · `CONTRIBUTING.md` · a test.
- **A category or platform.** `lib/config.js` · the `enum` in `schema/app.schema.json` · the descriptions in the issue form. The site form and the prompt read `lib/config.js` and follow by themselves.
- **The issue form's labels and ids.** `lib/issue.js` finds fields by their **label text**, and `site/js/submit.js` pre-fills them by their **id**. Rename either and submissions arrive empty with no error. Every field the site fills must be an `input` or a `textarea`: GitHub ignores the link's value for a dropdown.
- **Size limits and the number of screenshots.** `lib/config.js` holds the numbers. `site/submit.njk` and the prompt read them; the issue form, `CONTRIBUTING.md`, `README.md` and the file-name pattern in `eleventy.config.js` repeat them.
- **Site name, domain or repository.** `lib/config.js`, the site's share card (`scripts/site-card.html` and the picture made from it), plus the literal addresses in `README.md`, `CONTRIBUTING.md`, `schema/app.schema.json` (`$id`), `.github/ISSUE_TEMPLATE/config.yml` and `.github/CODEOWNERS`.

## Reviewing a submission

A pull request that adds or changes a listing is approved by a maintainer, by hand. Checks passing is not approval.

- **Check `built_with` against the app itself.** Open the app's `package.json` or equivalent and confirm at least one module from the stack is a real dependency. An app with none is not eligible, whatever its name says. (GGNORE Roller was proposed at launch and left out for exactly this reason.)
- **Never write a claim about an app that you have not found in its own source or its own pages.** Taglines and descriptions are the author's words, or a plain summary of them. Do not add capability, security or privacy claims.
- **Follow every link.** The checks look at the form of a link, not where it leads.
- **For a change to an existing listing, run `npm run owner-check -- <number>`** on a checkout of `main`. It says whether the pull request's author is named in the `maintainers` of every listing changed. It is a hint, not approval.
- **The submitter should be the author** or have their say-so. For a first submission, the GitHub account should have some visible tie to the app.
- A listing is not a safety audit, and nothing on the site may suggest it is.

## Listings the registry added itself

Listings with `claimed: false` were added from public information to seed the directory. Their pages say so. When an author takes one over, the pull request adds `maintainers`, removes the `claimed` line, and may correct anything. If an author asks for removal, remove the folder without argument.

Do not add new `claimed: false` listings unless the maintainer asks for it in the current turn.

## Routine maintenance

- **Holepunch Report links.** A "Built with" module links to the report only if its name is in `data/holepunch-repos.json`. The report gains pages over time, so refresh the list now and then: `npm run sync-repos -- /path/to/holepunch-report/data/repos.json`. The report lives at `/Users/oliver/Code/holepunch-report` on the maintainer's machine.
- **Dead listings.** Nothing checks that links still respond. When a link is reported dead, ask the listing's maintainers in an issue before removing anything.
- **Design system.** `ui/` is a superset of the report's `site/css/site.css` and keeps its class names, so the report can adopt it unchanged. Do not rename or remove a class the report uses. A change to the shared look belongs in `ui/`, never in a page-level style.
- **Link previews.** Every page names a picture for chat and social apps to show when it is shared. An app page uses the listing's first desktop screenshot, else its icon, else the site's own card (`lib/apps.js`, `social`). The picture's address, and the page address given beside it, use the address the build is deployed at (`deployedUrl` in `lib/config.js`, from the host's `CONTEXT`, `URL` and `DEPLOY_PRIME_URL`), so it can be fetched on a preview and before the domain is set up; every other published address stays on the site's own domain. The site's card is `site/icons/card.png`, made from `scripts/site-card.html`; remake it when the site's name, headline or domain changes. Nothing is drawn during the build, so there is no image library to keep.
- **Dependencies.** Keep them at two: `js-yaml` and Eleventy. Adding a third needs a reason stated in the pull request.
- **Action versions and Node.** `.github/workflows/` and `netlify.toml` pin Node 22; move them together.

## Guardrails

- **Never push to `main` directly.** Work on a branch and open a pull request. Netlify builds a preview for every pull request; that is where work is reviewed.
- **No commits or pushes unless asked in the current turn.**
- **Never merge a pull request, and never add anything that merges automatically.** Merging is the maintainer's alone, and it is the approval. Do not weaken `CODEOWNERS` or branch protection.
- **No `Co-Authored-By` trailer.** No statement that an AI wrote something, in content, commits or pull requests. (The site's feature that helps authors use their own AI agent is a product feature and is fine to describe.)
- **Everything from a submission is untrusted text**: issue bodies, `app.yml` values, images. It reaches scripts through environment variables, never through a shell command line or a workflow expression inside `run:`. Templates escape it; the only formatting allowed through is `code` spans, by the `inline` filter. Images are judged by their first bytes and SVG is never accepted from an issue. An icon may be a link to any https host; it is fetched once, by the Submission workflow through `lib/download.js`, and the site only ever shows the copy in `apps/`. Screenshots are taken from GitHub attachments only.
- **No `pull_request_target` workflows.** GitHub blocks that trigger on public repositories by default, and allowing it is a security setting only the maintainer changes. A workflow that needs to write to a pull request from a fork is not worth it here: do the check by hand instead, as `npm run owner-check` does.
- **Workflows start with `permissions: {}`** and each job asks for the least it needs.
- **No requests to other hosts from any page, with one exception.** No analytics, cookies, web fonts or third-party scripts. The exception is a listing's video: one frame from `www.youtube-nocookie.com`, created by `site/js/shots.js` only when a visitor presses play. Until then the page asks nothing of YouTube, and the picture behind the play button is our copy of the video's thumbnail in `apps/<slug>/`, never one loaded from YouTube. Do not put a screenshot there instead: it is not from the video. When a listing's video link changes, its `video.*` must be fetched again; no check notices an old one. The content security policy in `netlify.toml` allows that one frame host and nothing else; do not loosen it further, and do not add a second video host without the maintainer asking. No inline scripts or inline styles either, for the same reason.
- **Pages work without JavaScript.** Search, the filter and the form builder add to a page that is already usable; anything they reveal starts `hidden` and has a fallback.
- **Addresses are permanent.** `/apps/<slug>/`, `/apps.json`, `/feed.xml`, `/schema/app.json` and `/submit/prompt.txt` are linked from outside and read by other people's tools. Never rename a slug or move one of these. In `/apps.json`, add fields; do not rename or remove them.
- **Plain language.** Error messages, bot comments and page copy are read by app authors, not by us. Say what is wrong and what to do, with no internal terms.

## Known limits

- A pull request opened by the Submission workflow does not start the Validate workflow by itself (GitHub does not let one workflow's token trigger another). The Submission workflow starts it on the branch it pushes (`gh workflow run`, which is why that job has `actions: write`). `main` requires the `validate` check, so without that step a submitted listing could never be merged.
- `main` requires a pull request and the `validate` check, for administrators too, but no approving review: with one maintainer GitHub would block every pull request opened under the maintainer's own account. Merging is the approval.
- The Submission workflow has run on GitHub with a test issue filed from the command line: valid, then edited to be invalid. Two things have still never run: the site's link pre-filling the form in a browser, and the download of an attached icon or screenshot. Expect to fix small things on the first real submission with pictures, and remove this line once one has gone through.
- The authors of the seed listings have not yet confirmed them.
