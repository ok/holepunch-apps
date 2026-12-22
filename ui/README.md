# hp-ui

The shared look of [Holepunch Report](https://hpr.zsapping.net) and [Holepunch Apps](https://hpa.zsapping.net): one stylesheet and one small script.

- `hp-ui.css`: tokens, base styles, the page shell, components and form parts.
- `theme.js`: the light and dark switch. Load it in `<head>` without `defer`, so a saved choice applies before first paint.

It started as the report's `site/css/site.css` and is a superset of it: every class the report uses is still here under the same name, so the report can switch to this file without touching its templates.

## Principles

- System fonts. No web fonts, images or scripts from other hosts.
- Every colour is a token with a light and a dark value. Pages name the token, never the hex value.
- Quiet by default: white cards on a grey ground, hairline borders, radius 10. Colour is kept for chips, so the things that need a second look stand out when you skim.
- Works at phone width and without JavaScript. Scripts only add to a page that already works.
- Controls people click are at least 44 px tall.

## Tokens

| Token | Use |
| --- | --- |
| `--ink`, `--muted` | Text, and the filled button |
| `--bg`, `--surface`, `--hover` | Page ground, cards, hovered rows |
| `--line`, `--soft`, `--edge` | Card borders, row dividers, button and field borders |
| `--link`, `--link-hover`, `--nav` | Links, module names, navigation |
| `--code` | Ground of code and command blocks |
| `--accent`, `--on-accent` | The one warm colour, used on icon tiles |
| `--info-*`, `--neutral-*`, `--attention-*`, `--strong-*`, `--inverse-*` | Chip tones, each with `-bg` and `-fg` |

## Chips are named by tone

| Class | Report uses it for | Holepunch Apps uses it for |
| --- | --- | --- |
| `chip-info` (`c-feat`) | Feature | Category, a passed check |
| `chip-neutral` (`c-fix`) | Fix, internal | Platform |
| `chip-attention` (`c-behav`) | Behaviour change | License, something to look at |
| `chip-strong` (`c-break`) | Breaking | A failed check |
| `chip-inverse` (`c-sec`) | Security | "New" |

## Components

Page shell (`header.site`, `nav.main`, `.wrap`, `.split`, `footer.site`, `.theme-toggle`), `.eyebrow`, `.lbl`, `.btn`, `.card`, `.tiles`, `.grid`, `.stack`, `.cols`, `.meta`, `.chip`, `.rows` and `.row`, `.ver`, `.list`, `.tablebox`, `.prose`.

Added for Holepunch Apps:

- `.btn-primary`: one filled button per page, for the main action. `.btn[aria-pressed="true"]` looks the same, for filter buttons.
- `.tile` (`.sm`, `.lg`, `.tile-accent`, `.tile-info`): an app icon, or its first letter.
- `.field`, `.form`, `.pair`, `.checks`, `.hint`: form fields with a label above, a hint below and a status chip.
- `.cmd`, `pre.code`, `dl.facts`, `.shots`: a command line with a copy button, a code block, a facts list, a strip of screenshots that scrolls sideways, all of one height (`--shot-h`) and each as wide as its shape makes it (`a.shot-wide` for desktop pictures, `a.shot-tall` for phone ones).
- `.tile-img`: a `.tile` that holds an author's image instead of a letter. No ground, a hairline border.
- `.strip` around `.shots`, with `.strip-btn.strip-prev` and `.strip-btn.strip-next`: round arrow buttons over the ends of the strip. The one place an arrow stands without text, so each needs an `aria-label`.
- `a.shot-video` (with `.play` inside): a listing's video as the first piece of the `.shots` strip, a 16:9 panel with a play button over the video's thumbnail.
- `.ico`: an 18 px icon inside a `.btn`, or inside a `.withico` label. Always beside text, never alone.
- `dialog.viewer` and `.viewer-bar`: a screenshot shown over the page, with its previous, next and close buttons.
- `.cover`, inside a `.card`: the picture above a card's text. `.cover-wide` holds one desktop screenshot, `.cover-tall` up to three phone screenshots.

## Using it in another site

Copy this folder, or add this repository as a dependency, and pass it through at `/ui/`:

```js
eleventyConfig.addPassthroughCopy({ 'node_modules/holepunch-apps/ui': 'ui' })
```
