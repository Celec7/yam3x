import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, h } from 'vue'
import SnackbarProvider from '../../../../registry/components/snackbar/snackbar-provider.vue'
import {
  useSnackbar,
  type SnackbarApi,
} from '../../../../registry/components/snackbar/snackbar.context'

describe('SnackbarProvider shortcut', () => {
  it('focuses the snackbar action for Ctrl and Control shortcuts', async () => {
    let api: SnackbarApi | undefined
    const Controls = defineComponent({
      setup() {
        api = useSnackbar()
        return () => h('button', { type: 'button' }, 'Show')
      },
    })

    for (const shortcut of ['Ctrl+G', 'Control+G']) {
      const wrapper = mount(SnackbarProvider, {
        props: { shortcut },
        slots: { default: () => h(Controls) },
        attachTo: document.body,
      })
      await flushPromises()
      void api!.show({ message: 'Saved', actionLabel: 'Undo' })
      await flushPromises()
      const action = document.querySelector<HTMLElement>('[data-snackbar-action]')
      expect(action).not.toBeNull()
      document.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'g', ctrlKey: true, bubbles: true }),
      )
      expect(document.activeElement).toBe(action)
      wrapper.unmount()
    }
  })
})
