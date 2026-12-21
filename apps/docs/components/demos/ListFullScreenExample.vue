<script setup lang="ts">
import { ref } from 'vue'
import { ActionList, ExpandableListItem, ListAction } from '@registry/components/list'
import { useDemoLocale } from './use-demo-locale'

const { t } = useDemoLocale()
const open = ref(false)
</script>

<template>
  <div
    class="yam3x-demo yam3x-demo__stack"
    data-testid="list-full-screen-demo"
  >
    <ActionList :aria-label="t('Full-screen expandable example', '全屏展开示例')">
      <ExpandableListItem
        v-model:open="open"
        presentation="fullScreen"
        :full-screen-title="t('Full-screen folder', '全屏文件夹')"
        :aria-label="t('Full-screen folder', '全屏文件夹')"
      >
        {{ t('Full-screen folder', '全屏文件夹') }}
        <template #supporting-text>{{
          t('Opens a full-screen dialog', '打开全屏对话框')
        }}</template>
        <template #items>
          <ListAction @click="open = false">{{ t('Nested destination', '嵌套目标') }}</ListAction>
        </template>
      </ExpandableListItem>
    </ActionList>
  </div>
</template>
