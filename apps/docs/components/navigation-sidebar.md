<script setup lang="ts">
import NavigationSidebarBasicExample from './demos/NavigationSidebarBasicExample.vue'
import NavigationSidebarExample from './demos/NavigationSidebarExample.vue'
</script>

# Navigation sidebar

`NavigationSidebar` is a project-defined desktop navigation extension, not an official Material component. It extends the Material 3 Expressive navigation rail to grouped, hierarchical application shells such as administration panels. The closest implementation references are Compose Material 3 `WideNavigationRail` and `ModalWideNavigationRail`; Material defines no standalone hierarchical sidebar.

Use it when a desktop shell needs persistent navigation with sections, nested destinations, a header and footer, a collapsed rail, and a compact modal overlay. For a flat set of top-level destinations, use [Navigation rail](/components/navigation-rail). For legacy drawer screens, use [Navigation drawer](/components/navigation-drawer). Workspace tabs, command palettes, search filtering, shell layout, and persistence remain application compositions.

## Examples

### Basic

The sidebar expands its current branch automatically, marks the current destination, shows a badge on Approvals, disables Archive, and scrolls its navigation independently. The header is omitted here so the static expanded presentation focuses on the destination tree.

<div class="vp-raw yam3x-doc-demo-theme"><NavigationSidebarBasicExample /></div>

::: details View demo source

<<< ./demos/NavigationSidebarBasicExample.vue{vue}

:::

### Adaptive presentations, overlay, and slots

The interactive demo changes the sidebar mode and the width of its containing shell block. `auto` resolves to an expanded sidebar at 900 px, a collapsed rail at 720 px, and a modal overlay at 520 px. It also demonstrates grouped sections, nested branches, the header and footer slots, icon and selected-icon slots, disabled destinations, an external overlay trigger, and the event log. Resizing the shell does not discard a manual desktop collapse choice.

<div class="vp-raw yam3x-doc-demo-theme"><NavigationSidebarExample /></div>

::: details View demo source

<<< ./demos/NavigationSidebarExample.vue{vue}

:::

## Use in your app

After [installation](/guide/start/installation), import the copied component from your app. Use consumer paths such as `./components/yam3x/`; `@registry` paths in demo source are site-specific.

```vue
<script setup lang="ts">
import { ref } from 'vue'
import {
  NavigationSidebar,
  type NavigationSidebarItem,
} from './components/yam3x/navigation-sidebar'
import { Icon } from './components/yam3x/icon'

const current = ref('traffic')
const items: NavigationSidebarItem[] = [
  {
    type: 'section',
    value: 'workspace',
    label: 'Workspace',
    items: [
      { value: 'overview', label: 'Overview', href: '/overview' },
      {
        value: 'reports',
        label: 'Reports',
        children: [
          { value: 'traffic', label: 'Traffic', href: '/reports/traffic' },
          { value: 'retention', label: 'Retention', href: '/reports/retention' },
        ],
      },
    ],
  },
  {
    value: 'approvals',
    label: 'Approvals',
    href: '/approvals',
    badge: 12,
    badgeLabel: '12 pending approvals',
  },
]
</script>

<template>
  <NavigationSidebar
    v-model="current"
    label="Admin navigation"
    :items="items"
    divider
  >
    <template #icon="{ item }"><Icon :name="item.value" /></template>
    <template #selected-icon="{ item }">
      <Icon
        :name="item.value"
        filled
      />
    </template>
  </NavigationSidebar>
</template>
```

`:items` owns the destination tree, sections, links, badges, and disabled state. `v-model` owns the current destination. Leaf destinations remain native anchors; branches are disclosure buttons that contain no link target. The component owns built-in header controls, branch expansion behavior when its expansion model is unbound, the overlay layer and scroll lock, and branch popup coordination.

::: details Adaptive mode, an external trigger, and controlled state

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { Button } from './components/yam3x/button'
import {
  NavigationSidebar,
  type NavigationSidebarItem,
} from './components/yam3x/navigation-sidebar'

const current = ref('inbox')
const collapsed = ref<boolean | undefined>(undefined)
const open = ref(false)
const items: NavigationSidebarItem[] = [
  { value: 'inbox', label: 'Inbox', href: '/inbox' },
  { value: 'settings', label: 'Settings', href: '/settings' },
]
</script>

