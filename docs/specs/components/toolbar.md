# Toolbars: project design guide

## Scope

Toolbars collect frequent actions for the current page. This guide adopts Material 3 Expressive docked and floating variants. The docked toolbar replaces the baseline bottom app bar for new designs. See [Toolbars overview](https://m3.material.io/components/toolbars/overview).

## Design target

- `toolbar.variants.geometry`: Use a docked toolbar for actions that remain consistent across pages. It spans the window width at the bottom, keeps at least 16 dp outside padding, and uses equal interior spacing below 600 px or a 32 dp gap when centered above it. Do not show it alongside a bottom navigation bar. See [Toolbar guidelines](https://m3.material.io/components/toolbars/guidelines).
- Docked toolbars use straight corners by default. On Web and large screens, they may use rounded corners. Floating toolbar containers are fully rounded. See [Toolbar guidelines: container](https://m3.material.io/components/toolbars/guidelines).
- Use a floating toolbar for actions related to the current page or selection. Keep it content-sized and within the offsets shown in the [placement and spacing figures](https://m3.material.io/components/toolbars/specs): 64 dp height, 8 dp outer padding, 4 dp gaps, and at least 16 dp from the leading/trailing window edge. Use overflow when actions do not fit. See [Toolbar guidelines](https://m3.material.io/components/toolbars/guidelines).
- Use the standard `surface-container` or vibrant `primary-container` scheme shown in [Toolbar specifications](https://m3.material.io/components/toolbars/specs). Standard inherited label/icon content uses `on-surface-variant`; vibrant inherited content uses `on-primary-container`. Match child controls to the scheme: standard icon buttons use `primary` or `on-primary-container`; the specified filled and toggle tonal buttons use their matching roles.
- Compose the toolbar from controls suited to its actions, such as icon buttons, buttons, text fields, or a menu trigger. Each control retains its own accessible name and interaction feedback. See [Toolbar guidelines](https://m3.material.io/components/toolbars/guidelines).
- `toolbar.a11y.keyboard`: Expose the Web container with `toolbar` semantics and support keyboard movement and activation through its controls. See [Toolbar accessibility](https://m3.material.io/components/toolbars/accessibility).
- `toolbar.a11y.orientation`: Set the Web toolbar's `aria-orientation` to match its effective layout: vertical for a vertical floating toolbar and horizontal otherwise. This follows the [WAI-ARIA Toolbar Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/toolbar/), whose toolbar role defaults to horizontal.
- `toolbar.a11y.target`: Keep child controls at the minimum target size from [Toolbar accessibility](https://m3.material.io/components/toolbars/accessibility).
- Respect the scrolling behavior shown in [Toolbar guidelines](https://m3.material.io/components/toolbars/guidelines). Mirror logical leading and trailing placement in RTL.

## Project decisions

The following are project decisions.

- The toolbar is a composable action container. The consuming layout owns placement, overflow contents, pairing with a FAB, and page-specific scrolling behavior.
- `toolbar.a11y.roving`: Button-like actions, links, and other single-action controls share one roving Tab stop. Arrow keys, `Home`, and `End` move focus across them. Editable controls keep their native Tab stop and arrow-key editing behavior, and composite widgets such as tablists, listboxes, menus, trees, grids, and comboboxes keep their own tab stop. This follows the WAI-ARIA Toolbar Pattern while preserving native editing. See [WAI-ARIA Toolbar Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/toolbar/).
- Rounded docked corners begin at an 840 px viewport width and map to System `corner-large` (16 px). Material permits rounded docked corners on Web and large screens but does not prescribe this radius or breakpoint. Slotted controls keep their own styling; the caller selects child color variants and roles to match the toolbar scheme.
- Accessibility orientation is derived from the effective layout, so the toolbar's semantics cannot conflict with its visual orientation or keyboard navigation.
- The official floating measurement figures specify 64 dp height, 8 dp outer padding, 4 dp gaps, and 16 dp minimum side margins. The component implements those floating defaults; vertical square padding (16 dp block, 8 dp inline) and the 600/840 px docked breakpoints are project Web mappings. The official vibrant color figure maps the container to `primary-container`, inherited content to `on-primary-container`, selected tonal controls to `surface-container`/`on-surface`, and filled controls to `primary`/`on-primary`; child controls remain consumer-styled.
