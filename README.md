<h1 align="center">dsh-status-card</h1>

<p align="center">
  <strong>为 DeepSeek Harness 的每次 Agent 回复添加精美、动态的 dsh-ui 状态卡片</strong>
</p>

<p align="center">
  简体中文 · <a href="./README_EN.md">English</a>
</p>

## 功能

- 在每次 Agent 回复正文开头输出内联 `dsh-ui` 状态卡片。
- 通过 `ctx.systemPrompt.section()` 注入格式指令，不追加用户或助手对话历史。
- 使用 emoji 代替 Material Icons。
- 内置六款模板：A 软萌活力、B 极简专注、C 专业工作、D 星舰科技、E 温暖陪伴、F 开发者终端。
- 支持启用开关、自定义卡片标题和自定义 GenUI JSON 模板。
- 设置页提供实时卡片预览和自定义模板校验。
- 设置界面随浏览器显示中文或英文，卡片语言可单独设置。
- 自定义模板限制为 64 KiB，必须包含非空 `items` 数组。

## 六款模板预览

喜欢猫猫陪伴，推荐从 **A** 开始：元气值收进圆环，心情和状态按小字对齐。想给正文留更多空间选 **B**，只保留单行状态和进度条。**C** 按分析、执行、校验三个阶段排版；**D** 用三条微折线做成星舰仪表盘；**E** 把默契环和一句寄语并排；**F** 给构建、测试和代码改动各留一列。

预览里的数值是排版样例，不是采集到的遥测数据。A–F 的配置 ID 不变，基础模板和自定义 JSON 不受此次更新影响。使用本工作区的新版请运行 `pnpm run check`、`pnpm pack` 并安装本地生成的包；下文旧 Release 的附件不含新版预设。

<table>
  <tr>
    <td width="50%"><strong>A · 软萌活力</strong><br><img src="./docs/images/templates/zh/template-a.svg" alt="模板 A 软萌活力中文预览" width="560"></td>
    <td width="50%"><strong>B · 极简专注</strong><br><img src="./docs/images/templates/zh/template-b.svg" alt="模板 B 极简专注中文预览" width="560"></td>
  </tr>
  <tr>
    <td width="50%"><strong>C · 专业工作</strong><br><img src="./docs/images/templates/zh/template-c.svg" alt="模板 C 专业工作中文预览" width="560"></td>
    <td width="50%"><strong>D · 星舰科技</strong><br><img src="./docs/images/templates/zh/template-d.svg" alt="模板 D 星舰科技中文预览" width="560"></td>
  </tr>
  <tr>
    <td width="50%"><strong>E · 温暖陪伴</strong><br><img src="./docs/images/templates/zh/template-e.svg" alt="模板 E 温暖陪伴中文预览" width="560"></td>
    <td width="50%"><strong>F · 开发者终端</strong><br><img src="./docs/images/templates/zh/template-f.svg" alt="模板 F 开发者终端中文预览" width="560"></td>
  </tr>
</table>

> 展示图根据当前内置 A–F 模板的结构、文案、状态值和视觉语义生成；模型回复中的实际卡片由 GenUI 按当前界面主题渲染。

## 前置要求

