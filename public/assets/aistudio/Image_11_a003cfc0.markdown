---
name: Obsidian & Amber Barber Craft
colors:
  surface: '#131316'
  surface-dim: '#131316'
  surface-bright: '#39393c'
  surface-container-lowest: '#0e0e11'
  surface-container-low: '#1b1b1e'
  surface-container: '#1f1f22'
  surface-container-high: '#2a2a2d'
  surface-container-highest: '#353438'
  on-surface: '#e4e1e6'
  on-surface-variant: '#dbc2b0'
  inverse-surface: '#e4e1e6'
  inverse-on-surface: '#303033'
  outline: '#a38c7c'
  outline-variant: '#554336'
  surface-tint: '#ffb77d'
  primary: '#ffb77d'
  on-primary: '#4d2600'
  primary-container: '#d97707'
  on-primary-container: '#432100'
  inverse-primary: '#904d00'
  secondary: '#ffb95f'
  on-secondary: '#472a00'
  secondary-container: '#ee9800'
  on-secondary-container: '#5b3800'
  tertiary: '#c6c5cf'
  on-tertiary: '#2f3038'
  tertiary-container: '#909099'
  on-tertiary-container: '#282931'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#ffdcc3'
  primary-fixed-dim: '#ffb77d'
  on-primary-fixed: '#2f1500'
  on-primary-fixed-variant: '#6e3900'
  secondary-fixed: '#ffddb8'
  secondary-fixed-dim: '#ffb95f'
  on-secondary-fixed: '#2a1700'
  on-secondary-fixed-variant: '#653e00'
  tertiary-fixed: '#e3e1ec'
  tertiary-fixed-dim: '#c6c5cf'
  on-tertiary-fixed: '#1a1b22'
  on-tertiary-fixed-variant: '#46464e'
  background: '#131316'
  on-background: '#e4e1e6'
  surface-variant: '#353438'
typography:
  display:
    fontFamily: Plus Jakarta Sans
    fontSize: 40px
    fontWeight: '700'
    lineHeight: 48px
    letterSpacing: -0.02em
  display-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 28px
    fontWeight: '700'
    lineHeight: 36px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 22px
    fontWeight: '600'
    lineHeight: 30px
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 26px
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  body-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 18px
  label-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
    letterSpacing: 0.01em
  label-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.02em
  label-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 11px
    fontWeight: '600'
    lineHeight: 14px
    letterSpacing: 0.04em
  caption:
    fontFamily: Inter
    fontSize: 10px
    fontWeight: '500'
    lineHeight: 14px
    letterSpacing: 0.05em
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  gutter: 1rem
  margin: 1.25rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2rem
---

## Brand & Style
The design system establishes a premium, masculine groomer experience that evokes the timeless ritual of classic barbering fused with contemporary precision. Tailored for discerning clients who value craft, hygiene, punctuality, and understated luxury, the aesthetic rejects loud neon barbershop tropes in favor of an exclusive, speakeasy-inspired club ambiance. 

The design combines Modern Dark Minimalism with subtle tactile luxury:
- Deep graphite and obsidian foundations provide an intimate, focused backdrop.
- Muted vintage amber and burnished gold accents direct attention to critical actions, status tiers, and artisanal services without feeling flashy.
- Interfaces feel architectural, calm, and deliberate, using generous negative space, refined hair-thin borders, and confident typography to project professionalism and high-end mastery.

## Colors
The palette is built strictly for dark mode, using nuanced graphite tiers to define visual weight without harsh contrast:

- **Primary (`#D97706`) & Secondary (`#F59E0B`)**: Evoke vintage aged amber, polished brass instruments, and warm grooming oils. Reserved for prime CTAs, active appointment slots, tier indicators, and key rating metrics.
- **Tertiary (`#71717A`)**: Sophisticated neutral slate used for secondary labels, muted icons, and structural divider lines.
- **Background & Surfaces (`#121214`, `#18181B`, `#27272A`)**:
  - Base canvas: `#121214` (Obsidian Charcoal)
  - Card & Container surface: `#18181B` (Zinc Dark)
  - Elevated modal, sheet, and interactive hover states: `#27272A` (Borders and highlights)
- **Typography & Content**: Off-white (`#FAFAFA`) for primary headers to prevent eye fatigue while preserving legibility; silver-zinc (`#A1A1AA`) for secondary details, descriptions, and supporting metadata.

