# Form fields: project design guide

## Scope

This project wrapper applies Material 3 Expressive text-field presentation to native single-line and multi-line controls. The official June 2026 Expressive update is the visual target; baseline geometry is not used.

## Design target

- `form-field.geometry.anatomy`: Use the Expressive filled or outlined treatment and the relationships among input, label, icons, supporting text, and optional counter shown in [Text field guidelines](https://m3.material.io/components/text-fields/guidelines) and [specifications](https://m3.material.io/components/text-fields/specs). Expressive geometry uses a 16dp corner radius, 16dp horizontal padding and supporting-text inset, 2dp supporting-text top spacing, and a 12dp supporting-text line height. Filled fields use the surface-container role with no active indicator; outlined fields place the floating label inside the container like filled fields; labels use on-surface-variant rather than primary.
- `form-field.geometry.focus-indicator`: Outlined fields use a 1dp enabled outline and a 3dp focused outline; filled fields have no active indicator and rely on the container fill and label/input state. Focus changes the stroke without moving the label or content. See [Text field specifications](https://m3.material.io/components/text-fields/specs).
- `form-field.geometry.label-placement`: In the Expressive outlined treatment, the floating label uses the same inside-container placement as filled fields; there is no baseline outline notch or fill behind the label. See the outlined anatomy in [Text field specifications](https://m3.material.io/components/text-fields/specs).
- `form-field.color.hover`: Show the hover state with the specified on-surface label and state layer. Keep the error state treatment distinct. See [Text field specifications](https://m3.material.io/components/text-fields/specs).
- `form-field.color.error`: Keep input text and supporting text in their specified error-state roles; error hover changes the outline, label, and trailing icon while retaining the base error color for supporting text. Do not rely on color alone to convey validation. See [Text field specifications](https://m3.material.io/components/text-fields/specs).
- `form-field.color.contrast`: Distinguish enabled, focused, error, disabled, and read-only states using the color roles and state treatment in [Text field specifications](https://m3.material.io/components/text-fields/specs).
- `form-field.a11y.label`: Associate the visible label and any supporting or error text with the input. Keep instructions and errors available to keyboard and assistive-technology users. See [Text field accessibility](https://m3.material.io/components/text-fields/accessibility).
- Preserve the documented field geometry and 56dp target size. A multi-line field keeps the same hierarchy while allowing its value to occupy multiple lines. See [Text field specifications](https://m3.material.io/components/text-fields/specs).
- Use filled text fields by default and only use outlined fields when the filled container has low contrast. Use one variant per form.

## Project decisions

The choices below are project-defined; the wrapper owns text-field presentation, while parsing, validation, and submission belong to the composed control.

- The outlined 1dp enabled / 3dp focused stroke is retained as a project decision because the official Expressive token module values are not published on the page; filled fields have no active indicator.
- `hideSubscript` modes (`auto` hides supporting text and removes it from the description; `always` keeps it visually hidden but available to assistive technology) and `floatLabel` modes are project extensions. The default `hideSubscript="never"` preserves Material's guidance that supporting text stays visible.
- Counter, prefix/suffix, icon, and label slots, the 270px default width, and the 56px default container are project API extensions; density may reduce the height to 48px.

- Specialized controls keep their own keyboard and accessibility behavior when composed inside the wrapper.
- Density may reduce the 56px default container, but the target stays at least 48px. Use 270px as the default field width when the layout does not supply one.
- Error hover blends the current error role with on-surface so the state adapts to generated themes; supporting text retains the base error role.
