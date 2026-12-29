# DDT launcher verification

The launcher sits in the sticky site header on every route. At narrow widths, the wordmark, theme control and DDT share the first row and the navigation has the second row. The header retains its existing height at zero safe-area insets. The launcher keeps the existing image, ENGAGE DDT CTA and accessible name, with a 44 CSS pixel minimum touch target and a visible inset focus ring. Both the contextual companion and the static preview use the dock. Chat and contextual offers use their own viewport positioning.

The reserved header design reduces the avatar from 88 to 40 CSS pixels on desktop and from 66 to 34 CSS pixels on mobile. At widths of 800 CSS pixels or less, the launcher's top edge is flush with the viewport at zero top inset. Both details are for the owner's visual review in the combined preview.

The approved base was `5763707caae415b0d728080fda5d1a68cad2ffd9`. Develop advanced only through the non-overlapping [SEO PR #61](https://github.com/oracleot/doduronbi.com/pull/61) during preparation. The tests below compare the launcher patch with the new base `7874007d6d64069d73a6633f9a2792096d46db32`.

## Browser results

Chromium via Playwright checked six scroll stops each on the home page and the published article for both themes. The test measures CSS pixel bounding boxes for the launcher, site navigation, portrait controls, images, contact and footer links, article body and article controls. For the header dock, page content is measured within the reading viewport below the existing sticky header. Navigation and theme controls are measured directly inside the header. The launcher also passed a hit test and received a visible focus ring after keyboard Tab from the theme control at page end.

| Viewport | Base samples with an intersection | Fixed samples with an intersection | Fixed launcher size |
| --- | ---: | ---: | ---: |
| 320 × 640 | 17 / 24 | 0 / 24 | 106.8 × 44 |
| 390 × 844 | 18 / 24 | 0 / 24 | 106.8 × 44 |
| 768 × 1024 | 14 / 24 | 0 / 24 | 119.2 × 44 |
| 1280 × 800 | 16 / 24 | 0 / 24 | 119.2 × 44 |
| 1512 × 982 | 6 / 24 | 0 / 24 | 119.2 × 44 |
| 844 × 390 after rotation | — | 0 / 2 | 119.2 × 44 |

At 390 × 844 in light mode, the base launcher bounds were `[308.2,746,71.8,89]` at the top of Home. The Play control intersected by 2,617 square CSS pixels and the slider by 296. At Contact, the résumé link intersected by 2,604 square CSS pixels. On the article, the first TL;DR paragraph intersected by 5,546 square CSS pixels. The fixed bounds were `[263.7,0,106.8,44]` at every sampled scroll stop.

Desktop client logo boxes matched the base in both themes and with both rotating and reduced-motion logo layouts. The rotating logo boxes were 152 × 57.3 at 1280 and 152 × 61 at 1512. Chromium DevTools Protocol emulated rotation and injected 47px left and right, 24px top and 21px bottom safe-area insets. The launcher bounds were `[677.8,37.5,119.2,44]` in both themes. The site viewport omits `viewport-fit=cover`, so native browsers can handle safe areas themselves and expose zero CSS `env(safe-area-inset-*)` values.

## Interaction results

- Both chat modes preserved the article's reading position across three consecutive open/close cycles each at 1280 × 800 and 390 × 844. The test uses coordinate clicks at scrollY 1800 and Enter/Escape at scrollY 2400. It checks focus on Close when opening and focus on the launcher when closing.
- Desktop companion chat expanded to the viewport. Fullscreen made the page content, footer and other header controls inert and restored them on close. Both phone chat modes covered the viewport above the reading progress indicator and kept Tab and Shift+Tab inside the dialog.
- At 390 × 844 with a coarse pointer, the contextual offer stayed absent before the 45-second dwell and appeared after it. Scrolling to Practice with focus in the offer removed the offer, restored launcher focus and preserved the new scroll position. Decline set a five-minute snooze. Opt-out survived reload and manual chat remained available.
- An accepted offer used a local mock explanation and a follow-up exposed a Writing link. Clicking it navigated and closed chat. The legacy preview used static responses and its roaming avatar and tip remained available. Two chat POSTs went to the local mock route. The browser blocked non-local requests.
- axe-core found no landmark violations on Home or the published article in either mode. The dock retains its accessible group name in both modes. The article still has the four color-contrast findings recorded on the base.

The new assertions also reproduced the failures on the previously reviewed head `d38d7550202cd2d8b3ddd19a6891a041e2a85f2a`. Closing either chat moved the desktop article from scrollY 1800 to 1724. On the phone, focused offer retreat moved Home from scrollY 986 to 908. Axe reported one nested complementary landmark in each mode.

## Screenshots

- [Mobile and tablet in both themes](mobile.jpg)
- [390px portrait and article before and after](mobile-regression.jpg)
- [Desktop client logos before and after](desktop.jpg)
- [Landscape safe-area emulation](safe-area.jpg)

## Reproduce

Run `yarn install --frozen-lockfile` in the fixed and base checkouts. Start separate Next dev processes from the checked-out trees. The legacy process needs a separate checkout or copy of the fix so the dev processes have independent `.next` directories.

| Port | Checkout | Command |
| --- | --- | --- |
| 3417 | Fix | `DDT_COMPANION_PROTOTYPE=1 yarn dev --hostname 127.0.0.1 --port 3417` |
| 3418 | Base `7874007` | `DDT_COMPANION_PROTOTYPE=1 yarn dev --hostname 127.0.0.1 --port 3418` |
| 3419 | Fix, legacy static | `yarn dev --hostname 127.0.0.1 --port 3419` |

Use `WATCHPACK_POLLING=true` if the local environment restricts filesystem watchers. Install Playwright into a temporary directory and run from the fixed checkout.

```sh
pw_dir=$(mktemp -d)
npm install --prefix "$pw_dir" playwright@1.61.1 axe-core@4.14.1
"$pw_dir/node_modules/.bin/playwright" install chromium
NODE_PATH="$pw_dir/node_modules" node scripts/ddt/launcher-layout.cjs
NODE_PATH="$pw_dir/node_modules" node scripts/ddt/launcher-interactions.cjs
```

The scripts default to `/tmp/ddt-launcher-evidence` for screenshots and the full `bounds.json` measurements. Override the directory with `DDT_EVIDENCE`. `DDT_CHROMIUM` can point at an existing headless Chromium shell if required. The mock test uses the browser origin `localhost` for Next's local origin check.

`yarn test:writing` passed all 21 tests. `yarn test:ddt` passed 99 tests and skipped three opt-in integration cases. `yarn next typegen`, `yarn tsc --noEmit`, `yarn lint` and `yarn build` passed. Lint and build reported the existing hook dependency warning in `CustomImage.tsx`.

Phone and tablet checks used headless Chromium emulation. Physical mobile hardware, native Safari safe areas and screen readers remain unverified. The ordinary PR preview uses the legacy static entry point. Local mock mode provided the contextual offer and chat evidence.