- **状态卡 0.4.1** 要求 DSH `>=0.4.0-rc.2`，使用 Cordis 4.3 和宿主提供的 React 19。DSH 0.3 用户请保留 [v0.4.0](https://github.com/liqiming-whu/dsh-status-card/releases/tag/v0.4.0)，DSH 0.2.x 用户请保留与宿主匹配的 [v0.3.4](https://github.com/liqiming-whu/dsh-status-card/releases/tag/v0.3.4)。
- 源码构建使用 Node.js `^24.22.3 || >=26.13.1` 和 pnpm `>=11.7.0 <12`（项目指定 `pnpm@11.19.0`）。
- 聊天渲染需要在同一 profile 单独启用与宿主匹配的 [@changfenhuang/dsh-genui](https://github.com/omdsh-dev/dsh-genui)。

本插件的 `dsh.client.inject` 声明了 `@changfenhuang/dsh-genui`、`@deepseek-ai/dsh-client-ui-settings` 和 `@deepseek-ai/dsh-client-ui-renderer`。GenUI 不会作为 pnpm 依赖自动拉取，仍是渲染状态卡片所需的独立前置插件。

> 没有兼容的 GenUI 时，设置页仍可本地预览，格式指令仍会注入，但聊天会显示 `dsh-ui` 代码块而非卡片。可先在设置中关闭卡片，待兼容的渲染器启用后再打开。

## 兼容性与版本状态

0.4.1 沿用 `status-card` 条目和原有设置，不需要迁移标题、语言或自定义模板。`pnpm run check` 使用 DSH 0.4.0-rc.2 SDK 验证提示词组装、设置读写、预览和模板；聊天渲染需另行验证，不能以本地预览代替。

## 历史修复（v0.3.1）：设置页只读

以下问题已在 v0.3.1 修复，后续版本保留这些修复；这是历史问题说明，并非最新版已知问题清单。

- **症状**：安装后设置页的“启用回复状态卡片”复选框和模板下拉框全部灰显、无法操作。
- **根因**：`customTemplate` 之前用了 `z.transform`。DSH 会把每个 volatile 字段投影成序列化表单 schema 交给浏览器（宿主侧 `plainSchema` 会先 `new z(schema.toJSON())` 再重新 `form.toJSON()`）；回调函数经 `new Function` 复活后不再带 `toJSON`，第二次序列化时被整体丢弃，浏览器解码报 `callback is not a function`，该命名空间快照永远到不了 ready，页面就成了只读。
- **修复一**：`customTemplate` 改回普通 `z.string()`；自定义 JSON 的校验改由设置页的 `parseCustomTemplate` 在保存前完成，并在注入层做防御性回退（模板非法时回退到 bootstrap 模板，不会破坏提示注入）。
- **修复二**：客户端不再用“解码状态 ready”作为可编辑判据，只看快照的 `writable`（宿主对该条目恒为 true），单个字段解码失败不会再锁死整个页面。
- **结论/规则**：volatile 设置字段不要使用 `z.transform`。
- **修复三（模板间距）**：模板里 `row` 节点不再携带 `gap`。GenUI 的 `row` schema 只接受 `items`/`wrap`/`spacer`，行间距固定为 12px（`--dsl-g-gap-md`，只有 `col` 支持 `gap`），此前的 `gap: 8` 被静默忽略并产生未知字段提示。设置页的本地预览也改为与 GenUI 一致：`row`/`grid` 固定 12px，`col` 读取自身 `gap`，spec 根节点的 `gap` 默认 16px。
- **回归测试**：测试会调用 `@deepseek-ai/dsh-settings` 自己的 `volatileForm`/`projectForm`/`plainConfig` 复现宿主投影，再按浏览器方式解码，断言解码成功；同时遍历全部内置模板断言没有任何 `row` 节点带 `gap`。

## 安装

### 1. 安装 GenUI

先确认插件市场或 npm 上的 GenUI 版本支持当前 DSH。下方命令仅适用于 npm 默认版本已兼容的情况：

```sh
dsh plugin --profile web add @changfenhuang/dsh-genui
```

### 2. 安装状态卡片插件

复制 [dsh-status-card-0.4.1.tgz](https://github.com/liqiming-whu/dsh-status-card/releases/download/v0.4.1/dsh-status-card-0.4.1.tgz) 的链接，粘贴到 DSH「插件 → 添加插件」。也可下载后在安装包所在目录执行：

```sh
dsh plugin --profile web add ./dsh-status-card-0.4.1.tgz
```

桌面应用用户请先完全退出应用，将两条命令的 `--profile web` 改为 `--profile desktop`。在同一 profile 中启用这两个插件。

安装完成后重启 `dsh web` 或桌面应用，并在浏览器中硬刷新页面。

## 历史版本

`v0.3.1` 是面向 DSH `0.2.0-rc.2` 的历史版本，包含上述设置页修复；`v0.2.1` 等更早版本也保留在仓库中。历史发布资产请以 [Releases](https://github.com/liqiming-whu/dsh-status-card/releases) 页面实际列出的版本为准。

## 使用

打开 **设置 → 状态卡片**：

1. 启用或关闭回复状态卡片。
2. 选择卡片语言。此项控制预览、内置模板和注入提示，设置页本身仍随浏览器语言显示。
3. 修改标题后点“保存标题”；留空保存可恢复当前卡片语言的默认标题。
4. 选择内置模板，或在“自定义模板”中编辑内联 GenUI JSON。
5. 预览会标记未保存的草稿。基本结构校验通过后，点击“保存自定义模板”。聊天中的实际渲染仍由 GenUI 负责。

打开设置页不会改写已有卡片语言。

Client 使用来自 `@deepseek-ai/dsh-client-ui-settings/client` 的 ConfigForms 接口，通过 `ctx.configForms.get('status-card')` 获取配置表单。设置按插件 entry id 持久化到 profile patch，不再使用独立 Settings 命名空间。

**保存设置后，会在后续模型请求中即时生效，包括已有会话；无需新建会话。** 安装插件仍需重启 `dsh web` 或桌面应用并硬刷新浏览器；已生成的回复不会被追溯修改。

## 注入机制

插件通过 `ctx.systemPrompt.section()` 注册系统提示段。Config 中每个用户设置字段均标记 `.volatile()`；Host 在每次 prompt 组装时通过 `entry.field.get()` 读取当前字段值（`field` 表示相应设置字段），再生成状态卡片指令，不缓存安装时的配置快照。`sectionOrder` 仍为普通 number，而非 volatile 设置字段。

插件不调用 `agent.inject()`、不注册 `systemPrompt.context()`，也不追加 `user/message` 或 `assistant/message`，因此状态卡片格式指令不会积累进对话历史。

## 开发与测试

```sh
git clone https://github.com/liqiming-whu/dsh-status-card.git
cd dsh-status-card
pnpm install --frozen-lockfile
pnpm run check
pnpm pack
```

测试覆盖非历史注入、设置面板、volatile 字段的宿主投影与浏览器解码回归（`volatileForm`/`projectForm`/`plainConfig`）、A–F 与自定义模板、自定义 JSON 校验、客户端 bundle 纯度，以及 Host/浏览器构建。

## 说明

设置页预览由本插件本地实现，不跨插件导入 GenUI 客户端值，以遵守 DSH 客户端 bundle 纯度约束。聊天中的真实 `dsh-ui` 围栏由 GenUI 渲染。

## License

[MIT](./LICENSE)
