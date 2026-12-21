# Navigation rail: project design guide

## Scope

A navigation rail switches between top-level destinations along the leading edge of a layout. Material 3 Expressive defines collapsed and expanded rails; the baseline rail is no longer recommended. The expanded rail replaces the navigation drawer for new designs.

## Design target

- `navigation-rail.adaptive.layout`: Use the rail in medium and larger layouts, with the navigation bar in compact layouts. The [adaptive guidance](https://m3.material.io/components/navigation-rail/guidelines) shows placement and its relationship to content.
- Use three to seven destinations and at most one optional FAB. Destination count remains the application's information-architecture choice.
- Use outlined icons for inactive destinations and filled icons for the selected destination when the icon family provides both. See [Navigation rail accessibility](https://m3.material.io/components/navigation-rail/accessibility).
- Keep the rail vertical at the leading edge, outside content panes, and mirror it in RTL. See [Navigation rail guidelines](https://m3.material.io/components/navigation-rail/guidelines).
- `navigation-rail.geometry.collapsed`: Use the collapsed rail for primary destinations and the expanded rail when secondary destinations or labels need more space. See [Navigation rail overview](https://m3.material.io/components/navigation-rail/overview) and [specifications](https://m3.material.io/components/navigation-rail/specs).
- Make the active destination clear with the indicator and selected icon treatment. Keep the entire destination row as the target in the expanded form.
- Keep labels visible at increased text size and allow wrapping. Place badges at the icon when collapsed and beside the label when expanded. See [Navigation rail guidelines](https://m3.material.io/components/navigation-rail/guidelines).
- `navigation-rail.color.contrast`: Use the official color roles and state treatment, with at least 3:1 icon contrast. Inactive state layers use the official Common state-layer color `on-secondary-container`; active state layers use the active icon color. See [Navigation rail specifications](https://m3.material.io/components/navigation-rail/specs) and [accessibility](https://m3.material.io/components/navigation-rail/accessibility).
- `navigation-rail.presentation.modal`: Modal presentation expands as a viewport-covering dialog with a full-viewport scrim, body scroll lock, focus containment, and Escape/scrim dismissal. It is intended for compact layouts opened from a menu; standard presentation expands in the layout. `alignment="top"|"center"` controls destination placement while the menu and FAB remain at the top.
- `navigation-rail.a11y.keyboard`: Expose a labeled navigation landmark, clear destination names, and visible focus. Support keyboard movement and selection. See [Navigation rail accessibility](https://m3.material.io/components/navigation-rail/accessibility).

## Project decisions

- The component supports the standard 96 px collapsed rail and the 220 to 360 px expanded rail. The 80 px narrow collapsed token in the official Collapsed set is outside the component's scope; the component does not claim that token row.
- Use `surface` for the standard and expanded rail container and `surface-container` for the modal container, following the official token rows. The official Color prose also lists `Surface container (optional)`; that prose/token conflict is retained here rather than silently unified. Map the indicator to `secondary-container` and selected content to its paired role. Inactive content uses `on-surface-variant`.
- The component always paints the container role; the official guideline's optional no-fill presentation is not exposed as a component prop. Applications that need no fill can override the rail surface color through the theme.
- Use System `label-medium` for vertical labels and `label-large` for horizontal labels. Map badge colors to the `error` pair.
- Keep vertical active indicators at 56 by 32 px and horizontal indicators at 56 px high with 16 px inline space. Use 4 px between collapsed destinations and no gap between expanded destinations. Keep the expanded rail's 20 px vertical trailing space and the 20 px outer surface padding.
- Keep the menu icon aligned with the destination icon axis in both forms. Use a 40 px gap between the header and destination list. The expanded destination's 16 px inset and 8 px icon-label gap follow the horizontal layout.
- Disabled destination content uses `on-surface` at 38% opacity because the official selector has no disabled mapping.
- Navigation items retain native link semantics. The application owns routing and whether destination state is preserved.
- `mode="auto"` is unavailable below 600 px so the consuming layout can show the navigation bar. From 600 to 839 px it starts collapsed, and from 840 px it starts expanded. This follows Material's Compact, Medium, and Expanded breakpoints: the navigation bar serves Compact and the rail serves Medium and larger.
- `hideWhenCollapsed` matches the Overview configuration (hide the rail when collapsed) and is intended for an external accessible trigger; the Guidelines statement that collapsed rails should not be hidden is treated as user guidance for standard layouts. The consuming layout owns showing an external trigger.
- The optional FAB slot is consumer content: the component passes the expanded state but does not enforce FAB elevation or morph it into an extended FAB; the consumer styles it consistently with the rail.
- Android predictive back is platform-specific and unavailable in Web/Chromium; Web modal dismissal uses Escape and the scrim.
- Navigation rail geometry follows the project-wide density scale hook; at the default scale it maps 1 dp to 1 CSS px. Material defines no Navigation rail density token, so no component-specific density tier is exposed.

Current API details belong to the component source and the public [Navigation rail page](../../../apps/docs/components/navigation-rail.md).