## Typography
The system blends the geometric balance and warmth of **Plus Jakarta Sans** for headlines and interactive elements with the utilitarian precision of **Inter** for descriptions, booking timelines, and technical pricing breakdowns.

- **Headlines**: Set tightly with slight negative tracking to assert authority and structured elegance.
- **Body & Data**: Prioritizes scanning comfort in dark environments. Line heights are spaced generously to prevent dense blocks of dark-on-dark text from blurring together.
- **Labels & Badges**: Set with subtle positive tracking in small caps or semi-bold weights for clear recognition in membership and status badges.

## Layout & Spacing
Designed from a mobile-first philosophy, utilizing a fluid 4-column structure on mobile devices scaling to an 8-column layout on compact tablets:

- **Horizontal Bleed & Margins**: Default outer margin is `1.25rem` (20px), balancing thumb comfort with maximised screen real estate.
- **Rhythm & Stacking**: Vertical progression follows strict multiples of `4px` and `8px`. Service cards and artisan profiles utilize `space-md` gaps to retain structural isolation.
- **Safe Zones & Touch Targets**: Primary interactive components enforce a minimum touch target size of 48px height, padded with `space-md` against edges to prevent misclicks during one-handed mobile navigation.

## Elevation & Depth
In lieu of standard drop shadows that easily muddy dark interfaces, depth is built through **tonal stratification, refined 1px edge definitions, and faint amber-diffused glows**:

- **Layer 0 (Canvas)**: Deep obsidian `#121214`.
- **Layer 1 (Card & Module)**: Surface tone `#18181B`, bounded by a razor-thin border (`border: 1px solid rgba(255, 255, 255, 0.07)`).
- **Layer 2 (Floating & Active Sheets)**: Surface `#27272A` with an ambient diffused shadow: `0 8px 32px -4px rgba(0, 0, 0, 0.60)`.
- **Accent Glow**: Selected appointment slots, VIP badge borders, and confirmation states carry a delicate warm glow: `0 0 16px -2px rgba(217, 119, 6, 0.25)`.

## Shapes
The shape language uses **Level 1 (Soft)** rounding. Edges maintain an architectural, tailored sharpness:
- Component containers, cards, and input modules default to `0.25rem` (4px) or `0.5rem` (8px for larger surfaces like modals and bottom sheets).
- Avoids overly organic or bubbly bubble-gum curves to preserve a tailored, masculine, razor-sharp edge profile indicative of traditional grooming tools.

## Components

### Buttons
- **Primary Action (Book / Confirm)**: Solid aged amber (`#D97706`) background, rich dark graphite text (`#121214`), semi-bold typography (`label-lg`). Slight inner top highlight for subtle tactile definition.
- **Secondary Action**: Background `#18181B`, border `1px solid rgba(217, 119, 6, 0.4)`, text `#F59E0B`.
- **Ghost / Tertiary**: Transparent base, `#A1A1AA` text, hover/active state shifts text to `#FAFAFA` with an overlay tint of `rgba(255, 255, 255, 0.05)`.

### Cards & Service Tiles
- Structured on `#18181B` with hairline borders (`#27272A`).
- Contains service title, duration indicator with subtle clock glyph, price badge right-aligned in amber, and barber attribution.
- Active or pressed states reveal a faint perimeter border highlight in `#D97706`.

### Metallic Loyalty & VIP Badges
- Representing club tiers (e.g., Bronze, Silver, Gold Razor, Obsidian Master).
- Crafted with linear gradient borders (`linear-gradient(135deg, #F59E0B, #78350F, #FBBF24)`), dark brushed backgrounds, and micro-embossed typographic styling.
- Feature numerical progress indicators paired with amber progress bars to drive recurring visits.

### Inputs & Date / Time Selectors
- **Input Fields**: Matte surface (`#18181B`), inset subtle border, placeholder text in `#71717A`, crisp `#FAFAFA` input text. Focus states illuminate the border in `#D97706` with no harsh outline rings.
- **Time Slots**: Compact chips formatted as segmented modules. Disabled/booked times display low opacity (`0.35`) with strikethroughs; available times showcase clear borders; selected times flip to primary amber with dark obsidian text.

### Chips & Barber Avatars
- **Chips**: Filter chips (Services, Barbers, Products) use `#18181B` base with `0.25rem` radius and low-contrast borders. Selected state fills with muted amber opacity (`rgba(217, 119, 6, 0.15)`) with an amber border.
- **Avatars**: Circular portraits enclosed by a 1.5px metallic ring indicating seniority, availability status, or specialty.