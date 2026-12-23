<script setup lang="ts">
import NavigationSidebarBasicExample from '../../components/demos/NavigationSidebarBasicExample.vue'
import NavigationSidebarExample from '../../components/demos/NavigationSidebarExample.vue'
</script>

# Navigation sidebar

`NavigationSidebar` 是项目定义的桌面端导航扩展，不是官方 Material 组件。它将 Material 3 Expressive navigation rail 扩展为带分组和层级的应用外壳导航，适用于管理面板等桌面场景。最接近的实现参考是 Compose Material 3 的 `WideNavigationRail` 与 `ModalWideNavigationRail`；Material 并未定义独立的层级侧栏组件。

当桌面外壳需要持久导航，并包含分组、嵌套目的地、header 与 footer、收起轨以及紧凑模态覆盖时使用它。顶层目的地是扁平集合时，使用 [Navigation rail](/zh/components/navigation-rail)。旧式抽屉页面使用 [Navigation drawer](/zh/components/navigation-drawer)。工作区标签、命令面板、搜索过滤、外壳布局与持久化仍由应用组合。

## 示例

### 基础

侧栏会自动展开当前目的地所在分支，标记当前目的地，在“审批”上显示徽章，禁用“归档”，并让导航区独立滚动。这里省略 header，让静态展开呈现聚焦在目的地树上。

<div class="vp-raw yam3x-doc-demo-theme"><NavigationSidebarBasicExample /></div>

::: details 查看演示源码

<<< ../../components/demos/NavigationSidebarBasicExample.vue{vue}

:::

### 自适应呈现、模态覆盖与插槽

交互演示会切换侧栏模式以及其所在外壳容器的宽度。`auto` 在 900 px 时解析为展开侧栏，在 720 px 时为收起轨，在 520 px 时为模态覆盖。它还展示分组、嵌套分支、header 与 footer 插槽、icon 与 selected-icon 插槽、禁用目的地、外部覆盖触发器以及事件日志。调整外壳宽度不会丢弃手动选择的桌面收起状态。

<div class="vp-raw yam3x-doc-demo-theme"><NavigationSidebarExample /></div>

::: details 查看演示源码

<<< ../../components/demos/NavigationSidebarExample.vue{vue}

:::

## 在应用中导入

完成[安装](/zh/guide/start/installation)后，从应用中导入复制后的组件。请使用 `./components/yam3x/` 之类的调用方路径；演示源码中的 `@registry` 路径仅用于文档站点。

```vue
<script setup lang="ts">
import { ref } from 'vue'
import {
  NavigationSidebar,
  type NavigationSidebarItem,
} from './components/yam3x/navigation-sidebar'
import { Icon } from './components/yam3x/icon'

const current = ref('traffic')
const items: NavigationSidebarItem[] = [
  {
    type: 'section',
    value: 'workspace',
    label: '工作区',
    items: [
      { value: 'overview', label: '概览', href: '/overview' },
      {
        value: 'reports',
        label: '报表',
        children: [
          { value: 'traffic', label: '流量', href: '/reports/traffic' },
          { value: 'retention', label: '留存', href: '/reports/retention' },
        ],
      },
    ],
  },
  {
    value: 'approvals',
    label: '审批',
    href: '/approvals',
    badge: 12,
    badgeLabel: '12 个待审批',
  },
]
</script>

<template>
  <NavigationSidebar
    v-model="current"
    label="管理后台导航"
    :items="items"
    divider
  >
    <template #icon="{ item }"><Icon :name="item.value" /></template>
    <template #selected-icon="{ item }">
      <Icon
        :name="item.value"
        filled
      />
    </template>
  </NavigationSidebar>
</template>
```

`:items` 负责目的地树、分组、链接、徽章与禁用状态；`v-model` 负责当前目的地。叶子目的地保持原生锚点；分支是不含链接目标的展开按钮。组件负责内置 header 控件、未绑定展开模型时的分支自动展开、模态覆盖层与页面滚动锁定，以及分支弹出协调。

::: details 自适应模式、外部触发器与受控状态

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { Button } from './components/yam3x/button'
import {
  NavigationSidebar,
  type NavigationSidebarItem,
} from './components/yam3x/navigation-sidebar'

const current = ref('inbox')
const collapsed = ref<boolean | undefined>(undefined)
const open = ref(false)
const items: NavigationSidebarItem[] = [
  { value: 'inbox', label: '收件箱', href: '/inbox' },
  { value: 'settings', label: '设置', href: '/settings' },
]
</script>

