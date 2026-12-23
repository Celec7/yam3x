<script setup lang="ts">
import { computed, ref } from 'vue'
import { Icon } from '@registry/components/icon'
import {
  NavigationSidebar,
  type NavigationSidebarItem,
} from '@registry/components/navigation-sidebar'
import { useDemoLocale } from './use-demo-locale'

const { t } = useDemoLocale()
const current = ref('traffic')
const iconNames: Record<string, string> = {
  overview: 'dashboard',
  projects: 'folder',
  reports: 'description',
  traffic: 'view_list',
  retention: 'favorite',
  orders: 'inbox',
  approvals: 'check_circle',
  archive: 'archive',
}
const items = computed<NavigationSidebarItem[]>(() => [
  {
    type: 'section',
    value: 'workspace',
    label: t('Workspace', '工作区'),
    items: [
      { value: 'overview', label: t('Overview', '概览'), href: '#overview' },
      { value: 'projects', label: t('Projects', '项目'), href: '#projects' },
      {
        value: 'reports',
        label: t('Reports', '报表'),
        children: [
          { value: 'traffic', label: t('Traffic', '流量'), href: '#traffic' },
          { value: 'retention', label: t('Retention', '留存'), href: '#retention' },
        ],
      },
    ],
  },
  { type: 'divider', value: 'divider' },
  {
    type: 'section',
    value: 'operations',
    label: t('Operations', '运营'),
    items: [
      { value: 'orders', label: t('Orders', '订单'), href: '#orders' },
      {
        value: 'approvals',
        label: t('Approvals', '审批'),
        href: '#approvals',
        badge: 3,
        badgeLabel: t('3 pending approvals', '3 个待审批'),
      },
      {
        value: 'archive',
        label: t('Archive', '归档'),
        href: '#archive',
        disabled: true,
      },
    ],
  },
])
const labels = computed(() => {
  const result = new Map<string, string>()
  const walk = (list: NavigationSidebarItem[]) => {
    for (const item of list) {
      if (item.type === 'divider') continue
      if (item.type === 'section') {
        walk(item.items)
        continue
      }
      result.set(item.value, item.label)
      if ('children' in item && Array.isArray(item.children)) walk(item.children)
    }
  }
  walk(items.value)
  return result
})
const currentLabel = computed(() => labels.value.get(current.value) ?? current.value)
</script>

<template>
  <div class="yam3x-demo sidebar-basic">
    <div class="sidebar-basic__frame">
      <NavigationSidebar
        v-model="current"
        :label="t('Main navigation', '主导航')"
        :items="items"
        mode="expanded"
        divider
        :show-toggle="false"
        @navigate="(_item, event) => event.preventDefault()"
      >
        <template #icon="{ item }"
          ><Icon :name="iconNames[item.value] ?? 'description'"
        /></template>
        <template #selected-icon="{ item }"
          ><Icon
            :name="iconNames[item.value] ?? 'description'"
            filled
        /></template>
      </NavigationSidebar>
      <main class="sidebar-basic__content">
        <strong>{{ t('Current page:', '当前页面：') }} {{ currentLabel }}</strong>
        <p>
          {{
            t(
              'The sidebar keeps the current destination visible, expands its parent branch, and scrolls independently from this content.',
              '侧栏保持当前目的地可见，自动展开其父级分支，并与当前内容独立滚动。',
            )
          }}
        </p>
      </main>
    </div>
  </div>
</template>

<style scoped>
.sidebar-basic {
  display: grid;
  gap: 12px;
}
.sidebar-basic__frame {
  display: flex;
  min-inline-size: 0;
  block-size: 380px;
  overflow: hidden;
  border: 1px solid var(--md-sys-color-outline-variant);
  border-radius: 20px;
}
.sidebar-basic__content {
  flex: 1;
  min-inline-size: 0;
  overflow: auto;
  padding: 24px;
}
.sidebar-basic__content strong {
  display: block;
  margin-block-end: 8px;
}
.sidebar-basic__content p {
  margin: 0;
  color: var(--md-sys-color-on-surface-variant);
}
</style>
