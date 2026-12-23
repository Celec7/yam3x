<script setup lang="ts">
import { ref } from 'vue'
import { ColorPicker } from '@registry/components/color-picker'
import { useDemoLocale } from './use-demo-locale'

const { t } = useDemoLocale()
const color = ref('#6750a4cc')
const presets = ['#6750a4ff', '#c2185bcc', '#00857780']
</script>

<template>
  <section
    data-testid="color-picker-alpha"
    class="yam3x-demo yam3x-demo__stack"
  >
    <ColorPicker
      v-model="color"
      alpha
      :label="t('Overlay color', '叠加色')"
    >
      <template #footer>
        <div
          class="color-picker-alpha-demo__presets"
          role="group"
          :aria-label="t('Standard colors', '标准色')"
        >
          <button
            v-for="preset in presets"
            :key="preset"
            type="button"
            :aria-label="t(`Use ${preset}`, `使用 ${preset}`)"
            :aria-pressed="color === preset"
            @click="color = preset"
          >
            <span class="color-picker-alpha-demo__checker">
              <span
                class="color-picker-alpha-demo__swatch"
                :style="{ backgroundColor: preset }"
              />
            </span>
          </button>
        </div>
      </template>
    </ColorPicker>
    <p
      class="yam3x-demo__status"
      aria-live="polite"
      data-testid="color-picker-alpha-output"
    >
      {{ t('Color:', '颜色：') }} {{ color }}
    </p>
  </section>
</template>

<style scoped>
.color-picker-alpha-demo__presets {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.color-picker-alpha-demo__presets button {
  display: grid;
  inline-size: 48px;
  block-size: 48px;
  place-items: center;
  padding: 0;
  border: 0;
  border-radius: var(--md-sys-shape-corner-full);
  background: transparent;
  cursor: pointer;
}
.color-picker-alpha-demo__presets button:focus-visible {
  outline: 3px solid var(--md-sys-color-secondary);
  outline-offset: -4px;
}
.color-picker-alpha-demo__presets button[aria-pressed='true'] .color-picker-alpha-demo__checker {
  outline: 2px solid var(--md-sys-color-on-surface);
  outline-offset: 2px;
}
.color-picker-alpha-demo__checker {
  position: relative;
  display: block;
  inline-size: 32px;
  block-size: 32px;
  overflow: hidden;
  border: 1px solid var(--md-sys-color-outline-variant);
  border-radius: var(--md-sys-shape-corner-full);
  background-color: #ffffff;
  background-image:
    linear-gradient(45deg, #c7c7c7 25%, transparent 25%),
    linear-gradient(-45deg, #c7c7c7 25%, transparent 25%),
    linear-gradient(45deg, transparent 75%, #c7c7c7 75%),
    linear-gradient(-45deg, transparent 75%, #c7c7c7 75%);
  background-position:
    0 0,
    0 5px,
    5px -5px,
    -5px 0;
  background-size: 10px 10px;
  forced-color-adjust: none;
}
.color-picker-alpha-demo__swatch {
  position: absolute;
  inset: 0;
  border-radius: inherit;
}
</style>
