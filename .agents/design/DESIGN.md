# Agrivive Web Design System (`DESIGN.md`)

Source of truth: `web/tailwind.config.ts`, `web/src/styles/tokens.css`, `web/app/layout.tsx`, and `web/app/globals.css`.

## Typography

Self-hosted via `next/font/local` in `web/app/layout.tsx` (offline/Docker safe):

| Role | CSS Variables | Primary Font | Fallbacks |
| :--- | :--- | :--- | :--- |
| **Brand** | `--font-parkinsans`, `--font-brand` | Parkinsans (300–800) | Poppins, sans-serif |
| **Heading** | `--font-parkinsans`, `--font-jakarta`, `--font-heading` | Parkinsans / Plus Jakarta Sans | Poppins, sans-serif |
| **Subheading** | `--font-jakarta`, `--font-subheading` | Plus Jakarta Sans (400–800) | Lato, sans-serif |
| **Body / Sans** | `--font-jakarta`, `--font-body` | Plus Jakarta Sans (400–800) | Lato, system-ui, sans-serif |

- Heading weights: `h1` is `700`; `h2`–`h6` are `600`. Heavy headings (`font-black` / `font-extrabold`) are capped at `700` in `tokens.css`.
- Brand wordmark (`globals.css`): `font-weight: 600`, `letter-spacing: -0.035em`, `line-height: 1`, `color: #457D00`.

### Type Scale (`web/tailwind.config.ts`)
`xs` `0.75rem/1rem` · `sm` `0.8125rem/1.25rem` · `base` `0.9375rem/1.5rem` · `lg` `1.0625rem/1.75rem` · `xl` `1.1875rem/1.75rem` · `2xl` `1.375rem/1.875rem` · `3xl` `1.75rem/2.25rem` · `4xl` `2.125rem/2.5rem` · `5xl` `2.75rem/1` · `6xl` `3.375rem/1` · `7xl` `4.25rem/1` · `8xl` `5.75rem/1` · `9xl` `7.5rem/1`

## Color Palette

### Semantic HSL Tokens (`web/src/styles/tokens.css`)
- `--background`: `40 28% 95.5%` (`html` background `#f6f4ee`)
- `--foreground`: `150 6% 14%`
- `--card` / `--popover`: `0 0% 100%` (foreground `150 6% 14%`)
- `--primary`: `87 100% 24.5%` (foreground `0 0% 100%`)
- `--secondary`: `72 65% 42%` (foreground `0 0% 100%`)
- `--muted`: `40 24% 92.5%` (foreground `115 4% 45%`)
- `--accent`: `34 99% 61%` (foreground `0 0% 100%`)
- `--destructive`: `3 39% 53%`
- `--border`: `40 17% 86%` · `--input`: `40 17% 80%` · `--ring`: `87 100% 25%`
- `--radius`: `0.875rem`

### `agrivive.*` Brand Tokens (`web/tailwind.config.ts`)
- **Primary & Greens:** `primary` `#457D00`, `primaryPressed` `#386600`, `sage` `#96B125`, `olive` `#C6C736`, `lime` `#E2FD56`, `mist` `#F0F7EB`
- **Surfaces & Borders:** `background` `#F8F6F1`, `surface` `#FFFFFF`, `paper` `#FDFDFD`, `wash` `#F8F9F4`, `border` `#E5E2DA`, `line` `#E8E8E8`
- **Text & Neutrals:** `text` `#202622`, `ink` `#14231A`, `forest` `#202E1B`, `stone` `#5F7367`, `muted` `#636B63`, `gray` `#7A8875`
- **Status & Accents:** `terracotta` `#FEA938`, `cream` `#FCEC9A`, `success` `#457D00`, `warning` `#FEA938`, `error` `#B85450`

## Motion, Elevation & Focus
- **Easing (`transitionTimingFunction`):** `pop` `cubic-bezier(0.34, 1.56, 0.64, 1)`, `settle` `cubic-bezier(0.215, 0.61, 0.355, 1)`, `glide` `cubic-bezier(0.455, 0.03, 0.515, 0.955)`
- **Shadow:** `auth` `0 24px 70px rgba(31, 77, 58, 0.14)`
- **Focus & Selection:** `focus-visible` uses `ring-2 ring-agrivive-primary ring-offset-2 ring-offset-agrivive-background`; `::selection` uses `bg-agrivive-cream/70 text-agrivive-primary`.
