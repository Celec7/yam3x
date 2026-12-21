# Loading indicator: project design guide

## Scope

A loading indicator communicates an active process whose progress cannot be measured. Use a progress indicator when progress is measurable. See [Loading indicator overview](https://m3.material.io/components/loading-indicator/overview) and the [Progress indicators guide](progress-indicator.md).

## Design target

- Use the default configuration directly on a surface. Use the contained configuration when the indicator needs its own background to stay distinct. See [Loading indicator guidelines](https://m3.material.io/components/loading-indicator/guidelines).
- `loading-indicator.geometry.size`: Use the 48 dp overall footprint and 38 dp active shape in the [measurement figures](https://m3.material.io/components/loading-indicator/specs).
- When adapting to placement, keep the overall size between 24 and 240 dp and preserve the 38/48 container-to-shape ratio. Reserve very large indicators for large or extra-large windows. See [Loading indicator guidelines](https://m3.material.io/components/loading-indicator/guidelines).
- `loading-indicator.color.contrast`: Apply the configuration's color roles and preserve at least 3:1 contrast between the active shape and its immediate background. See [Loading indicator specifications](https://m3.material.io/components/loading-indicator/specs) and [accessibility](https://m3.material.io/components/loading-indicator/accessibility).
- Use a circular container. The uncontained active shape uses `primary`; the contained configuration uses `primary-container` and `on-primary-container`. In forced colors the active shape uses `CanvasText` in both configurations, and a contained indicator uses a `Canvas` surface with a `GrayText` outline.
- The active shape loops through seven morphing shapes and rotates continuously. See [Loading indicator guidelines](https://m3.material.io/components/loading-indicator/guidelines).
- `loading-indicator.a11y.unknown-value`: Give the indicator an accessible name describing its process. Do not expose an unknown amount as a numeric value. See [Loading indicator accessibility](https://m3.material.io/components/loading-indicator/accessibility).
- Timing: do not show an indicator for waits under 200ms; for waits around 200ms–5s use a loading indicator; for work expected to exceed 5s prefer a progress indicator when progress can be reported. These are usage guidelines for the consuming feature.
- Placement: center the indicator in the relevant empty space or inside the control/region it describes, avoiding unrelated content; use larger sizes only in large or extra-large windows with sufficient space. The consuming layout owns placement and scaling.

## Project decisions

- The consumer owns responsive scaling within Material's 24 to 240 dp guidance. The active shape stays at the 38/48 ratio unless an explicit active-size override replaces it.
- The seven shape paths, their polygon coordinates, and the 4666 ms cycle are project implementation choices; the official guidance defines the sequence.
- `loading-indicator.motion.reduced`: Honor reduced motion by freezing the active shape while keeping the indicator visible.
- Pull-to-refresh is a Compose/platform pattern: the Web component does not implement the pull gesture or its threshold/keep-visible behavior. A Web feature that uses pull-to-refresh must also provide a non-gesture refresh action.

Current API details belong to the component source and the public [Loading indicator page](../../../apps/docs/components/loading-indicator.md).
