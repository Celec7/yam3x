<script setup lang="ts">
import ColorPickerAlphaExample from './demos/ColorPickerAlphaExample.vue'
import ColorPickerBasicExample from './demos/ColorPickerBasicExample.vue'
import ColorPickerLayoutsExample from './demos/ColorPickerLayoutsExample.vue'
</script>

# Color picker

`ColorPicker` chooses a general-purpose sRGB color with optional alpha, numeric formats, and an eyedropper when the platform provides one. It is a project extension: Material 3 Expressive does not define a color picker, and the closest Compose Material 3 composition is a `Surface` containing a slider, text fields, and icon buttons. It does not own theme variants, HCT palettes, or persistence; bind it to a theme source color or any other application value.

## Examples

### Basic

The default popover trigger shows a swatch and the canonical hex value. Editing a field or dragging the pad updates the bound six-digit color.

<div class="vp-raw yam3x-doc-demo-theme"><ColorPickerBasicExample /></div>

::: details View demo source

<<< ./demos/ColorPickerBasicExample.vue{vue}

:::

### Alpha and footer

`alpha` switches the model to eight-digit hex and adds an alpha slider and percentage field. The footer slot holds application-owned content such as standard color tiers; the component ships no built-in palette.

<div class="vp-raw yam3x-doc-demo-theme"><ColorPickerAlphaExample /></div>

::: details View demo source

<<< ./demos/ColorPickerAlphaExample.vue{vue}

:::

### Inline, dialog, and disabled

`layout="inline"` renders the panel in place. `layout="dialog"` opens a native modal dialog with the same panel. Disabling the component removes pointer and keyboard access to both layouts while leaving the value readable.

<div class="vp-raw yam3x-doc-demo-theme"><ColorPickerLayoutsExample /></div>

::: details View demo source

<<< ./demos/ColorPickerLayoutsExample.vue{vue}

:::

## Use in your app

After [installation](/guide/start/installation), import the copied component from your app. Use consumer paths such as `./components/yam3x/`; `@registry` paths in demo source are site-specific.

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { ColorPicker } from './components/yam3x/color-picker'

const accent = ref('#6750a4')
</script>

<template>
  <ColorPicker
    v-model="accent"
    label="Accent color"
  />
</template>
```

Applications that want standard presets place them in the footer slot; for a theme source color, keep `alpha` off and forward the committed value from `change`:

```vue
<ColorPicker v-model="source" :alpha="false" label="Theme source color" @change="updateTheme" />
```

## Behavior and accessibility

### Value formats

The default model is a lowercase `#rrggbb` string. With `alpha`, the model is always `#rrggbbaa`; input accepts 3, 4, 6, and 8 digit hex and normalizes it. Invalid text reverts to the last valid value. RGB fields use 0–255 integers; HSV fields use hue 0–360 and saturation/value 0–100. Moving through black or gray preserves the previous hue or saturation so the picker does not jump.

### Keyboard and focus

The saturation/value area is a pointer surface; every value is also editable through the labeled hue and alpha sliders and the HEX/RGB/HSV fields. The format selector is a connected Button Group with radio semantics: arrow keys move focus and Space or Enter selects the format. Sliders use native range inputs with arrow keys, Page Up/Down, Home, and End. During pointer drags, the value area and sliders capture the pointer so tracking continues outside the control or browser window and commits the release position. Fields submit on Enter or blur and revert on Escape. Opening a popover or dialog moves focus into it; Escape or the close control returns focus to the trigger. Clicking outside a popover closes it without moving focus away from the clicked element. In right-to-left layouts the interface mirrors, but hue, alpha, saturation, and value axes keep their left-to-right direction.

### Screen color picking

The eyedropper uses the platform EyeDropper API and is hidden when the API is absent or when an Electron embed (such as a built-in editor browser) is detected. If the native picker fails immediately, the panel shows a status message suggesting a full browser tab instead of failing silently. Picking a color replaces RGB channels, preserves the current alpha, and cancelling leaves the value unchanged.

### Forms, adaptation, and composition

With `name`, the component submits one hidden input and restores its initial value on native form reset. The connected format group exposes selection with both a tonal container and radio state (`aria-checked`), so selection does not rely on color alone. At narrow widths the popover and dialog stay inside the viewport, the panel reflows, and it scrolls if needed. In Forced Colors Mode, the color preview and gradients keep their rendered color because the color itself is the content; application content in the footer is application-owned.

## API

### Exports

| Export        | Kind      | Description                                                       |
| ------------- | --------- | ----------------------------------------------------------------- |
| `ColorPicker` | Component | General-purpose color picker with three layouts.                  |
| types         | Type      | `ColorPickerLayout`, `ColorPickerFormat`, `HsvColor`, `RgbColor`. |

### Props and models

| Prop           | Type                                | Default                | Use                                                        |
| -------------- | ----------------------------------- | ---------------------- | ---------------------------------------------------------- |
| `v-model`      | `string`                            | `'#000000'`            | Canonical hex value; length follows `alpha`.               |
| `layout`       | `'popover' \| 'inline' \| 'dialog'` | `'popover'`            | Presentation and focus behavior.                           |
| `alpha`        | `boolean`                           | `false`                | Adds alpha editing and an eight-digit hex model.           |
| `label`        | `string`                            | Localized title        | Accessible name for the trigger, dialog, and inline group. |
| `disabled`     | `boolean`                           | `false`                | Blocks interaction and disables form submission.           |
| `name`         | `string`                            | —                      | Hidden input name for native form submission.              |
| `form`         | `string`                            | —                      | Associates the hidden input with a form by id.             |
| `id`           | `string`                            | Generated              | Trigger id, or the inline root id.                         |
| `locale`       | `string`                            | Provider, then `en-US` | Language for built-in labels.                              |
| `v-model:open` | `boolean`                           | `false`                | Open state for `popover` and `dialog`.                     |

### Events

| Event    | Payload  | Use                                              |
| -------- | -------- | ------------------------------------------------ |
| `change` | `string` | Fired after a drag, committed field, or eyedrop. |
| `open`   | —        | Popover or dialog opened.                        |
| `close`  | —        | Popover or dialog closed.                        |

### Slots

| Slot     | Use                                                                           |
| -------- | ----------------------------------------------------------------------------- |
| `footer` | Application-owned content below fields, such as standard swatches or actions. |

### Methods

`ColorPicker` exposes no instance methods. Use `v-model:open` to control visibility.

## Styling

`ColorPicker` exposes no public component-specific CSS custom properties. It consumes semantic `--md-sys-color-*`, shape, typescale, elevation, and motion tokens at its theme root; change those to align it with the surrounding surface. The saturation/value area and gradient rails are color content and intentionally ignore Forced Colors overrides.

## Material references

[Color roles](https://m3.material.io/styles/color/roles) · [Color system](https://m3.material.io/styles/color/overview) · [Sliders](https://m3.material.io/components/sliders/overview) · [Sliders accessibility](https://m3.material.io/components/sliders/accessibility) · [Dialogs](https://m3.material.io/components/dialogs/overview) · [WAI-ARIA keyboard interface](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/)
