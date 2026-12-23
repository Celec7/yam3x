<script setup lang="ts">
import { ref } from 'vue'
import { Checkbox } from '@registry/components/checkbox'
import { ColorPicker } from '@registry/components/color-picker'
import { useDemoLocale } from './use-demo-locale'

const { t } = useDemoLocale()
const inlineColor = ref('#006a6a')
const dialogColor = ref('#b3261e')
const disabled = ref(false)
</script>

<template>
  <section
    data-testid="color-picker-layouts"
    class="yam3x-demo yam3x-demo__stack"
  >
    <Checkbox
      v-model="disabled"
      :label="t('Disabled', '禁用')"
    />
    <div class="color-picker-layouts-demo__grid">
      <div>
        <p class="yam3x-demo__status">{{ t('Inline', '内联') }}</p>
        <ColorPicker
          v-model="inlineColor"
          layout="inline"
          alpha
          :disabled="disabled"
          :label="t('Inline color', '内联颜色')"
        />
        <output data-testid="color-picker-inline-output">{{ inlineColor }}</output>
      </div>
      <div>
        <p class="yam3x-demo__status">{{ t('Dialog', '对话框') }}</p>
        <ColorPicker
          v-model="dialogColor"
          layout="dialog"
          :disabled="disabled"
          :label="t('Dialog color', '对话框颜色')"
        />
        <output data-testid="color-picker-dialog-output">{{ dialogColor }}</output>
      </div>
    </div>
  </section>
</template>

<style scoped>
.color-picker-layouts-demo__grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(280px, 100%), 1fr));
  align-items: start;
  gap: 24px;
}
.color-picker-layouts-demo__grid > div {
  min-inline-size: 0;
}
</style>
