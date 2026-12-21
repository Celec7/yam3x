<script setup lang="ts">
import ButtonGroupActionsExample from '../../components/demos/ButtonGroupActionsExample.vue'
import ButtonGroupExample from '../../components/demos/ButtonGroupExample.vue'
</script>

# Button groups

Button group 将相关操作或选项放在一起。Material 定义 standard 和 connected 两种变体。使用 `ButtonGroup` 与 `ButtonGroupItem` 组合操作；需要共享选择模型时使用 `ButtonGroupSelection`。

## 示例

### 选项与选择

Connected button group 帮助人们选择选项、切换视图或排序页面中的元素。它应替代 baseline segmented button；后者已不再推荐。

<div class="vp-raw yam3x-doc-demo-theme">
  <ButtonGroupExample />
</div>

::: details 查看演示源码

<<< ../../components/demos/ButtonGroupExample.vue{vue}

:::

### 相关操作

Standard button group 会为相邻按钮增加联动，使它们相互响应。

<div class="vp-raw yam3x-doc-demo-theme">
  <ButtonGroupActionsExample />
</div>

::: details 查看演示源码

<<< ../../components/demos/ButtonGroupActionsExample.vue{vue}

:::

## 在应用中使用

先按[安装指南](/zh/guide/start/installation)复制组件，再从应用中导入：

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { Button } from './components/yam3x/button'
import { ButtonGroup, ButtonGroupItem, ButtonGroupSelection } from './components/yam3x/button-group'

const view = ref('list')
</script>

<template>
  <ButtonGroup
    label="文件操作"
    @activate="({ value }) => console.log(value)"
  >
    <ButtonGroupItem
      value="save"
      label="保存"
    >
      <Button>保存</Button>
    </ButtonGroupItem>
    <ButtonGroupItem
      value="share"
      label="分享"
    >
      <Button>分享</Button>
    </ButtonGroupItem>
  </ButtonGroup>

  <ButtonGroupSelection
    v-model="view"
    label="显示方式"
    variant="connected"
    :options="[
      { label: '列表', value: 'list' },
      { label: '网格', value: 'grid' },
    ]"
  />
</template>
```

使用默认插槽组合自定义控件。`ButtonGroup` 设置 `overflow="menu"` 后可提供 `#overflow-indicator`。插槽接收 `{ items, activate }`，用于呈现调用方的菜单；选中项目时调用 `activate(item.value)`。未提供溢出插槽时，组可横向滚动。组重新获得足够空间后，隐藏的溢出项会恢复显示。

## 行为与无障碍

- Button group 在布局中保持单行排列，不应换行。
- Standard 组按压按钮时会改变相邻按钮的宽度；Connected 组只改变被按按钮的形状。
- 选中的按钮会在圆形与方形之间切换形状。
- 单选 `v-model` 使用字符串，多选使用字符串数组。
- `ButtonGroupSelection` 选择变化时发出包含新值和选项的 `select` 事件；`#option` 插槽接收 `{ option, selected, disabled }`。
- 选项支持 `kind: 'icon'`，使用 IconButton 外观。
- Connected 组统一使用组级按钮变体；Standard 组允许单项使用不同变体。
- 方向键移动焦点并跳过禁用项。按 Space 或 Enter 激活当前焦点项；单选模式下激活即选中。

## API

### 导出

| 导出                                                       | 类型 | 用途                                     |
| ---------------------------------------------------------- | ---- | ---------------------------------------- |
| `ButtonGroup`                                              | 组件 | 用于分组操作的标准或连接容器。           |
| `ButtonGroupItem`                                          | 组件 | Standard 组中的一个操作。                |
| `ButtonGroupSelection`                                     | 组件 | Connected 单选或多选组。                 |
| `ButtonGroupVariant`                                       | 类型 | `'standard' \| 'connected'`。            |
| `ButtonGroupSelectionMode`                                 | 类型 | `'single' \| 'multiple'`。               |
| `ButtonGroupValue`                                         | 类型 | `string \| string[]`。                   |
| `ButtonGroupOption`                                        | 类型 | 一个选择项，包括项目类型和单项按钮样式。 |
| `ButtonGroupOverflowItem`                                  | 类型 | 暴露给 overflow-indicator 插槽的项目。   |
| `ButtonGroupItemActivateEvent`                             | 类型 | 组发出的 `{ value, source, event? }`。   |
| `ButtonGroupButtonVariant`、`ButtonGroupIconButtonVariant` | 类型 | 选择项的默认按钮样式。                   |

### `ButtonGroup`

