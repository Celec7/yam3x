<script setup lang="ts">
import ColorPickerAlphaExample from '../../components/demos/ColorPickerAlphaExample.vue'
import ColorPickerBasicExample from '../../components/demos/ColorPickerBasicExample.vue'
import ColorPickerLayoutsExample from '../../components/demos/ColorPickerLayoutsExample.vue'
</script>

# 取色器

`ColorPicker` 用于选择通用 sRGB 颜色，可选透明度、数值格式，并在平台支持时提供屏幕取色。它是项目扩展：Material 3 Expressive 没有定义取色器，最接近的 Compose Material 3 组合是包含滑杆、文本输入与图标按钮的 `Surface`。它不负责主题变体、HCT 调色板或持久化；可将它绑定到主题源色或任意应用值。

## 示例

### 基础

默认的弹出触发按钮显示色块与规范十六进制值。编辑字段或拖动取色区都会更新绑定的六位颜色。

<div class="vp-raw yam3x-doc-demo-theme"><ColorPickerBasicExample /></div>

::: details 查看演示源码

<<< ../../components/demos/ColorPickerBasicExample.vue{vue}

:::

### 透明度与底部内容

`alpha` 将模型切换为八位十六进制，并增加透明度滑杆与百分比字段。底部插槽用于放置应用自有内容，例如标准色阶；组件本身不内置调色板。

<div class="vp-raw yam3x-doc-demo-theme"><ColorPickerAlphaExample /></div>

::: details 查看演示源码

<<< ../../components/demos/ColorPickerAlphaExample.vue{vue}

:::

### 内联、对话框与禁用

`layout="inline"` 将面板直接渲染在原位。`layout="dialog"` 使用同一面板打开原生模态对话框。禁用后两种布局都不可通过指针或键盘操作，但值仍可阅读。

<div class="vp-raw yam3x-doc-demo-theme"><ColorPickerLayoutsExample /></div>

::: details 查看演示源码

<<< ../../components/demos/ColorPickerLayoutsExample.vue{vue}

:::

## 在应用中使用

先按[安装指南](/zh/guide/start/installation)复制组件，再从应用中导入。使用 `./components/yam3x/` 等消费端路径；演示源码中的 `@registry` 是站点专用路径。

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { ColorPicker } from './components/yam3x/color-picker'

const accent = ref('#6750a4')
</script>

<template>
  <ColorPicker
    v-model="accent"
    label="强调色"
  />
</template>
```

需要标准预设时可将它们放入底部插槽；用于主题源色时保持 `alpha` 关闭，并在 `change` 时提交值：

```vue
<ColorPicker v-model="source" :alpha="false" label="主题源色" @change="updateTheme" />
```

## 行为与无障碍

### 值格式

默认模型是小写 `#rrggbb` 字符串。启用 `alpha` 后模型始终为 `#rrggbbaa`；输入接受 3、4、6、8 位十六进制并规范化。非法文本会回退到最后有效值。RGB 字段使用 0–255 整数；HSV 字段使用 0–360 色相和 0–100 饱和度/明度。经过黑色或灰色时会保留之前的色相或饱和度，避免取色器跳变。

### 键盘与焦点

饱和度/明度区域是指针操作面；所有值也可以通过带标签的色相、透明度滑杆以及 HEX/RGB/HSV 字段编辑。格式选择器是连接式按钮组，使用单选语义：方向键移动焦点，Space 或 Enter 选择格式。滑杆使用原生 range 输入，支持方向键、Page Up/Down、Home 与 End。指针拖拽时，取色区与滑杆会捕获指针，因此移出控件或浏览器窗口后仍持续跟踪，并在释放时提交最终位置。字段在 Enter 或失焦时提交，Escape 还原。打开弹出层或对话框时焦点移入其中；Escape 或关闭按钮将焦点还给触发按钮。点击弹出层外部关闭时不会抢走被点击元素的焦点。RTL 布局会镜像界面，但色相、透明度、饱和度与明度轴保持从左到右的方向。

