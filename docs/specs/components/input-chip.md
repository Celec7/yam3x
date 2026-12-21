# Input chips: project design guide

## Scope

Input chips turn text a person entered into a discrete value, such as a contact or a search term. They are one of Material's four chip variants. See the [Chips overview](https://m3.material.io/components/chips/overview) and the [Chips family guide](chips.md) for shared geometry and accessibility.

## Design target

### Use and editing

- Use an Input chip for a user-authored value associated with a field or collection, not for a product-generated suggestion. A value may be edited by returning it to text. See [Chips guidelines: Input chips](https://m3.material.io/components/chips/guidelines).
- Provide a trailing remove action by default. On mobile, when removal is the only action, a chip may instead be selected and removed with Delete. See [Chips guidelines: removing Input chips](https://m3.material.io/components/chips/guidelines).
- When a chip has a separate primary action and remove action, give each a distinct, non-overlapping 48 dp target. See [Chips accessibility: Input chip actions](https://m3.material.io/components/chips/accessibility).

### Appearance and accessibility

- `input-chip.a11y.remove-name`: Name the remove action so it identifies which value will be removed. See [Chips accessibility: labeling Input chip actions](https://m3.material.io/components/chips/accessibility).
- Use a 32 dp height with a 12 dp corner when unselected and a fully rounded pill when selected; avatar/people chips are fully rounded in both states. A selected Input chip shows a leading check in place of its icon or avatar. Use 4 dp between elements, 12 dp leading/trailing padding, 8 dp icon-side padding, and 4 dp avatar leading padding. See [Chips specs: input measurements](https://m3.material.io/components/chips/specs) and [Chips overview: expressive update](https://m3.material.io/components/chips/overview).
- Use `secondary-container` and `on-secondary-container` for selected Input chips; unselected icons use `on-surface-variant`. Disabled outlines/containers use 10% opacity and labels/icons/avatars use 38%. See the [Chips color specifications](https://m3.material.io/components/chips/specs).
- Use an optional avatar or icon only to add context; keep the text value as the accessible label. See [Chips guidelines: Input chip icons](https://m3.material.io/components/chips/guidelines) and [Chips accessibility: labeling](https://m3.material.io/components/chips/accessibility).
- Follow the shared chip contrast, focus, and keyboard guidance in the [Chips family guide](chips.md).

## Project decisions

The following are project decisions.

- The optional remove action is separate from the primary action and remains available on standalone input chips.
