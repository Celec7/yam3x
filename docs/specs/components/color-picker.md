# Color picker: project extension guide

## Scope

A project extension for choosing a general-purpose sRGB color with optional alpha. It edits a color value independent of any theme, source-color, or palette API; applications compose it with theme controls or their own forms. Material 3 Expressive does not define a color picker; the closest Compose Material 3 composition is a `Surface` containing `Slider`, text fields, and icon buttons, and no direct analog exists. Apply the [shared foundations](../foundations.md).

## Design target

- Edit any sRGB color through the visual area, hue slider, alpha slider, and synchronized HEX/RGB/HSV fields. RGB and HSV are editing and display encodings; the bound value stays a CSS hex string.
- Keep the value usable everywhere a CSS color is accepted. Opaque mode uses `#rrggbb`; alpha mode uses `#rrggbbaa`.
- Leave presets and recent colors to the caller through the footer slot, and offer a screen eyedropper where the native overlay is available.
- Provide popover, inline, and modal dialog presentations. Opening a popover or dialog moves keyboard focus into it; Escape and explicit close actions return focus to the trigger; clicking outside a popover dismisses it without stealing focus. See [Dialog guidance](https://m3.material.io/components/dialogs/overview) and [Sliders](https://m3.material.io/components/sliders/overview).
- Preserve accessibility without color alone: the format selector is a connected Button Group with radio semantics and selection state; every channel input and slider has an accessible name.
- `color-picker.pointer.capture`: The saturation/value surface and gradient sliders capture the active pointer and update on release, so a drag that leaves the control, crosses into another display, or exits the window keeps tracking and commits the final position. See [Color roles](https://m3.material.io/styles/color/roles) and the [WAI-ARIA APG keyboard guidance](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/).
- The color itself is essential information: previews, the saturation/value area, and gradient sliders keep their rendered colors in Forced Colors Mode, while boundaries and controls still use system colors where possible.

### Value and formats

- `color-picker.model.alpha`: Opaque mode binds and emits lowercase `#rrggbb`; alpha mode binds and emits lowercase `#rrggbbaa`. Accepted input covers 3, 4, 6, and 8 digit hex, expanded and normalized. Invalid input is rejected and leaves the last valid value.
- `color-picker.value.achromatic`: Editing keeps HSV state separate from the quantized hex value. Moving through grayscale or black retains the previous hue and saturation so the picker does not jump axes. Hue wraps at 360 degrees; channels clamp to their ranges.
- `color-picker.value.alpha`: Alpha is stored as an 8-bit value internally. The slider uses 0–255 and exposes a percentage value text; the alpha field takes 0–100%.
- RGB fields use 0–255 integers; HSV fields use hue 0–360 and saturation/value 0–100 integers.

### Layouts and composition

- `color-picker.layout.popover`: `layout="popover"` is the default: a trigger shows a swatch and the current value, and opens an anchored non-modal dialog with a visible close control. `layout="inline"` renders the panel in place with no trigger. `layout="dialog"` opens a native modal `<dialog>` with a scrim and a visible close control.
- The format selector is a connected Button Group (`ButtonGroupSelection`), which Material 3 Expressive recommends for new compact-choice controls instead of classic segmented buttons. The component owns no theme options, HCT conversion, palette generation, presets, or persistence. Applications bind the footer slot for standard colors, recent colors, or actions, and connect the value to their own theme or form logic.

## Project decisions

- Default `alpha` is off so the default model stays a six-digit hex string; enabling alpha switches the canonical format to eight digits instead of varying digit count.
- The component does not ship a default palette or swatch picker. Applications that need standard colors provide their own tiers in the footer slot; a field edit, pad gesture, or eyedropper result emits a committed `change`.
- In right-to-left layouts, labels and layout mirror but color-space axes (hue, alpha, saturation, value) do not: they describe color data, not reading order.
- The saturation/value area is a pointer surface (`aria-hidden`) rather than a two-dimensional ARIA slider; every value remains reachable through the labeled hue/alpha sliders and the numeric channel fields.
- `color-picker.eyedropper.availability`: Screen picking uses the platform EyeDropper API. The control is hidden when the API is absent or when an Electron user agent is detected, because embedded webviews cannot present the overlay. An immediate AbortError or other failure shows a status message instead of failing silently. Picking a color replaces RGB channels, preserves current alpha, and user cancellation leaves the value unchanged.
- Native form support uses one hidden input plus form-reset restoration. The hidden input does not implement constraint validation.
- Dialog layout uses the native modal dialog element for focus containment, Escape, backdrop, and top-layer behavior. Popover layout reuses the shared floating overlay layer and copies inherited theme custom properties to its teleported surface.