### 屏幕取色

取色按钮使用平台 EyeDropper API；当 API 不可用或检测到 Electron 内嵌环境（例如编辑器内置浏览器）时会隐藏该按钮。若原生取色器立即失败，面板会显示状态提示并建议在完整浏览器标签页中打开，而不是静默失败。取色会替换 RGB 通道并保留当前透明度，取消则不改变颜色。

### 表单、适配与组合

提供 `name` 时组件提交一个隐藏 input，并在原生表单重置时恢复初始值。连接式格式组同时使用 tonal 容器和单选状态（`aria-checked`），不只依赖颜色。窄宽度下弹出层与对话框保持在视口内，面板会重排并在需要时滚动。强制颜色模式下，颜色预览与渐变保留渲染颜色，因为颜色本身就是内容；底部插槽中的应用内容由应用自行负责。

## API

### 导出

| 导出          | 类型 | 说明                                                               |
| ------------- | ---- | ------------------------------------------------------------------ |
| `ColorPicker` | 组件 | 支持三种布局的通用取色器。                                         |
| 类型          | Type | `ColorPickerLayout`、`ColorPickerFormat`、`HsvColor`、`RgbColor`。 |

### Props 与模型

| Prop           | 类型                                | 默认值                 | 用途                                   |
| -------------- | ----------------------------------- | ---------------------- | -------------------------------------- |
| `v-model`      | `string`                            | `'#000000'`            | 规范十六进制值；长度随 `alpha` 变化。  |
| `layout`       | `'popover' \| 'inline' \| 'dialog'` | `'popover'`            | 呈现方式与焦点行为。                   |
| `alpha`        | `boolean`                           | `false`                | 增加透明度编辑并使用八位十六进制模型。 |
| `label`        | `string`                            | 本地化标题             | 触发按钮、对话框与内联组的可访问名。   |
| `disabled`     | `boolean`                           | `false`                | 阻止交互并禁用表单提交。               |
| `name`         | `string`                            | —                      | 原生表单提交的隐藏 input 名称。        |
| `form`         | `string`                            | —                      | 通过 id 将隐藏 input 关联到表单。      |
| `id`           | `string`                            | 自动生成               | 触发按钮 id，或内联根元素 id。         |
| `locale`       | `string`                            | Provider，其次 `en-US` | 内置文案语言。                         |
| `v-model:open` | `boolean`                           | `false`                | `popover` 与 `dialog` 的打开状态。     |

### 事件

| 事件     | 载荷     | 用途                             |
| -------- | -------- | -------------------------------- |
| `change` | `string` | 拖拽、提交字段或屏幕取色后触发。 |
| `open`   | —        | 弹出层或对话框已打开。           |
| `close`  | —        | 弹出层或对话框已关闭。           |

### 插槽

| 插槽     | 用途                                           |
| -------- | ---------------------------------------------- |
| `footer` | 字段下方由应用拥有的内容，例如标准色块或操作。 |

### 方法

`ColorPicker` 不暴露实例方法。使用 `v-model:open` 控制可见性。

## 样式

`ColorPicker` 不暴露公开的组件专用 CSS 自定义属性。它在其主题根元素处使用语义化 `--md-sys-color-*`、形状、字号、层级与动效令牌；修改这些令牌即可与周围表面一致。饱和度/明度区域与渐变色轨属于颜色内容，会有意忽略强制颜色模式的覆盖。

## Material 参考

[颜色角色](https://m3.material.io/styles/color/roles) · [颜色系统](https://m3.material.io/styles/color/overview) · [滑杆](https://m3.material.io/components/sliders/overview) · [滑杆无障碍](https://m3.material.io/components/sliders/accessibility) · [对话框](https://m3.material.io/components/dialogs/overview) · [WAI-ARIA 键盘接口](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/)
