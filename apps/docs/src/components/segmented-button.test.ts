import { afterEach, expect, it } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { h, nextTick, ref } from 'vue'
import SegmentedButtonRow from '../../../../registry/components/segmented-button/segmented-button-row.vue'
import SegmentedButton from '../../../../registry/components/segmented-button/segmented-button.vue'

enableAutoUnmount(afterEach)

it('removes an item record after its value changes and it unmounts', async () => {
  const visible = ref(true)
  const firstValue = ref('photos')
  const model = ref('videos')
  const wrapper = mount(
    {
      setup: () => () =>
        h(SegmentedButtonRow, { mode: 'single', modelValue: model.value }, () => [
          visible.value ? h(SegmentedButton, { value: firstValue.value }, () => 'Photos') : null,
          h(SegmentedButton, { value: 'videos' }, () => 'Videos'),
        ]),
    },
    { attachTo: document.body },
  )
  await nextTick()
  firstValue.value = 'audio'
  model.value = 'audio'
  await nextTick()
  expect(wrapper.findAll('input[type="hidden"]').map((input) => input.attributes('value'))).toEqual(
    ['audio'],
  )
  visible.value = false
  await nextTick()
  expect(wrapper.findAll('input[type="hidden"]')).toHaveLength(0)
})
