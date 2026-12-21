# Filter chips: project design guide

## Scope

Filter chips represent criteria that include items in a collection or search result. They are one of Material's four chip variants. See the [Chips overview](https://m3.material.io/components/chips/overview) and the [Chips family guide](chips.md) for shared geometry and accessibility.

## Design target

### Use and selection

- Use a Filter chip for a category to include in a collection, not for an action or user-entered value. Use a concise noun label that describes what is included, and avoid showing only one filter option. See [Chips guidelines: Filter chips](https://m3.material.io/components/chips/guidelines).
- A set may use single- or multi-selection, but do not mix the selection pattern within one experience. A selected chip may show a leading checkmark. See [Chips guidelines: selection](https://m3.material.io/components/chips/guidelines) and [Chips specs: selected state](https://m3.material.io/components/chips/specs).
- A standalone chip uses button semantics. Within a labeled filter set, single-select chips use a radiogroup with radio children and `aria-checked`; multi-select chips use a toolbar with toggle buttons and `aria-pressed`. See [Chips accessibility: roles and keyboard navigation](https://m3.material.io/components/chips/accessibility).

### Appearance and states

- Use a 12 dp corner when unselected and a fully rounded pill when selected. Selected chips use `secondary-container` and `on-secondary-container`; unselected icons use `on-surface-variant`. See the [Chips color specifications](https://m3.material.io/components/chips/specs) and [Chips overview: expressive update](https://m3.material.io/components/chips/overview).
- Use 4 dp between elements and 4 dp icon-side padding. A multi-action chip integrates the trailing action into one pill, keeps non-overlapping 48 dp targets, and has at least an 88 dp minimum width. See the [Chips measurements](https://m3.material.io/components/chips/specs) and [multi-action target figure](https://m3.material.io/components/chips/specs).
- Disabled outlines/containers use 10% opacity and labels/icons use 38%. Dragged chips use the 16% state layer. See [Chips specs: states](https://m3.material.io/components/chips/specs).
- Keep the label at least 3:1 contrast with the chip background. Use `outline` rather than `outline-variant` for the interactive cue when needed to meet that contrast. See [Chips accessibility: color contrast](https://m3.material.io/components/chips/accessibility).

### Responsive behavior

- In medium and expanded layouts, a trailing menu or removal action may appear. In compact layouts, the whole chip may open the menu so the action remains accessible. See [Chips guidelines: responsive behavior](https://m3.material.io/components/chips/guidelines) and the [Filter chip specification figures](https://m3.material.io/components/chips/specs).
