# Design tokens and styling conventions

The shared theme is defined in [`src/index.css`](../src/index.css) using
Tailwind CSS 4's `@theme`. Prefer its generated utilities (for example,
`bg-paper`, `text-ink-muted`, and `font-sans`) over literal colors or
one-off font stacks. The dark theme overrides the same color properties
under `prefers-color-scheme: dark`.

## Color and font tokens

The light and dark columns show the values of each custom property in the
two color schemes. Use the role column to choose a token by meaning, not
just by appearance.

| Custom property | Light | Dark | Use |
| --- | --- | --- | --- |
| `--color-paper` | `#ffffff` | `#14161c` | Main card and control surface; pair with `ink` text. |
| `--color-paper-muted` | `#f7f8fa` | `#1b1e26` | Page background and subtle secondary surfaces. |
| `--color-ink` | `#14171f` | `#eef0f4` | Primary text on paper surfaces. |
| `--color-ink-muted` | `#5b6270` | `#9aa1b0` | Supporting text, captions, and secondary labels. |
| `--color-border` | `#e3e6ea` | `#2b2f3a` | Dividers, card borders, and control outlines. |
| `--color-accent` | `#3552d9` | `#7c92ff` | Interactive links, selected navigation, and keyboard focus. |
| `--color-accent-hover` | `#2c44b8` | `#97a8ff` | Hover state for accent links and buttons. |
| `--color-accent-soft` | `#ecefff` | `#232a4a` | Subtle interactive or informational backgrounds; use readable text such as `ink` or `accent` on top. |
| `--color-healthy` | `#187d51` | `#4fcf94` | Positive/approved status text and progress indicators. |
| `--color-healthy-soft` | `#e7f6ef` | `#103426` | Background for positive status; pair with `healthy` or `ink` text. |
| `--color-warning` | `#966208` | `#e8a83c` | Caution status text, borders, and progress indicators. |
| `--color-warning-soft` | `#fdf1de` | `#3a2c10` | Background for caution notices; pair with `warning` or `ink` text. |
| `--color-blocked` | `#c0293c` | `#f2707f` | Error, rejected, or blocked status text and indicators. |
| `--color-blocked-soft` | `#fbe9eb` | `#3a1620` | Background for errors or blocked notices; pair with `blocked` or `ink` text. |
| `--color-on-accent` | `#ffffff` | `#14161c` | Text on a filled accent background, such as a primary button. |
| `--color-on-healthy` | `#ffffff` | `#14161c` | Text on a filled healthy background. |
| `--color-on-warning` | `#ffffff` | `#14161c` | Text on a filled warning background. |
| `--color-on-blocked` | `#ffffff` | `#14161c` | Text on a filled blocked background. |
| `--font-sans` | `-apple-system, BlinkMacSystemFont, "Segoe UI", Inter, Roboto, Helvetica, Arial, sans-serif` | Same | Default application font; use the `font-sans` utility. |

Use the status colors only for their meaning: healthy, warning, or blocked.
They are not decorative alternatives. Soft tokens are for subtle surfaces;
the matching `on-*` token is for text on a *filled, stronger status or accent
color*. Avoid hardcoded `text-white`: white does not provide sufficient
contrast on the lighter dark-mode fills. Status must also be communicated
with text or another non-color cue, not color alone.

## Contrast

Text/background ratios below are calculated from the light and dark values
above. WCAG AA requires at least **4.5:1 for normal text** and **3:1 for
large text**. These representative pairs used by the app meet the normal
text threshold in both schemes:

| Foreground on background | Light | Dark |
| --- | ---: | ---: |
| `ink` on `paper` | 17.92:1 | 15.85:1 |
| `ink-muted` on `paper-muted` | 5.77:1 | 6.43:1 |
| `accent` on `accent-soft` | 5.46:1 | 4.94:1 |
| `healthy` on `healthy-soft` | 4.60:1 | 6.93:1 |
| `warning` on `warning-soft` | 4.65:1 | 6.52:1 |
| `blocked` on `blocked-soft` | 4.96:1 | 5.62:1 |
| `on-accent` on `accent` | 6.25:1 | 6.38:1 |
| `on-healthy` on `healthy` | 5.13:1 | 9.20:1 |
| `on-warning` on `warning` | 5.19:1 | 8.70:1 |
| `on-blocked` on `blocked` | 5.80:1 | 6.37:1 |

The axe checks in `e2e/demo-a11y.spec.ts` guard the rendered screens in both
color schemes. Keep the keyboard focus outline visible; `index.css` uses a
2px accent outline for `:focus-visible`.

## Tailwind 4 and spacing

`@theme` makes `--color-*` tokens available as color utilities and
`--font-sans` available as `font-sans`. Dark-mode values belong in the plain
`:root` override inside `prefers-color-scheme: dark`; do not add another
`@theme` block inside that media query. Tailwind 4 flattens `@theme` blocks,
which can cause the dark declaration to replace the light theme globally.

`index.css` defines no spacing custom properties. Use Tailwind's standard
spacing utilities consistently (for example, `gap-3`, `p-3`, and
`space-y-4`) rather than introducing arbitrary pixel values for routine
layout. There is no separate project-specific spacing scale to add to
`@theme`.