| 属性       | 类型                                                    | 默认值     | 说明                                        |
| ---------- | ------------------------------------------------------- | ---------- | ------------------------------------------- |
| `variant`  | `standard \| connected`                                 | `standard` | 使用分离按钮布局或连接选择布局。            |
| `size`     | Button 尺寸                                             | `small`    | 选择按尺寸变化的组间距和圆角。              |
| `shape`    | `round \| square`                                       | `round`    | 选择 Connected 组的外侧形状。               |
| `label`    | `string`                                                | —          | 控件组的可访问名称。                        |
| `role`     | `string`                                                | `group`    | 组角色；`ButtonGroupSelection` 会自动设置。 |
| `overflow` | `none \| menu`                                          | `none`     | 提供插槽时启用溢出测量。                    |
| `gap`      | `string \| number`                                      | —          | 覆盖项目之间的间距。                        |
| `justify`  | `start \| center \| end \| between \| around \| evenly` | `start`    | 设置组内项目的对齐方式。                    |

`ButtonGroup` 发出 `activate` 事件，载荷为 `{ value, source, event }`；`source` 为 `button` 或 `overflow`。

### `ButtonGroupItem`

| 属性            | 类型      | 默认值  | 说明                               |
| --------------- | --------- | ------- | ---------------------------------- |
| `value`         | `string`  | 必填    | 组内唯一的值。                     |
| `label`         | `string`  | —       | 提供给溢出插槽的标签。             |
| `disabled`      | `boolean` | `false` | 禁用插槽控件及其激活行为。         |
| `weight`        | `number`  | `0`     | Standard 组内额外宽度的相对权重。  |
| `animate-width` | `boolean` | `true`  | 启用 Standard 组按压时的宽度动画。 |

### `ButtonGroupSelection`

| 属性                  | 类型                                                                       | 默认值         | 说明                                             |
| --------------------- | -------------------------------------------------------------------------- | -------------- | ------------------------------------------------ |
| `v-model`             | `string \| string[]`                                                       | `''`           | 接受的选择值；单选模式为字符串，多选模式为数组。 |
| `options`             | `{ label, value, kind?, disabled?, buttonVariant?, iconButtonVariant? }[]` | 必填           | 选项定义；值必须唯一。                           |
| `label`               | `string`                                                                   | 必填           | 组的可访问名称。                                 |
| `variant`             | `standard \| connected`                                                    | `standard`     | 组布局。                                         |
| `selection-mode`      | `single \| multiple`                                                       | `single`       | 模型类型与选择行为。                             |
| `selection-required`  | `boolean`                                                                  | `false`        | 有可用项时保持一个项目选中。                     |
| `button-variant`      | ToggleButton 变体                                                          | `filled-tonal` | 普通选项的默认按钮样式。                         |
| `icon-button-variant` | IconButton 变体                                                            | `tonal`        | 图标选项的默认样式。                             |
| `size`                | Button 尺寸                                                                | `small`        | 传给按钮组和每个选项。                           |
| `shape`               | Button 形状                                                                | `round`        | 传给按钮组和每个选项。                           |
| `overflow`            | `none \| menu`                                                             | `none`         | 启用自定义溢出插槽。                             |
| `gap`                 | `string \| number`                                                         | —              | 覆盖项目之间的间距。                             |

### 事件

| 组件                   | 事件       | 载荷                                                                    | 说明                             |
| ---------------------- | ---------- | ----------------------------------------------------------------------- | -------------------------------- |
| `ButtonGroup`          | `activate` | `{ value: string, source: 'button' \| 'overflow', event?: MouseEvent }` | 一个可用项目被激活。             |
| `ButtonGroupItem`      | `activate` | `MouseEvent`                                                            | 插槽控件被激活。                 |
| `ButtonGroupSelection` | `select`   | `(value: string \| string[], option: ButtonGroupOption)`                | 接受的选择值以及触发变化的选项。 |

### 插槽

| 组件                   | 插槽                 | 作用域                           | 说明                                 |
| ---------------------- | -------------------- | -------------------------------- | ------------------------------------ |
| `ButtonGroup`          | `default`            | —                                | `ButtonGroupItem` 子项或自定义控件。 |
| `ButtonGroup`          | `overflow-indicator` | `{ items, activate }`            | `overflow="menu"` 时的溢出菜单内容。 |
| `ButtonGroupItem`      | `default`            | —                                | 该项目的控件。                       |
| `ButtonGroupSelection` | `option`             | `{ option, selected, disabled }` | 替换单个选项的内容。                 |
| `ButtonGroupSelection` | `overflow-indicator` | `{ items, activate }`            | 选择项的溢出菜单内容。               |

## 样式

手动组合按钮组时，应让组的 `size`、`shape` 与子按钮一致。Standard 间距随 `size` 变化；Connected 默认间距为 2px。`gap` 属性优先级最高。未设置 `gap` 时，`--yam3x-button-group-gap` 覆盖默认值；Connected 组还可回退到 `--yam3x-connected-button-group-spacing`。

## Material 参考

[Button groups 概览](https://m3.material.io/components/button-groups/overview) · [指南](https://m3.material.io/components/button-groups/guidelines) · [规格](https://m3.material.io/components/button-groups/specs) · [无障碍](https://m3.material.io/components/button-groups/accessibility)
