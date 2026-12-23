<script setup lang="ts">
import { ref } from 'vue'
import { ColorPicker } from '@registry/components/color-picker'
import { useDemoLocale } from './use-demo-locale'

const { t } = useDemoLocale()
const color = ref('#6750a4')
</script>

<template>
  <section
    data-testid="color-picker-basic"
    class="yam3x-demo yam3x-demo__stack"
  >
    <ColorPicker
      v-model="color"
      :label="t('Accent color', '强调色')"
    />
    <p
      class="yam3x-demo__status"
      aria-live="polite"
      data-testid="color-picker-basic-output"
    >
      {{ t('Color:', '颜色：') }} {{ color }}
    </p>
  </section>
</template>
