<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Button } from '@registry/components/button'
import { Checkbox } from '@registry/components/checkbox'
import { Icon } from '@registry/components/icon'
import { Option } from '@registry/components/option'
import { Select } from '@registry/components/select'
import {
  NavigationSidebar,
  type NavigationSidebarBranch,
  type NavigationSidebarDestination,
  type NavigationSidebarItem,
  type NavigationSidebarMode,
} from '@registry/components/navigation-sidebar'
import { useDemoLocale } from './use-demo-locale'

const { t } = useDemoLocale()
const mode = ref<NavigationSidebarMode>('auto')
const frameWidth = ref(900)
const rtl = ref(false)
const current = ref('traffic')
const collapsed = ref<boolean | undefined>(undefined)
const open = ref(false)
const events = ref<string[]>([])
const iconNames: Record<string, string> = {
  overview: 'dashboard',
  projects: 'folder',
  reports: 'description',
  traffic: 'view_list',
  retention: 'favorite',
  revenue: 'widgets',
  orders: 'inbox',
  approvals: 'check_circle',
  archive: 'archive',
  audit: 'history',
  preferences: 'settings',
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
          {
            value: 'traffic',
            label: t('Traffic', '流量'),
            href: '#traffic',
            badge: 2,
            badgeLabel: t('2 live alerts', '2 条实时告警'),
          },
          { value: 'retention', label: t('Retention', '留存'), href: '#retention' },
          { value: 'revenue', label: t('Revenue', '收入'), href: '#revenue' },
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
        badge: 12,
        badgeLabel: t('12 pending approvals', '12 个待审批'),
      },
      {
        value: 'archive',
        label: t('Archive', '归档'),
        href: '#archive',
        disabled: true,
      },
      {
        value: 'audit',
        label: t('Audit log', '审计日志'),
        href: '#audit',
        disabledInteractive: true,
      },
    ],
  },
  {
    type: 'section',
    value: 'account',
    label: t('Account', '账户'),
    items: [{ value: 'preferences', label: t('Preferences', '偏好设置'), href: '#preferences' }],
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
const overlayActive = computed(
  () => mode.value === 'overlay' || (mode.value === 'auto' && frameWidth.value < 600),
)
watch(mode, () => {
  collapsed.value = undefined
  open.value = false
})
watch(overlayActive, (active) => {
  if (!active) open.value = false
})
function setFrameWidth(value: string | string[] | number | null) {
  const next = Number(Array.isArray(value) ? value[0] : value)
  if ([900, 720, 520].includes(next)) frameWidth.value = next
}
function log(type: string) {
  events.value = [...events.value.slice(-5), type]
}
function onNavigate(_item: NavigationSidebarDestination, event: MouseEvent) {
  event.preventDefault()
  log('navigate')
}
function onToggle(_item: NavigationSidebarBranch, expanded: boolean) {
  log(expanded ? 'toggle:open' : 'toggle:close')
}
</script>

<template>
  <div class="yam3x-demo sidebar-demo">
    <div class="sidebar-demo__controls">
      <label>
        {{ t('Mode', '模式') }}
        <Select
          v-model="mode"
          :aria-label="t('Navigation sidebar mode', '导航侧栏模式')"
        >
          <Option
            value="auto"
            :label="t('Auto', '自动')"
          />
          <Option
            value="expanded"
            :label="t('Expanded', '展开')"
          />
          <Option
            value="collapsed"
            :label="t('Collapsed', '收起')"
          />
          <Option
            value="overlay"
            :label="t('Overlay', '模态覆盖')"
          />
        </Select>
      </label>
      <label>
        {{ t('Container width', '容器宽度') }}
        <Select
          :model-value="String(frameWidth)"
          :aria-label="t('Navigation sidebar container width', '导航侧栏容器宽度')"
          @update:model-value="setFrameWidth"
        >
          <Option
            value="900"
            label="900px"
          />
          <Option
            value="720"
            label="720px"
          />
          <Option
            value="520"
            label="520px"
          />
        </Select>
      </label>
      <Checkbox
        v-model="rtl"
        :label="t('Right-to-left (RTL)', '从右到左 (RTL)')"
      />
      <Button
        v-if="overlayActive"
        type="button"
        :aria-expanded="open"
        aria-controls="navigation-sidebar-demo"
        @click="open = !open"
        >{{ open ? t('Close navigation', '关闭导航') : t('Open navigation', '打开导航') }}</Button
      >
    </div>
    <div class="sidebar-demo__stage">
      <div
        class="sidebar-demo__frame"
        :style="{ width: `${frameWidth}px` }"
        :dir="rtl ? 'rtl' : 'ltr'"
      >
        <NavigationSidebar
          id="navigation-sidebar-demo"
          v-model="current"
          v-model:collapsed="collapsed"
          v-model:open="open"
          :label="t('Admin navigation', '管理后台导航')"
          :items="items"
          :mode="mode"
          divider
          @beforeinput="log('beforeinput')"
          @input="log('input')"
          @change="log('change')"
          @navigate="onNavigate"
          @toggle="onToggle"
        >
          <template #header="{ collapsed: isCollapsed }">
            <span
              class="sidebar-demo__brand"
              aria-hidden="true"
              >A</span
            >
            <span
              v-if="!isCollapsed"
              class="sidebar-demo__brand-text"
              >{{ t('Atlas Admin', 'Atlas 管理后台') }}</span
            >
          </template>
          <template #footer="{ collapsed: isCollapsed }">
            <span
              class="sidebar-demo__avatar"
              aria-hidden="true"
              ><Icon name="person"
            /></span>
            <span
              v-if="!isCollapsed"
              class="sidebar-demo__user"
              >{{ t('Maya Chen', '陈美雅') }}</span
            >
          </template>
          <template #icon="{ item }"
            ><Icon :name="iconNames[item.value] ?? 'description'"
          /></template>
          <template #selected-icon="{ item }"
            ><Icon
              :name="iconNames[item.value] ?? 'description'"
              filled
          /></template>
        </NavigationSidebar>
        <main class="sidebar-demo__content">
          <span class="sidebar-demo__eyebrow">{{ t('Current page', '当前页面') }}</span>
          <strong data-testid="navigation-sidebar-current">{{ currentLabel }}</strong>
          <p>
            {{
              t(
                'Change the mode or container width, open a collapsed branch, and check focus restoration when the overlay closes.',
                '切换模式或容器宽度，展开收起状态下的分支，并检查模态覆盖关闭后的焦点恢复。',
              )
            }}
          </p>
          <output
            class="sidebar-demo__events"
            data-testid="navigation-sidebar-events"
            >{{ events.join(' → ') }}</output
          >
        </main>
      </div>
    </div>
  </div>
</template>

<style scoped>
.sidebar-demo {
  display: grid;
  gap: 16px;
}
.sidebar-demo__controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}
.sidebar-demo__controls label {
  display: flex;
  flex: none;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
}
.sidebar-demo__stage {
  inline-size: 100%;
  min-inline-size: 0;
  overflow-x: auto;
  padding-block-end: 8px;
}
.sidebar-demo__frame {
  display: flex;
  block-size: 540px;
  overflow: hidden;
  border: 1px solid var(--md-sys-color-outline-variant);
  border-radius: 20px;
  background: var(--md-sys-color-surface);
}
.sidebar-demo__content {
  flex: 1;
  min-inline-size: 0;
  overflow: auto;
  padding: 24px;
}
.sidebar-demo__eyebrow {
  display: block;
  margin-block-end: 4px;
  color: var(--md-sys-color-on-surface-variant);
  font-size: 0.75rem;
  letter-spacing: 0.02em;
  text-transform: uppercase;
}
.sidebar-demo__content strong {
  display: block;
  margin-block-end: 8px;
  font-size: 1.25rem;
}
.sidebar-demo__content p {
  margin: 0 0 16px;
  color: var(--md-sys-color-on-surface-variant);
  overflow-wrap: anywhere;
}
.sidebar-demo__events {
  display: block;
  color: var(--md-sys-color-on-surface-variant);
  font-family: ui-monospace, monospace;
  font-size: 0.75rem;
  overflow-wrap: anywhere;
}
.sidebar-demo__brand {
  display: grid;
  flex: none;
  inline-size: 32px;
  block-size: 32px;
  place-items: center;
  border-radius: 10px;
  background: var(--md-sys-color-primary-container);
  color: var(--md-sys-color-on-primary-container);
  font-weight: 700;
}
.sidebar-demo__brand-text,
.sidebar-demo__user {
  min-inline-size: 0;
  overflow-wrap: anywhere;
  font-weight: 600;
}
.sidebar-demo__avatar {
  display: grid;
  flex: none;
  inline-size: 32px;
  block-size: 32px;
  place-items: center;
  border-radius: 50%;
  background: var(--md-sys-color-secondary-container);
  color: var(--md-sys-color-on-secondary-container);
}
</style>
