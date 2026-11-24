# Gachify React migration

Theme-owned React components implement the Gachify header/footer, home, category introduction, package cards, quick top-up, account verification, saved game accounts, search and wish history. Salla still owns authentication, cart, product options, pricing and checkout.

The wish parser, merge rules, import paging and guarantee calculations come from the original deployed Gachify script. They are isolated in `app/lib/gachifyPity.js`; the original imperative UI is not executed. The existing wish backup format and local storage key are preserved.

## Preview

Run the official `salla theme dev --store <demo-store-id>` or `salla theme preview --store <demo-store-id>`. Local category mappings belong in ignored `twilight.preview.json`; production defaults in `twilight.json` retain the existing Gachify category IDs.

The Vite development server forwards only three named Gachify API paths. It sends no browser credentials and no fabricated store origin. Production bundles call `https://api.gachify.sa` directly. Saved customer accounts continue to use the original origin-restricted service directly; guest accounts can be tested locally without changing the service's customer-data access rules.

## Review before activation

Verified on the demo store: both merchant-supplied European accounts returned matching UID/game/server from the existing validation service; Genshin validation also passed in the React UI. Both the product form and quick top-up added the selected demo package with its UID/server intact. The demo cart showed two test lines totaling SAR 6; no order or payment was submitted. Repeat-last-package, guest account save/refill and removing that test shortcut passed in the browser. A synthetic wish file imported successfully, manual pity 43 produced 47 remaining pulls / 7,520 currency, and the synthetic account was removed afterwards. Merchant account identifiers are not stored in this repository.

- Compare every game/category and product page against the existing store on desktop and mobile, including login-based packages and installment categories.
- Verify saved accounts while signed into a customer account on the real store domain. Demo/local origins are not enabled for that service.
- Verify the recent-order banner with actual pending and completed orders; it does not infer payment from missing totals.
- Verify full wish-history imports and optional leaderboard participation with user-provided data. Import URLs are never persisted in quick top-up history.
- A local preview is not a published Salla deployment. The live storefront's theme and custom CSS/JS must remain unchanged until the migration is accepted.

This is a migration candidate for demo review, not a claim that every screen has passed a pixel-for-pixel comparison.

## Merchant editor blocks

The home route now delegates to the engine's Home.Component. Gachify home content is registered as nine native editor blocks in twilight.json; absent blocks do not render their features. Blocks accept store category/product pickers through data. The header/footer/category presentation use theme-wide settings. CategoryIntro no longer mounts QuickTopup. Local twilight.preview.json is only a demo fixture and is not published.

With engine 1.0.179, Salla's settings endpoint accepts the theme version but returns HTTP 417 when the draft name is also sent. The root bootstrap therefore omits the draft only while loading server settings, then restores it before the page loads the merchant's placed blocks. SSR stays enabled; installed stores without a draft keep the engine's normal behavior. The category intro and category links controls are boolean switches, not category pickers.

## Native presentation rewrite (2026-11-24)

The shipped style entry points no longer import the starter `app.scss` or the copied original storefront stylesheet. `gachify-original.css` and the accumulated `gachify-native.css` overrides have been removed. The source reference copy lives outside the theme checkout and is not deployed.

`gachify-foundation.css` owns tokens, forms, accessibility and Salla control surfaces. `gachify-design.css` owns the React header, editable home layout, character banners, package cards, game navigation, search, footer, wish-history presentation and global effects. Game page and quick-top-up styles remain separate theme-owned modules. Product cards now use their own minimal markup rather than the old theme's product-block wrappers; the home package section no longer uses the Aali class namespace.

Salla engine providers, SDK calls, HookSlots, official web components, routing and merchant settings remain intact. The vendored Swiper stylesheet supplies the structural slider behavior used by Salla widgets. No CSS or script is fetched from the Aali theme. Existing validation, price, option-ID, account and cart logic is preserved rather than replaced with static UI.

Visual acceptance must be performed on the hosted demo; functional tests do not establish complete pixel parity. The demo catalog differs from the live store.

The native rewrite also replaces product/cart loading shells with the same accessible theme pending state. The wish-history import screen now has React-owned game selection, a three-step guide, file import, manual account creation, and game-scoped saved accounts. New account creation validates UID length and preserves other games' data; import/export and guarantee calculations retain their existing storage compatibility. The old source theme is not executed.
