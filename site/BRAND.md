# Product brand rules

Each product page gets its own identity, but every product still looks like part of one company. The parent brand sets the frame; each product owns a color, an icon, and the picture at the top of its page.

## What we looked at

| Site | What works | What we take |
|---|---|---|
| Vanta | One saturated color field behind a big plain headline; product UI chips just below the fold | A full-bleed color field per product |
| C1 (ConductorOne) | Soft gradient with one bold abstract graphic | One distinctive graphic, not many small ones |
| Dreamdata | Rounded hero panel with small floating UI fragments and shapes around the headline | Floating cards that show real product moments |
| Visier | A question in a chat card, answered by a recommendation card | Cards that tell a before/after story |
| Ramp | Minimal page, dotted grid, an animated product card at the center | Dotted grid texture; the product UI is the picture |
| Fivetran, Treasure Data, Datarails (from Tucker) | Orbiting system badges around a UI; dark hero with stacked glass cards and a typing prompt | Systems orbit the product; a dark, rich field makes the UI pop |

## Fixed by the parent brand (never changes per product)

- Header, footer, navigation and the Products menu.
- Type: Inter for everything; JetBrains Mono only for small technical labels.
- Primary buttons: white on a product hero, Business Data Stack blue everywhere else. Same shape, size and radius.
- Page structure: the product template (hero → app → problem → capabilities → how it works → use cases → integrations and benefits → FAQ → early access).
- Body text color, spacing scale, card radius (14px), and the "Early access" chip.

## Owned by each product

1. **One accent color, three tones.** `accent` (graphics, glyph, highlights), `deep` (hero field, app band), `tint` (light backgrounds, chips). Each product's hue must be clearly different from every other product's and from Business Data Stack blue. Text on `deep` is white; text on `tint` is `deep`.
2. **One glyph.** A simple line icon (2px stroke, 24px grid, rounded joins) that says what the product does. It appears in the hero, the Products menu and the product card.
3. **One hero scene.** Always the same recipe, so the products feel like a family:
   - A full-bleed field: `deep` fading into navy, with a soft `accent` glow and a dotted grid.
   - The real product, never a stock photo: the product's short video plays in a browser frame, with the app screenshot as its poster.
   - Three floating cards that show the product's key moment (a problem found, an action, a result), using the parent's flag (amber) and fixed (green) colors.
   - A ring of system names (Salesforce, ADP, Entra…) as plain text chips. We never use other companies' logos, because that would imply partnerships or integrations we don't have yet.
4. **One short video.** 15–20 seconds, silent, captioned, looping: title card in the product's colors → the real app doing the key job → end card with the call to action. Autoplays muted only in the hero; respects reduced-motion (shows the poster instead).

## Motion

- One gentle loop per hero: cards float a few pixels on staggered 6–8 second cycles; the system ring drifts slowly.
- Nothing flashes, nothing moves faster than that. With `prefers-reduced-motion`, everything stays still and the video doesn't autoplay.

## Copy rules for heroes

- Headline: the product's promise, as written in the product brief.
- Eyebrow: glyph + product name. The "Early access" chip sits beside it.
- Floating cards show example data and the hero says so in small type.
- No invented customers, results or statistics.

## Adding a product

Pick a hue that isn't taken, choose a glyph, write three floating cards, list its systems, then generate the screenshot and video (`scripts/screenshots.py`, `scripts/videos.py`). The page template does the rest.

| Product | Accent | Deep | Tint | Glyph |
|---|---|---|---|---|
| Continuous Controls Monitoring | #14B8A6 teal | #0B3B3A | #CCFBF1 | shield with check |
| Access Governance | #8B5CF6 violet | #2A1660 | #EDE9FE | key |
| Revenue Funnel Assurance | #F97316 orange | #4A1D0A | #FFEDD5 | funnel |
| Workforce Analytics | #84CC16 lime | #1C2E08 | #ECFCCB | rising bars |
| 3-Day Close | #F43F5E rose | #4C0519 | #FFE4E6 | calendar with check |
| Modern AP | #38BDF8 sky | #0C2D48 | #E0F2FE | receipt |
| Continuous Training Assurance | #F59E0B amber | #451A03 | #FEF3C7 | mortarboard |
| Vendor Data Exposure Assurance | #EF4444 red | #450A0A | #FEE2E2 | building with outbound arrow |
| Business Continuity Assurance | #64748B slate | #0F172A | #E2E8F0 | lifebuoy |
