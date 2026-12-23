<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  period: 'AM' | 'PM'
  options: Array<{ value: 'AM' | 'PM'; label: string; disabled?: boolean }>
  label: string
  setPeriod: (period: 'AM' | 'PM') => void
}>()

const tabStop = computed(() => {
  const selected = props.options.find((option) => option.value === props.period)
  return selected && !selected.disabled
    ? selected.value
    : props.options.find((option) => !option.disabled)?.value
})

function tabIndex(option: { value: 'AM' | 'PM' }): number {
  return option.value === tabStop.value ? 0 : -1
}

function onKeydown(event: KeyboardEvent, index: number): void {
  const delta =
    event.key === 'ArrowRight' || event.key === 'ArrowDown'
      ? 1
      : event.key === 'ArrowLeft' || event.key === 'ArrowUp'
        ? -1
        : 0
  if (!delta) return
  event.preventDefault()
  const enabled = props.options
    .map((option, optionIndex) => ({ option, optionIndex }))
    .filter(({ option }) => !option.disabled)
  if (!enabled.length) return
  const position = enabled.findIndex(({ optionIndex }) => optionIndex === index)
  const next = enabled[(position + delta + enabled.length) % enabled.length]!
  props.setPeriod(next.option.value)
  ;(event.currentTarget as HTMLElement).parentElement
    ?.querySelectorAll<HTMLButtonElement>('[role="radio"]')
    [next.optionIndex]?.focus()
}
</script>

<template>
  <div
    class="yam3x-time-picker__period"
    role="radiogroup"
    :aria-label="props.label"
  >
    <button
      v-for="(option, index) in props.options"
      :key="option.value"
      type="button"
      role="radio"
      :aria-checked="option.value === props.period"
      :disabled="option.disabled"
      :tabindex="tabIndex(option)"
      @click="props.setPeriod(option.value)"
      @keydown="onKeydown($event, index)"
    >
      {{ option.label }}
    </button>
  </div>
</template>