<template>
  <Button
    type="button"
    :aria-expanded="open"
    @click="open = !open"
  >
    导航
  </Button>
  <NavigationSidebar
    v-model="current"
    v-model:collapsed="collapsed"
    v-model:open="open"
    mode="auto"
    label="管理后台导航"
    :items="items"
  />
</template>
```

将侧栏放在宽度代表可用应用宽度的布局块中。`auto` 模式会测量该布局块：低于 600 px 使用紧凑模态覆盖，600–839 px 使用收起轨，840 px 及以上使用展开侧栏；在完成测量前按已关闭的紧凑模态覆盖呈现。模态覆盖的遮罩与面板锚定在该布局块的边界内，而不是整个视口。将 `open` 绑定到应用触发器；未绑定的模态覆盖初始为关闭。将 `collapsed` 设为 `undefined`，可把手动展开或收起选择交还给 `mode` 策略。`open` 与 `collapsed` 相互独立，因此改变宽度不会丢弃桌面收起选择。

:::

## 行为与无障碍

### 选择与事件

- 叶子目的地是原生链接，当值匹配 `v-model` 时使用 `aria-current="page"`。缺失或非叶子的模型值不会选中任何目的地。
- 选择叶子时，组件先派发可取消的 `beforeinput`，再更新模型，随后依次发出 `input`、`change` 与 `navigate`。在 `beforeinput` 上调用 `preventDefault()` 可阻止更改；在 `navigate` 上调用可取消原生链接跳转，同时保留选择流程与模态覆盖关闭。
- 带修饰键的普通点击（`metaKey`、`ctrlKey`、`shiftKey`、`altKey`）保留链接的新标签页或下载行为，不更新模型。链接启用时 `target`、`rel` 与 `download` 原样传递。
- 分支行只改变展开状态。`aria-expanded` 与 `aria-controls` 描述其嵌套列表。未绑定展开状态时，新变为当前的目的地会自动展开祖先分支；绑定 `expandedKeys` / `v-model:expanded-keys` 后由应用拥有展开状态，组件不再自动修改。
- 禁用的目的地或分支会阻止激活，禁用的分支还会禁用全部后代。`disabledInteractive` 会保留该阻止控件的 Tab 顺序以便发现，但仍阻止激活。
- 界面只显示一个选中指示器。当前叶子可见时指示器位于叶子；叶子因分支收起或侧栏收起而隐藏时，指示器移动到最深的可见祖先分支。当前路径祖先使用 On Surface 内容角色且不带指示器；展开的分支不会获得填充容器。
- 可见徽章在提供 `badgeLabel` 时作为无障碍描述，否则使用缩写后的可见文本。收起分支的 Menu 项会保留显式 `ariaLabel`、徽章描述以及当前页面的 `aria-current="page"` 状态。

### 键盘与焦点

- 所有可见目的地保持在原生 Tab 顺序中。上下方向键在可见控件间循环移动；Home 与 End 移到第一个和最后一个。字符键执行前缀 type-ahead，并在 700 ms 后重置。
- Space 激活焦点链接且不滚动页面。Enter 遵循原生链接行为，Space 激活分支按钮。
- 在 LTR 下，右方向键展开收起的分支；左方向键收起已展开的分支，或将焦点移到父级分支。两个方向在 RTL 下镜像。
- 在收起轨中，分支是 Menu 触发器。其弹层复用现有 Menu 的表面与键盘模型，包括嵌套子菜单、Escape 关闭以及焦点返回分支。
- 当焦点位于分支内部时收起分支，焦点回到该分支行。在展开与收起桌面呈现之间切换时，若焦点位于分支行或嵌套目的地，焦点移动到对应的可见顶层分支控件或内置切换按钮。
- 在紧凑模态覆盖中，打开时焦点移到当前目的地，否则移到首个启用的叶子，再退到首个控件、切换按钮或面板。表面是带标签的 `dialog`，带 `aria-modal="true"`；Tab 被限制在内部，页面滚动被锁定；Escape、遮罩、内置关闭按钮或选择目的地都会关闭覆盖，并在存在调用控件时把焦点还给它。

### 自适应呈现与模态覆盖

- `expanded` 显示默认 280 px 的完整侧栏，宽度限制在 220–360 px。`collapsed` 显示 96 px 收起轨，图标位于标签上方；分组标题视觉隐藏，但仍作为分组的无障碍名称。`overlay` 将侧栏显示为宽度受可用空间限制的模态面板。
- `auto` 根据所在布局块的宽度选择：低于 600 px 为模态覆盖，600–839 px 为收起轨，840 px 及以上为展开侧栏。手动指定的 `collapsed` 布尔值会覆盖该选择，直到重置为 `undefined`。
- 模态覆盖表面使用 `surface-container`、elevation level 2 以及暴露的内侧边大圆角；持久表面使用 `surface`、无阴影以及可选的 inline-end 分隔线。遮罩使用共享的 32% 覆盖遮罩不透明度。
- 显式 `mode` 值不受宽度影响：`overlay` 始终为模态覆盖，`collapsed` 始终为收起轨，`expanded` 始终为展开侧栏。挂载前或服务端渲染时，`mode="auto"` 解析为关闭的紧凑模态覆盖。
- 模态覆盖宽度限制为 `min(width, 360px, available width - 48px)`，让遮罩保留为关闭目标。遮罩与面板保持在所测量布局块的边界内，不会覆盖整个视口。组件不内置可调整大小的面板，也不内置持久化。

### 状态归属

- `items`、`modelValue` 以及任何绑定的 `collapsed`、`open` 或 `expandedKeys` 值归应用所有。组件不会把它们存入存储或 cookie。
- 组件负责临时焦点管理、模态覆盖层、页面滚动锁、header 控件文案以及分支弹层定位。路由、新渲染页面内容中的焦点、工作区标签、命令面板、搜索过滤与布局缩放仍由应用负责。
- 当紧凑模态覆盖或收起分支弹层隐藏完整目的地路径时，在外壳中使用 [Breadcrumb](/zh/components/breadcrumb)。

## API

内置操作文案继承 [LocaleProvider](/zh/components/localization) 的 `actions` 命名空间。显式 `expandLabel`、`collapseLabel`、`closeLabel` 或 `locale` 优先；没有 provider 时默认 `en-US`。

### 导出

| 导出                                                                                                                                                                | 类型 | 用途                       |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | -------------------------- |
| `NavigationSidebar`                                                                                                                                                 | 组件 | 桌面端分组与层级导航扩展。 |
| `NavigationSidebarItem`、`NavigationSidebarDestination`、`NavigationSidebarBranch`、`NavigationSidebarSection`、`NavigationSidebarDivider`、`NavigationSidebarMode` | 类型 | 递归条目结构与模式值。     |

### Props 与模型

| Prop 与模型                                  | 类型                                               | 默认值                 | 用途                                                  |
| -------------------------------------------- | -------------------------------------------------- | ---------------------- | ----------------------------------------------------- |
| `items`                                      | `NavigationSidebarItem[]`                          | 必填                   | 按显示顺序排列的递归目的地树。                        |
| `label`                                      | `string`                                           | 必填                   | 导航地标与模态覆盖对话框的无障碍名称。                |
| `modelValue` / `v-model`                     | `string`                                           | `''`                   | 当前叶子目的地值。                                    |
| `mode`                                       | `'auto' \| 'expanded' \| 'collapsed' \| 'overlay'` | `'auto'`               | 呈现策略；`auto` 测量所在布局块。                     |
| `width`                                      | `string`                                           | `'280px'`              | 展开宽度；持久宽度限制在 220–360 px。                 |
| `divider`                                    | `boolean`                                          | `false`                | 在持久表面添加 inline-end 的 outline-variant 分隔线。 |
| `collapsed` / `v-model:collapsed`            | `boolean \| undefined`                             | `undefined`            | 桌面收起覆盖；重置为 `undefined` 后遵循 `mode`。      |
| `open` / `v-model:open`                      | `boolean \| undefined`                             | `undefined`            | 紧凑模态覆盖可见性；未绑定形式初始为关闭。            |
| `expandedKeys` / `v-model:expanded-keys`     | `string[] \| undefined`                            | `undefined`            | 受控分支展开；不绑定时自动展开当前祖先。              |
| `showToggle`                                 | `boolean`                                          | `true`                 | 在 header 中显示内置桌面展开或收起按钮。              |
| `showClose`                                  | `boolean`                                          | `true`                 | 在 header 中显示内置模态覆盖关闭按钮。                |
| `expandLabel`、`collapseLabel`、`closeLabel` | `string`                                           | 本地化操作文案         | 覆盖内置控件的无障碍名称。                            |
| `locale`                                     | `string`                                           | Provider，随后 `en-US` | 内置界面操作文案语言。                                |

### 条目结构

`value` 在叶子、分支、分组与分隔线之间必须唯一。

| 变体                                     | 字段                                                                                                                                                  | 规则                                                          |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| 目的地（`NavigationSidebarDestination`） | `type?: 'item'`、`value`、`label`、`href`、`ariaLabel?`、`disabled?`、`disabledInteractive?`、`badge?`、`badgeLabel?`、`target?`、`rel?`、`download?` | `href` 必填；叶子渲染原生锚点。超过四个字符的徽章文本会缩写。 |
| 分支（`NavigationSidebarBranch`）        | `type?: 'branch'`、`value`、`label`、`children: NavigationSidebarItem[]`、`ariaLabel?`、`disabled?`、`disabledInteractive?`、`badge?`、`badgeLabel?`  | `children` 至少包含一个条目；分支不能包含 `href`。            |
| 分组（`NavigationSidebarSection`）       | `type: 'section'`、`value`、`label`、`items: NavigationSidebarItem[]`                                                                                 | 渲染带 Title Small 标签的命名分组；收起轨中标签视觉隐藏。     |
| 分隔线（`NavigationSidebarDivider`）     | `type: 'divider'`、`value`                                                                                                                            | 渲染水平分隔线；没有标签或子项。                              |

### 事件

| 事件                                                                          | 载荷                                                      | 用途                                |
| ----------------------------------------------------------------------------- | --------------------------------------------------------- | ----------------------------------- |
| `beforeinput`                                                                 | `(item, event)`                                           | 当前目的地变化前的可取消事件。      |
| `input`                                                                       | `(item, event)`                                           | 当前目的地模型已变化。              |
| `change`                                                                      | `(item, event)`                                           | 选择变化完成。                      |
| `navigate`                                                                    | `(item: NavigationSidebarDestination, event: MouseEvent)` | 叶子被激活；可取消或保留原生点击。  |
| `toggle`                                                                      | `(item: NavigationSidebarBranch, expanded: boolean)`      | 用户操作改变了分支展开状态。        |
| `update:modelValue`、`update:collapsed`、`update:open`、`update:expandedKeys` | 新模型值                                                  | 绑定模型的标准 Vue `v-model` 更新。 |

### 插槽

| 插槽            | 作用域                                                              | 用途                                                           |
| --------------- | ------------------------------------------------------------------- | -------------------------------------------------------------- |
| `header`        | `{ expanded: boolean; collapsed: boolean; overlay: boolean }`       | 与内置控件并列的产品或工作区标识。三个标志互斥地表示当前呈现。 |
| `footer`        | `{ expanded: boolean; collapsed: boolean; overlay: boolean }`       | 固定在滚动导航区下方的账户或工具内容。                         |
| `icon`          | `{ item: NavigationSidebarItem; selected: boolean; depth: number }` | 目的地图标。条目承载选中指示器时 `selected` 为 `true`。        |
| `selected-icon` | `{ item: NavigationSidebarItem; depth: number }`                    | 条目承载选中指示器时替换图标。                                 |
| `badge`         | `{ item: NavigationSidebarItem; selected: boolean; text: string }`  | 替换徽章文本；默认文本缩写到四个字符以内。                     |

### 方法

`NavigationSidebar` 不暴露方法。请通过绑定模型、header 控件与事件控制呈现和状态。

## 样式

侧栏没有公开的项目 CSS 自定义属性。`width` 控制展开宽度，`divider` 切换持久边缘分隔线。组件在内部映射 System 角色：持久表面使用 `surface`，模态覆盖使用 `surface-container`，指示器使用 `secondary-container` 与 `on-secondary-container`，非激活内容使用 `on-surface-variant`，当前路径祖先使用 `on-surface`，分隔线使用 `outline-variant`，徽章使用 `error` 与 `on-error`，遮罩使用共享的覆盖遮罩不透明度。状态层、焦点环、密度、字体角色、形状角色、elevation 与动效使用共享基础 token。Header 与 footer 间距使用 System 间距 token `Space 200`（16 px）作为块向内边距与展开态行内边距，并使用 `Space 250`（20 px）作为收起轨行内边距；滚动导航区使用细滚动条，在浅色和深色主题下均使用透明轨道与半透明 `on-surface-variant` 滑块，WebKit/Blink 下隐藏原生滚动按钮并将圆角滑块向内缩进。

Header 与 footer 插槽内容归应用所有，请直接为其中内容设置样式。在 `icon` 与 `selected-icon` 插槽中使用 `Icon`（选中图标使用 `filled`），并让标签换行而不是截断。收起分支弹层复用现有 [Menu](/zh/components/menu) 的表面与键盘模型。

## Material 参考资料

[Navigation rail 概览](https://m3.material.io/components/navigation-rail/overview) · [指南](https://m3.material.io/components/navigation-rail/guidelines) · [规格](https://m3.material.io/components/navigation-rail/specs) · [无障碍](https://m3.material.io/components/navigation-rail/accessibility)
