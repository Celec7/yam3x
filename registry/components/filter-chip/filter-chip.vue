<script setup lang="ts">
import { useComponentLocale } from '../localization/context'
import { computed, useAttrs } from 'vue'
import { vRipple } from '../_shared/ripple'
import Icon from '../icon/icon.vue'

defineOptions({ inheritAttrs: false })
const props = withDefaults(
  defineProps<{
    locale?: string
    disabled?: boolean
    variant?: 'outlined' | 'elevated'
    selectionIndicator?: boolean
    trailingActionLabel?: string
  }>(),
  {
    disabled: false,
    variant: 'outlined',
    selectionIndicator: true,
    trailingActionLabel: undefined,
  },
)
const selected = defineModel<boolean>('selected', { default: false })
const emit = defineEmits<{ action: [event: MouseEvent] }>()
const { messages: actionMessages } = useComponentLocale(
  'actions',
  () => props.locale,
  () => ({ moreActions: props.trailingActionLabel }),
)

const attrs = useAttrs()
const isRadio = computed(() => attrs.role === 'radio')
</script>

<template>
  <span
    class="yam3x-filter-chip-shell"
    :hidden="attrs.hidden === undefined ? undefined : true"
    :class="[
      `yam3x-filter-chip-shell--${variant}`,
      {
        'yam3x-filter-chip-shell--with-action': Boolean($slots['trailing-action']),
        'yam3x-filter-chip-shell--selected': selected,
      },
    ]"
  >
    <button
      v-ripple
      v-bind="attrs"
      type="button"
      class="yam3x-filter-chip yam3x-state-layer yam3x-touch-target"
      :class="[
        `yam3x-filter-chip--${variant}`,
        {
          'yam3x-filter-chip--selected': selected,
          'yam3x-filter-chip--has-leading':
            (selected && selectionIndicator) || Boolean($slots.icon),
        },
        { 'yam3x-filter-chip--hide-selection': !selectionIndicator },
      ]"
      :aria-pressed="isRadio || attrs.role === 'gridcell' ? undefined : selected"
      :aria-checked="isRadio ? selected : undefined"
      :disabled="disabled"
      @click="selected = !selected"
    >
      <span
        class="yam3x-filter-chip__leading"
        aria-hidden="true"
      >
        <span
          v-if="$slots.icon"
          class="yam3x-filter-chip__icon"
          ><slot name="icon"
        /></span>
        <Icon
          class="yam3x-filter-chip__check"
          name="check"
        />
      </span>
      <span class="yam3x-filter-chip__label"><slot /></span>
    </button>
    <button
      v-if="$slots['trailing-action']"
      v-ripple
      type="button"
      class="yam3x-filter-chip__action yam3x-state-layer yam3x-touch-target"
      :aria-label="actionMessages.moreActions"
      :disabled="disabled"
      @click.stop="emit('action', $event)"
    >
      <slot name="trailing-action" />
    </button>
  </span>
</template>

