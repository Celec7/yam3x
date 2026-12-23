# Chips: project design guide

## Scope

Material 3 defines four chip variants: Filter, Input, Assist, and Suggestion. The current M3 Expressive guidance treats Filter and Input chips as the expressive variants and keeps Assist and Suggestion as baseline-only variants that are no longer recommended in expressive layouts. See the [Chips overview](https://m3.material.io/components/chips/overview).

## Design target

### Use and selection

- Use chips as contextual, supplemental choices in related groups. Do not use them to complete or advance a major task; use buttons for those actions. See [Chips guidelines: usage](https://m3.material.io/components/chips/guidelines).
- Use Filter chips for collection criteria and Input chips for discrete user-entered values. In expressive layouts, replace Assist and Suggestion chips with extra-small buttons. See [Chips overview](https://m3.material.io/components/chips/overview) and [Chips guidelines: choosing a chip](https://m3.material.io/components/chips/guidelines).
- Filter chips may use single- or multi-selection, but keep one selection pattern throughout an experience. See [Chips guidelines: Filter chips](https://m3.material.io/components/chips/guidelines).
- Filter chips may include an optional trailing action separate from selection; expose a distinct accessible name and a non-overlapping 48 dp target. Multi-action chips keep at least an 88 dp minimum width. See [Chips guidelines: Filter chips](https://m3.material.io/components/chips/guidelines) and [Chips specs: multi-action targets](https://m3.material.io/components/chips/specs).
- Input chips represent entered values. A trailing remove action is required by default and has its own 48 dp target. A selected Input chip shows a leading check in place of its icon or avatar. See [Chips guidelines: Input chips](https://m3.material.io/components/chips/guidelines) and [Chips specs: input configurations](https://m3.material.io/components/chips/specs).

### Shared appearance and accessibility

- `chips.geometry.shape`: Use a 32 dp height and 12 dp corner for unselected Filter and Input chips; selected chips are fully rounded. People/avatar Input chips are fully rounded in both selected and unselected states. Assist and Suggestion keep the baseline 8 dp corner. See [Chips overview: expressive update](https://m3.material.io/components/chips/overview) and [Chips specs: measurements](https://m3.material.io/components/chips/specs).
- `chips.geometry.icon`: Leading and trailing chip icons are 18 dp and keep that square size for both font glyphs and registered SVG icons; the component must not crop or non-uniformly scale them. See [Chips specs: measurements](https://m3.material.io/components/chips/specs).
- `chips.geometry.spacing`: Expressive Filter and Input chips use 4 dp between elements and 4 dp icon-side padding; Input leading/trailing padding is 12 dp, avatar leading padding is 4 dp, and trailing icon padding is 8 dp. Keep a 48 dp target and at least 8 dp between chips. See [Chips specs: measurements](https://m3.material.io/components/chips/specs) and [Chips guidelines: spacing](https://m3.material.io/components/chips/guidelines).
- `chips.color.roles`: Use `outline` for interactive strokes and `outline-variant` for passive chips. Unselected Filter and Input icons and labels use `on-surface-variant`; selected chips use `secondary-container` with `on-secondary-container`. Elevated containers use `surface-container-low` and are only for complex backgrounds. See [Chips accessibility: color contrast](https://m3.material.io/components/chips/accessibility) and [Chips specs: color roles](https://m3.material.io/components/chips/specs).
- `chips.state.disabled`: Disabled Filter and Input outlines/containers use 10% opacity; labels and icons use 38%; disabled avatars use 38% opacity. See [Chips specs: states](https://m3.material.io/components/chips/specs).
- `chips.state.dragged`: Dragged chips use the 16% dragged state layer. Do not use elevation as a pressed-state cue; use the ripple/state layer. See [Chips specs: states](https://m3.material.io/components/chips/specs) and [Chips guidelines: elevation](https://m3.material.io/components/chips/guidelines).
- `chips.a11y.roles`: Chips use a Button role except single-select chips, which use a Radio role. Single-select sets expose a radiogroup with radio children and `aria-checked`; multi-select sets expose a toolbar with toggle buttons and `aria-pressed`. See [Chips accessibility: labeling and selection](https://m3.material.io/components/chips/accessibility).
- Keep chip labels to 20 characters or fewer. Optional icons add context and do not replace the text label. See [Chips guidelines: labels and icons](https://m3.material.io/components/chips/guidelines) and [Chips accessibility: labeling](https://m3.material.io/components/chips/accessibility).
- Tab reaches a chip or chip group; Space or Enter activates or selects; arrow keys move between chips; Backspace or Delete removes a focused Input chip. In a multi-select set, multiple chips can be selected while focus stays on one chip at a time. See [Chips accessibility: keyboard navigation](https://m3.material.io/components/chips/accessibility).

## Project decisions

The following are project decisions.

- Material lists Web Expressive as unavailable; this project implements the Compose Expressive Filter and Input design guidance as a project-owned Web implementation. Assist and Suggestion remain available as baseline support with migration guidance to extra-small buttons.
- The passive [Chip](chip.md), layout-only [ChipSet](chip-set.md), [FilterChipSet](filter-chip-set.md), and [InputChipSet](input-chip-set.md) are project helper guides, not additional Material chip variants. Each local guide identifies which composition decisions extend the official chip family.
- Use `outline` instead of `outline-variant` for interactive chip strokes to preserve the 3:1 contrast affordance.
- Multi-action chips reserve non-overlapping 48 dp targets for the primary and trailing actions; the 88 dp minimum width is retained as the lower bound.
- Chips expose `data-dragged` styling for consuming drag/reorder surfaces; the chip owns the dragged state-layer and elevation appearance while the consumer owns drag semantics. `InputChipSet` reordering uses this state.
- Pressed chips use the state layer and ripple without elevation or a shape morph; the official pressed shape-motion token is blank and the state matrix shows no pressed shape change.
- `InputChipSet` optional reordering and helper `name`/`form` submission are project Web extensions.
