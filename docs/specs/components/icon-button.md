# Icon buttons: project design guide

## Scope

An icon button performs a compact action represented by an icon. A toggle icon button represents a persistent binary state. See [Icon buttons overview](https://m3.material.io/components/icon-buttons/overview).

## Design target

- Use filled, tonal, outlined, or standard styles according to action emphasis. Filled is the highest-emphasis style. See [Icon button guidelines](https://m3.material.io/components/icon-buttons/guidelines).
- Use an icon that clearly communicates the action. A toggle is for a true binary choice, not a one-shot action; expose its selected state. See [Icon button specifications](https://m3.material.io/components/icon-buttons/specs).
- Use a filled icon for a default icon button. For toggles, use an outlined icon when unselected and its filled version when selected. If no filled version exists, increase the icon weight to semibold, or bold when needed. See [Icon button guidelines: icon](https://m3.material.io/components/icon-buttons/guidelines).
- `icon-button.a11y.target`: Give every icon button an accessible name that describes its action and a 48 × 48 dp minimum target, including when the visible button is smaller. Keep keyboard focus and activation available. See [Icon button accessibility](https://m3.material.io/components/icon-buttons/accessibility).
- Keep icon and state contrast at or above 3:1. A selected round toggle adopts the size's square corner, while a selected square toggle becomes fully rounded. Pressed shapes use the same corner radius for round and square buttons: 8/8/12/16/16 dp from extra-small through extra-large. Focused icon and state-layer colors follow the variant/state icon color (for example filled unselected on-surface-variant, selected on-primary; tonal unselected on-secondary-container, selected on-secondary; outlined unselected on-surface-variant, selected inverse-on-surface; standard unselected on-surface-variant, selected primary). Use the size, width, shape, and color mappings in the [Icon button specifications](https://m3.material.io/components/icon-buttons/specs).
- On Web, compose a concise Tooltip for icon-only actions on hover and focus. Keep the icon button's accessible name independent of the tooltip. See [Icon button accessibility](https://m3.material.io/components/icon-buttons/accessibility).
- Disabled buttons use the 10% on-surface container and 38% on-surface icon; outlined disabled buttons retain the outline-variant boundary while selected outlined disabled buttons use the disabled container. Do not apply density by default; when density reduces the visible box, keep the 48 × 48 dp target.

## Project decisions

The choices below are project-defined.

- Actions and binary selection are separate components. The toggle model follows Vue composition conventions, and activation keeps an already selected toggle selected.
- Component geometry stays private and theming uses Material system color roles. This avoids exposing a second set of color and dimension overrides for a compact component.
- `disabledInteractive`, `role="radio"` / `radiogroup` composition, native link disabled semantics, and native form attributes are project Web API extensions. The caller owns radiogroup roving focus and shared selection; radio-style toggles do not clear themselves.

Current API details belong to the component source and the public [Icon button page](../../../apps/docs/components/icon-button.md).