<style scoped>
.yam3x-filter-chip-shell[hidden] {
  display: none;
}
.yam3x-filter-chip-shell {
  --_yam3x-filter-chip-height: calc(32px * var(--md-sys-density-container-scale, 1));
  --_yam3x-filter-chip-spacing-scale: var(--md-sys-density-spacing-scale, 1);
  --_yam3x-filter-chip-gap: var(
    --md-sys-spacing-4,
    calc(4px * var(--md-sys-density-spacing-scale, 1))
  );
  --_yam3x-filter-chip-padding: var(
    --md-sys-spacing-16,
    calc(16px * var(--md-sys-density-spacing-scale, 1))
  );
  --_yam3x-filter-chip-icon-padding: var(
    --md-sys-spacing-4,
    calc(4px * var(--md-sys-density-spacing-scale, 1))
  );
  --_yam3x-filter-chip-font: var(--md-sys-typescale-label-large-font);
  --_yam3x-filter-chip-shape: var(--md-sys-shape-corner-medium);
  --_yam3x-filter-chip-selected-shape: var(--md-sys-shape-corner-full);
  --_yam3x-filter-chip-outline: var(--md-sys-color-outline);
  --_yam3x-filter-chip-label: var(--md-sys-color-on-surface-variant);
  --_yam3x-filter-chip-selected-container: var(--md-sys-color-secondary-container);
  --_yam3x-filter-chip-selected-label: var(--md-sys-color-on-secondary-container);
  --_yam3x-filter-chip-leading-icon: var(--md-sys-color-on-surface-variant);
  --_yam3x-filter-chip-selected-icon: var(--md-sys-color-on-secondary-container);
  --_yam3x-filter-chip-elevated-container: var(--md-sys-color-surface-container-low);
  --_yam3x-filter-chip-elevation: var(--md-sys-elevation-level1);
  --_yam3x-filter-chip-hover-elevation: var(--md-sys-elevation-level2);
  --_yam3x-filter-chip-motion: var(--md-sys-motion-spring-fast-effects);
  --_yam3x-filter-chip-focus-indicator: var(--md-sys-color-secondary);
  --_yam3x-filter-chip-icon-size: 18px;
  --yam3x-icon-size: var(--_yam3x-filter-chip-icon-size);
  --_yam3x-filter-chip-min-width: 48px;
  --_yam3x-filter-chip-max-width: min(100%, 280px);
  --_yam3x-filter-chip-hidden-icon-offset: calc(
    0px - var(--_yam3x-filter-chip-icon-size) - var(--_yam3x-filter-chip-gap)
  );
  --_yam3x-filter-chip-disabled-outline: color-mix(
    in srgb,
    var(--md-sys-color-on-surface) 10%,
    transparent
  );
  --_yam3x-filter-chip-disabled-container: color-mix(
    in srgb,
    var(--md-sys-color-on-surface) 10%,
    transparent
  );
  --_yam3x-filter-chip-disabled-label: color-mix(
    in srgb,
    var(--md-sys-color-on-surface) 38%,
    transparent
  );
  --_yam3x-filter-chip-state-layer: var(--_yam3x-filter-chip-label);
  --_yam3x-filter-chip-trailing-action-color: var(--_yam3x-filter-chip-label);
  --_yam3x-filter-chip-trailing-action-size: 48px;
  display: inline-flex;
  position: relative;
  box-sizing: border-box;
  min-width: var(--_yam3x-filter-chip-min-width);
  max-width: 100%;
  height: var(--_yam3x-filter-chip-height);
  margin-block: max(
    0px,
    calc((var(--md-sys-touch-target-size, 48px) - var(--_yam3x-filter-chip-height)) / 2)
  );
  align-items: stretch;
  border: 1px solid var(--_yam3x-filter-chip-outline);
  border-radius: var(--_yam3x-filter-chip-shape);
  background: transparent;
  color: var(--_yam3x-filter-chip-label);
  transition:
    border-radius var(--_yam3x-filter-chip-motion),
    background-color var(--_yam3x-filter-chip-motion),
    border-color var(--_yam3x-filter-chip-motion),
    color var(--_yam3x-filter-chip-motion),
    box-shadow var(--_yam3x-filter-chip-motion);
}
.yam3x-filter-chip-shell--with-action {
  min-width: 88px;
}
.yam3x-filter-chip-shell--selected {
  --_yam3x-filter-chip-trailing-action-color: var(--_yam3x-filter-chip-selected-label);
  border-color: transparent;
  border-radius: var(--_yam3x-filter-chip-selected-shape);
  background: var(--_yam3x-filter-chip-selected-container);
  color: var(--_yam3x-filter-chip-selected-label);
}
.yam3x-filter-chip-shell--elevated {
  border-color: transparent;
  background: var(--_yam3x-filter-chip-elevated-container);
  box-shadow: var(--_yam3x-filter-chip-elevation);
}
.yam3x-filter-chip-shell--elevated.yam3x-filter-chip-shell--selected {
  background: var(--_yam3x-filter-chip-selected-container);
}
.yam3x-filter-chip[hidden] {
  display: none;
}
.yam3x-filter-chip {
  --yam3x-control-height: var(--_yam3x-filter-chip-height);
  --yam3x-state-layer-color: var(--_yam3x-filter-chip-state-layer);
  --yam3x-ripple-color: var(--_yam3x-filter-chip-state-layer);
  display: inline-flex;
  flex: 1 1 auto;
  align-items: center;
  min-width: 48px;
  max-width: var(--_yam3x-filter-chip-max-width);
  gap: var(--_yam3x-filter-chip-gap);
  margin-block: 0;
  padding-inline: var(--_yam3x-filter-chip-padding);
  border: 0;
  border-radius: inherit;
  background: transparent;
  color: inherit;
  cursor: pointer;
  font: var(--_yam3x-filter-chip-font);
  transition:
    padding-inline-start var(--_yam3x-filter-chip-motion),
    background-color var(--_yam3x-filter-chip-motion),
    color var(--_yam3x-filter-chip-motion);
}
.yam3x-filter-chip--has-leading {
  padding-inline-start: var(--_yam3x-filter-chip-icon-padding);
}
.yam3x-filter-chip--selected {
  --_yam3x-filter-chip-state-layer: var(--_yam3x-filter-chip-selected-label);
  color: var(--_yam3x-filter-chip-selected-label);
}
.yam3x-filter-chip-shell--with-action .yam3x-filter-chip {
  padding-inline-end: var(--_yam3x-filter-chip-icon-padding);
}
.yam3x-filter-chip__action {
  --yam3x-control-height: var(--_yam3x-filter-chip-height);
  --yam3x-state-layer-color: var(--_yam3x-filter-chip-trailing-action-color);
  --yam3x-ripple-color: var(--_yam3x-filter-chip-trailing-action-color);
  display: inline-grid;
  width: var(--_yam3x-filter-chip-trailing-action-size);
  min-width: var(--_yam3x-filter-chip-trailing-action-size);
  height: 100%;
  min-height: 0;
  flex: none;
  place-items: center;
  margin-block: 0;
  padding: 0;
  border: 0;
  border-radius: inherit;
  background: transparent;
  color: inherit;
  cursor: pointer;
}
.yam3x-filter-chip__action:disabled {
  color: var(--_yam3x-filter-chip-disabled-label);
  cursor: not-allowed;
}
.yam3x-filter-chip-shell:has(.yam3x-filter-chip:disabled) {
  border-color: var(--_yam3x-filter-chip-disabled-outline);
  background: transparent;
  color: var(--_yam3x-filter-chip-disabled-label);
  box-shadow: none;
}
.yam3x-filter-chip-shell--selected:has(.yam3x-filter-chip:disabled) {
  border-color: transparent;
  background: var(--_yam3x-filter-chip-disabled-container);
}
.yam3x-filter-chip-shell--elevated:has(.yam3x-filter-chip:disabled) {
  border-color: transparent;
  background: var(--_yam3x-filter-chip-disabled-container);
}
.yam3x-filter-chip--elevated {
  border-color: transparent;
  background: transparent;
  box-shadow: none;
}
.yam3x-filter-chip--elevated.yam3x-filter-chip--selected {
  background: transparent;
}
@media (hover: hover) and (pointer: fine) {
  .yam3x-filter-chip-shell--elevated:has(.yam3x-filter-chip:hover:not(:disabled)) {
    box-shadow: var(--_yam3x-filter-chip-hover-elevation);
  }
}
.yam3x-filter-chip.yam3x-state-layer:focus-visible {
  outline: 3px solid var(--_yam3x-filter-chip-focus-indicator);
  outline-offset: 2px;
}
.yam3x-filter-chip__leading {
  position: relative;
  z-index: 2;
  display: inline-grid;
  width: var(--_yam3x-filter-chip-icon-size);
  height: var(--_yam3x-filter-chip-icon-size);
  flex: none;
  place-items: center;
  margin-inline-start: var(--_yam3x-filter-chip-hidden-icon-offset);
  transition: margin-inline-start var(--_yam3x-filter-chip-motion);
}
.yam3x-filter-chip__label {
  position: relative;
  z-index: 10;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.yam3x-filter-chip--has-leading .yam3x-filter-chip__leading {
  margin-inline-start: 0;
}
.yam3x-filter-chip__icon,
.yam3x-filter-chip__check {
  grid-area: 1 / 1;
}
.yam3x-filter-chip__icon {
  width: var(--_yam3x-filter-chip-icon-size);
  height: var(--_yam3x-filter-chip-icon-size);
  color: var(--_yam3x-filter-chip-leading-icon);
}
.yam3x-filter-chip--selected .yam3x-filter-chip__icon {
  color: var(--_yam3x-filter-chip-selected-icon);
}
.yam3x-filter-chip__icon {
  display: grid;
  place-items: center;
  opacity: 1;
  transition: opacity var(--_yam3x-filter-chip-motion);
}
.yam3x-filter-chip__icon > :deep(svg) {
  width: 100%;
  height: 100%;
}
.yam3x-filter-chip__action > :deep(svg) {
  width: var(--_yam3x-filter-chip-icon-size);
  height: var(--_yam3x-filter-chip-icon-size);
}
.yam3x-filter-chip__check {
  opacity: 0;
  transform: scale(0.6);
  transition:
    opacity var(--_yam3x-filter-chip-motion),
    transform var(--_yam3x-filter-chip-motion);
}
.yam3x-filter-chip--selected .yam3x-filter-chip__icon {
  opacity: 0;
}
.yam3x-filter-chip--selected .yam3x-filter-chip__check {
  opacity: 1;
  transform: scale(1);
}
.yam3x-filter-chip--hide-selection .yam3x-filter-chip__check {
  display: none;
}
.yam3x-filter-chip--hide-selection.yam3x-filter-chip--selected .yam3x-filter-chip__icon {
  opacity: 1;
}
.yam3x-filter-chip:disabled {
  cursor: not-allowed;
  color: var(--_yam3x-filter-chip-disabled-label);
}
.yam3x-filter-chip:disabled .yam3x-filter-chip__icon {
  color: var(--_yam3x-filter-chip-disabled-label);
}
.yam3x-filter-chip:not(.yam3x-filter-chip--selected):disabled {
  background: transparent;
}
.yam3x-filter-chip--selected:disabled {
  background: transparent;
}
.yam3x-filter-chip--elevated:disabled {
  background: transparent;
  box-shadow: none;
}
.yam3x-filter-chip[data-dragged]::after,
.yam3x-filter-chip-shell[data-dragged] .yam3x-filter-chip::after {
  opacity: 0.16;
}
.yam3x-filter-chip-shell:has(.yam3x-filter-chip[data-dragged]),
.yam3x-filter-chip-shell[data-dragged] {
  box-shadow: var(--md-sys-elevation-level1);
}
@media (prefers-reduced-motion: reduce) {
  .yam3x-filter-chip,
  .yam3x-filter-chip__leading,
  .yam3x-filter-chip__icon,
  .yam3x-filter-chip__check {
    transition: none;
  }
}
@media (forced-colors: active) {
  .yam3x-filter-chip-shell {
    border-color: CanvasText;
    color: CanvasText;
  }
  .yam3x-filter-chip-shell--selected:has(.yam3x-filter-chip:not(:disabled)) {
    forced-color-adjust: none;
    border-color: Highlight;
    background: Highlight;
    color: HighlightText;
  }
  .yam3x-filter-chip-shell--selected:has(.yam3x-filter-chip:not(:disabled))
    .yam3x-filter-chip__icon,
  .yam3x-filter-chip-shell--selected:has(.yam3x-filter-chip:not(:disabled))
    .yam3x-filter-chip__check {
    color: HighlightText;
  }
  .yam3x-filter-chip.yam3x-state-layer:focus-visible {
    outline-color: Highlight;
  }
  .yam3x-filter-chip__action {
    color: ButtonText;
  }
  .yam3x-filter-chip__action:disabled {
    color: GrayText;
  }
}
</style>