<template>
  <Button
    type="button"
    :aria-expanded="open"
    @click="open = !open"
  >
    Navigation
  </Button>
  <NavigationSidebar
    v-model="current"
    v-model:collapsed="collapsed"
    v-model:open="open"
    mode="auto"
    label="Admin navigation"
    :items="items"
  />
</template>
```

Place the sidebar inside the layout block whose width is the available application width. In `auto` mode it measures that block: below 600 px it uses the compact overlay, from 600 to 839 px the collapsed rail, and from 840 px the expanded sidebar; before measurement it renders as a closed compact overlay. The overlay scrim and panel are anchored to that layout block's bounds rather than the viewport. Bind `open` to an application trigger; an unbound overlay starts closed. Set `collapsed` to `undefined` to return a manual expand or collapse choice to the `mode` policy. `open` and `collapsed` stay independent, so changing width does not discard the desktop choice.

:::

## Behavior and accessibility

### Selection and events

- A leaf destination is a native link and uses `aria-current="page"` while its value matches `v-model`. A missing or non-leaf model value leaves no destination selected.
- Selecting a leaf first dispatches a cancellable `beforeinput`, then updates the model, then emits `input`, `change`, and `navigate` in that order. Call `preventDefault()` on `beforeinput` to block the selection; call it on the `navigate` event to cancel native link navigation while keeping the selection flow and overlay dismissal.
- Normal modified clicks (`metaKey`, `ctrlKey`, `shiftKey`, `altKey`) preserve the link's native new-tab or download behavior and do not change the model. `target`, `rel`, and `download` are forwarded while the leaf is enabled.
- A branch row changes only its expansion state. Its `aria-expanded` and `aria-controls` describe the nested list. When expansion is unbound, a newly current destination expands its ancestor branches; binding `expandedKeys` / `v-model:expanded-keys` gives expansion ownership to the application and stops automatic changes.
- A disabled destination or branch blocks activation and disables every descendant of a disabled branch. `disabledInteractive` keeps a blocked control in the Tab order for discovery while still preventing activation.
- Only one selection indicator is shown. It stays on the current leaf while visible, or moves to the deepest visible ancestor branch when the leaf is collapsed or the rail is collapsed. Current-path ancestors use the On Surface content role without an indicator; open branches do not receive a filled container.
- A visible badge is exposed as an accessible description from `badgeLabel` when provided, otherwise from its abbreviated text. Collapsed branch Menu items preserve explicit `ariaLabel`, badge descriptions, and the current page's `aria-current="page"` state.

### Keyboard and focus

- All visible destinations stay in the native Tab sequence. Arrow Down and Arrow Up move through visible controls with wrapping; Home and End move to the first and last. Character keys perform prefix type-ahead with a 700 ms reset.
- Space activates a focused link without scrolling the page. Enter follows native link behavior and Space activates a branch button.
- Arrow Right expands a collapsed branch in LTR; Arrow Left collapses an expanded branch or moves focus to its parent branch. Both directions mirror in RTL.
- In the collapsed rail, a branch is a Menu trigger. Its popup uses the existing Menu surface and keyboard model, including nested submenus, Escape dismissal, and focus return to the branch.
- Collapsing a branch while focus is inside it moves focus to that branch row. Switching between expanded and collapsed desktop presentations while focus is on a branch row or nested destination moves focus to the corresponding visible top-level branch control or the built-in toggle.
- In the compact overlay, opening moves focus to the current destination, otherwise the first enabled leaf, then the first control, toggle, or panel. The surface is a labeled `dialog` with `aria-modal="true"`; Tab stays inside it, page scrolling is locked, and Escape, scrim activation, the built-in close button, or selecting a destination closes it and restores focus to the invoking control when one exists.

### Adaptive presentations and overlay

- `expanded` shows the full 280 px default sidebar within the 220–360 px range. `collapsed` shows the 96 px rail with icons above labels; section titles are visually hidden but remain the section group's accessible name. `overlay` shows the sidebar as a modal panel at the available-width-capped size.
- `auto` chooses the overlay below 600 px, the collapsed rail from 600 to 839 px, and the expanded sidebar at 840 px and above using the containing layout block width. A manually set `collapsed` boolean overrides that choice until it is reset to `undefined`.
- The overlay surface uses `surface-container`, elevation level 2, and the large corner on its exposed inline edge, while persistent surfaces use `surface`, no elevation, and an optional inline-end divider. The scrim uses the shared 32% overlay scrim opacity.
- Explicit `mode` values remain fixed regardless of width: `overlay` stays modal, `collapsed` stays a rail, and `expanded` stays expanded. With `mode="auto"` before mount or server rendering, the component resolves to a closed compact overlay.
- Width on the overlay is capped at `min(width, 360px, available width - 48px)` so the scrim remains a dismissal target. The scrim and panel stay within the measured layout block's bounds instead of spanning the viewport. There are no built-in resizable panes or persistence.

### State ownership

- `items`, `modelValue`, and any bound `collapsed`, `open`, or `expandedKeys` values belong to the application. The component does not store them in storage or cookies.
- The component owns transient focus management, the modal overlay layer, page scroll locking, header control labels, and branch popup placement. Routing, focus in newly rendered page content, workspace tabs, command palettes, search filtering, and layout resizing remain application responsibilities.
- Use a [Breadcrumb](/components/breadcrumb) in the surrounding shell when the compact overlay or collapsed branch popup hides the full destination path.

## API

Built-in action labels inherit [LocaleProvider](/components/localization)'s `actions` namespace. Explicit `expandLabel`, `collapseLabel`, `closeLabel`, or `locale` values take precedence; without a provider, the locale defaults to `en-US`.

### Exports

| Export                                                                                                                                                              | Kind      | Use                                                    |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ------------------------------------------------------ |
| `NavigationSidebar`                                                                                                                                                 | Component | Desktop grouped and hierarchical navigation extension. |
| `NavigationSidebarItem`, `NavigationSidebarDestination`, `NavigationSidebarBranch`, `NavigationSidebarSection`, `NavigationSidebarDivider`, `NavigationSidebarMode` | Type      | Recursive item schema and mode values.                 |

### Props and models

| Prop and model                               | Type                                               | Default                | Use                                                                          |
| -------------------------------------------- | -------------------------------------------------- | ---------------------- | ---------------------------------------------------------------------------- |
| `items`                                      | `NavigationSidebarItem[]`                          | Required               | Recursive destination tree in display order.                                 |
| `label`                                      | `string`                                           | Required               | Accessible name of the navigation landmark and overlay dialog.               |
| `modelValue` / `v-model`                     | `string`                                           | `''`                   | Current leaf destination value.                                              |
| `mode`                                       | `'auto' \| 'expanded' \| 'collapsed' \| 'overlay'` | `'auto'`               | Presentation policy; `auto` measures the containing layout block.            |
| `width`                                      | `string`                                           | `'280px'`              | Expanded width; persistent widths clamp to 220–360 px.                       |
| `divider`                                    | `boolean`                                          | `false`                | Adds a persistent inline-end outline-variant divider.                        |
| `collapsed` / `v-model:collapsed`            | `boolean \| undefined`                             | `undefined`            | Desktop collapse override; reset to `undefined` to follow `mode`.            |
| `open` / `v-model:open`                      | `boolean \| undefined`                             | `undefined`            | Compact overlay visibility; unbound form starts closed.                      |
| `expandedKeys` / `v-model:expanded-keys`     | `string[] \| undefined`                            | `undefined`            | Controlled branch expansion; leave unbound for automatic ancestor expansion. |
| `showToggle`                                 | `boolean`                                          | `true`                 | Shows the built-in desktop expand or collapse button in the header.          |
| `showClose`                                  | `boolean`                                          | `true`                 | Shows the built-in overlay close button in the header.                       |
| `expandLabel`, `collapseLabel`, `closeLabel` | `string`                                           | Localized action text  | Overrides accessible names of built-in controls.                             |
| `locale`                                     | `string`                                           | Provider, then `en-US` | Language for built-in interface action text.                                 |

### Item schema

Values must be unique across leaves, branches, sections, and dividers.

| Variant                                      | Fields                                                                                                                                                | Rules                                                                                                    |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Destination (`NavigationSidebarDestination`) | `type?: 'item'`, `value`, `label`, `href`, `ariaLabel?`, `disabled?`, `disabledInteractive?`, `badge?`, `badgeLabel?`, `target?`, `rel?`, `download?` | `href` is required; leaves render native anchors. Badge text longer than four characters is abbreviated. |
| Branch (`NavigationSidebarBranch`)           | `type?: 'branch'`, `value`, `label`, `children: NavigationSidebarItem[]`, `ariaLabel?`, `disabled?`, `disabledInteractive?`, `badge?`, `badgeLabel?`  | `children` must contain at least one item; branches cannot have `href`.                                  |
| Section (`NavigationSidebarSection`)         | `type: 'section'`, `value`, `label`, `items: NavigationSidebarItem[]`                                                                                 | Renders a named group with Title Small label; the label is visually hidden in the collapsed rail.        |
| Divider (`NavigationSidebarDivider`)         | `type: 'divider'`, `value`                                                                                                                            | Renders a horizontal divider; no label or children.                                                      |

### Events

| Event                                                                         | Payload                                                   | Use                                                       |
| ----------------------------------------------------------------------------- | --------------------------------------------------------- | --------------------------------------------------------- |
| `beforeinput`                                                                 | `(item, event)`                                           | Cancellable before the current destination changes.       |
| `input`                                                                       | `(item, event)`                                           | Current destination model has changed.                    |
| `change`                                                                      | `(item, event)`                                           | Selection change completed.                               |
| `navigate`                                                                    | `(item: NavigationSidebarDestination, event: MouseEvent)` | A leaf was activated; cancel the native click or keep it. |
| `toggle`                                                                      | `(item: NavigationSidebarBranch, expanded: boolean)`      | A branch disclosure changed through user interaction.     |
| `update:modelValue`, `update:collapsed`, `update:open`, `update:expandedKeys` | New model value                                           | Standard Vue `v-model` updates for the bound models.      |

### Slots

| Slot            | Scope                                                               | Use                                                                                                              |
| --------------- | ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `header`        | `{ expanded: boolean; collapsed: boolean; overlay: boolean }`       | Product or workspace identity beside the built-in control. The three flags are mutually exclusive presentations. |
| `footer`        | `{ expanded: boolean; collapsed: boolean; overlay: boolean }`       | Account or utility content fixed below the scrolling navigation region.                                          |
| `icon`          | `{ item: NavigationSidebarItem; selected: boolean; depth: number }` | Destination icon. Selected is true when the item carries the selection indicator.                                |
| `selected-icon` | `{ item: NavigationSidebarItem; depth: number }`                    | Replaces the icon while the item carries the selection indicator.                                                |
| `badge`         | `{ item: NavigationSidebarItem; selected: boolean; text: string }`  | Replaces badge text; the default text is abbreviated to four characters or less.                                 |

### Methods

`NavigationSidebar` exposes no methods. Use the bound models, the header controls, and the events to control presentation and state.

## Styling

The sidebar has no public project CSS custom properties. `width` controls the expanded width; `divider` toggles the persistent edge divider. The component maps System roles internally: persistent surfaces use `surface`, the overlay uses `surface-container`, the indicator uses `secondary-container` and `on-secondary-container`, inactive content uses `on-surface-variant`, current-path ancestors use `on-surface`, dividers use `outline-variant`, badges use `error` and `on-error`, and the scrim uses the shared overlay scrim opacity. State layers, focus rings, density, type roles, shape roles, elevation, and motion use shared foundation tokens. Header and footer spacing uses the System spacing tokens `Space 200` (16 px) for block padding and expanded inline padding and `Space 250` (20 px) for the collapsed rail inline padding; the scrolling navigation region uses a thin scrollbar with a translucent `on-surface-variant` thumb over a transparent track in light and dark themes, without native scrollbar buttons on WebKit/Blink and with an inset rounded thumb.

Header and footer slot content is application-owned; style it directly. Use `Icon` inside the `icon` and `selected-icon` slots (with `filled` for selected icons) and keep labels wrapping rather than truncating. The component uses the existing [Menu](/components/menu) surface and keyboard model for collapsed branch popups.

## Material references

[Navigation rail overview](https://m3.material.io/components/navigation-rail/overview) · [guidelines](https://m3.material.io/components/navigation-rail/guidelines) · [specs](https://m3.material.io/components/navigation-rail/specs) · [accessibility](https://m3.material.io/components/navigation-rail/accessibility)
