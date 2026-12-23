<script setup lang="ts">
import { computed, ref } from 'vue'
import { SplitPane, type SplitPaneAnchor } from '@registry/components/split-pane'
import { useDemoLocale } from './use-demo-locale'

const { t } = useDemoLocale()
const value = ref(50)
const detents: SplitPaneAnchor[] = [{ start: 200 }, { proportion: 0.5 }, { end: 200 }]
const valueText = computed(() =>
  t(
    `Main content ${Math.round(value.value)} percent, supporting content ${Math.round(100 - value.value)} percent`,
    `主要内容占 ${Math.round(value.value)}%，辅助内容占 ${Math.round(100 - value.value)}%`,
  ),
)
</script>

<template>
  <section
    class="yam3x-demo yam3x-demo__stack"
    data-testid="split-pane-anchors"
  >
    <div class="split-pane-anchors__surface">
      <SplitPane
        v-model="value"
        label="Anchored panes"
        :value-text="valueText"
        :detents="detents"
        :min="20"
        :max="80"
      >
        <template #start>
          <article class="split-pane-anchors__pane split-pane-anchors__pane--main">
            <h3>{{ t('Main content', '主要内容') }}</h3>
            <p>{{ t('Snap to 200 px from the start edge.', '吸附到距起始边缘 200 px。') }}</p>
          </article>
        </template>
        <template #end>
          <aside class="split-pane-anchors__pane split-pane-anchors__pane--supporting">
            <h3>{{ t('Supporting content', '辅助内容') }}</h3>
            <p>
              {{
                t('Snap to 200 px or 50% from the end edge.', '吸附到距结束边缘 200 px 或 50%。')
              }}
            </p>
          </aside>
        </template>
      </SplitPane>
    </div>
    <p class="yam3x-demo__status">
      {{ t('Current ratio:', '当前比例：') }} {{ Math.round(value) }}% /
      {{ 100 - Math.round(value) }}%
    </p>
  </section>
</template>

<style scoped>
.split-pane-anchors__surface {
  block-size: 200px;
  overflow: hidden;
  border: 1px solid var(--md-sys-color-outline-variant);
  border-radius: var(--md-sys-shape-corner-large, 16px);
  background: var(--md-sys-color-surface);
}
.split-pane-anchors__pane {
  min-block-size: 100%;
  box-sizing: border-box;
  padding: 16px;
}
.split-pane-anchors__pane--main {
  background: var(--md-sys-color-surface-container-low);
}
.split-pane-anchors__pane--supporting {
  background: var(--md-sys-color-surface-container);
}
.split-pane-anchors__pane h3 {
  margin-block: 0 8px;
}
.split-pane-anchors__pane p {
  margin: 0;
}
</style>
