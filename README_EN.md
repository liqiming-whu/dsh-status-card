<h1 align="center">dsh-status-card</h1>

<p align="center">
  <strong>Add a polished, dynamic dsh-ui status card before every DeepSeek Harness agent reply</strong>
</p>

<p align="center">
  <a href="./README.md">简体中文</a> · English
</p>

## Features

- Renders an inline `dsh-ui` status card at the beginning of every agent reply.
- Injects formatting guidance through `ctx.systemPrompt.section()` without appending user or assistant conversation-history events.
- Uses emoji instead of Material Icons.
- Includes six templates: A Soft Vitality, B Minimal Focus, C Professional Work, D Neural Deck, E Warm Companion, and F Developer Runtime.
- Supports enable/disable, custom titles, and custom GenUI JSON templates.
- Provides a live settings preview and custom-template validation.
- The settings interface follows the browser's preferred language (Chinese or English); the card language is configured independently.
- Limits custom templates to 64 KiB and requires a non-empty `items` array.

## Six template previews

Start with **A** for a playful companion: an energy ring leaves room for a compact mood sheet. Choose **B** for a quieter header with a single status line and progress bar. **C** separates analysis, execution and verification; **D** pairs short metrics with sparklines; **E** places a note beside a rapport ring; **F** gives build, tests and code changes their own columns.

Preview values are layout examples, not measured telemetry. Preset IDs A–F, the basic preset and custom JSON remain compatible. To use the redesigned presets from this checkout, run `pnpm run check` and `pnpm pack`, then install the local package. The older release asset documented below does not include these designs.

<table>
  <tr>
    <td width="50%"><strong>A · Soft Vitality</strong><br><img src="./docs/images/templates/en/template-a.svg" alt="Template A Soft Vitality English preview" width="560"></td>
    <td width="50%"><strong>B · Minimal Focus</strong><br><img src="./docs/images/templates/en/template-b.svg" alt="Template B Minimal Focus English preview" width="560"></td>
  </tr>
  <tr>
    <td width="50%"><strong>C · Professional Work</strong><br><img src="./docs/images/templates/en/template-c.svg" alt="Template C Professional Work English preview" width="560"></td>
    <td width="50%"><strong>D · Neural Deck</strong><br><img src="./docs/images/templates/en/template-d.svg" alt="Template D Neural Deck English preview" width="560"></td>
  </tr>
  <tr>
    <td width="50%"><strong>E · Warm Companion</strong><br><img src="./docs/images/templates/en/template-e.svg" alt="Template E Warm Companion English preview" width="560"></td>
    <td width="50%"><strong>F · Developer Runtime</strong><br><img src="./docs/images/templates/en/template-f.svg" alt="Template F Developer Runtime English preview" width="560"></td>
  </tr>
</table>

> These images reflect the current A–F templates' structure, copy, status values, and visual intent. Cards in agent replies are rendered by GenUI using the active interface theme.

## Requirements

- **Status Card 0.4.1** requires DSH `>=0.4.0-rc.2` and uses Cordis 4.3 and the host's React 19. On DSH 0.3, stay on [v0.4.0](https://github.com/liqiming-whu/dsh-status-card/releases/tag/v0.4.0). On compatible DSH 0.2.x hosts, stay on [v0.3.4](https://github.com/liqiming-whu/dsh-status-card/releases/tag/v0.3.4).
- For source builds, use Node.js `^24.22.3 || >=26.13.1` and pnpm `>=11.7.0 <12` (the project pins `pnpm@11.19.0`).
- To render cards in chat, install and enable a compatible [@changfenhuang/dsh-genui](https://github.com/omdsh-dev/dsh-genui) in the same profile.

This plugin's `dsh.client.inject` declares `@changfenhuang/dsh-genui`, `@deepseek-ai/dsh-client-ui-settings`, and `@deepseek-ai/dsh-client-ui-renderer`. GenUI is not automatically fetched as a pnpm dependency; it remains a separate runtime prerequisite for rendering status-card fences.

> Without a compatible GenUI, local previews and prompt injection still work, but chat shows `dsh-ui` code blocks instead of cards. You can disable the card in settings until a compatible renderer is enabled.

## Compatibility and release status

0.4.1 preserves the `status-card` entry, language, title and custom template. `pnpm run check` uses the DSH 0.4.0-rc.2 SDK to exercise prompt assembly, settings, preview and templates. Verify chat rendering separately; a local preview does not exercise GenUI.

## Historical fix (v0.3.1): read-only settings page

The following issues were fixed in v0.3.1, and later releases retain those fixes. This is historical context, not a list of known issues in the latest version.

- **Symptom**: after installation, the "Enable reply status card" checkbox and the template dropdown in the settings page were all greyed out and could not be operated.
- **Root cause**: `customTemplate` previously used `z.transform`. DSH projects every volatile field into a serialized form schema for the browser (the host-side `plainSchema` does `new z(schema.toJSON())` and then `form.toJSON()` again); once the callback is revived through `new Function` it no longer carries `toJSON`, so the second serialization drops it entirely, the browser decode reports `callback is not a function`, that namespace snapshot never reaches ready, and the page becomes read-only.
- **Fix 1**: `customTemplate` is a plain `z.string()` again; validation of custom JSON now happens in the settings page `parseCustomTemplate` before saving, with a defensive fallback in the injection layer (an invalid template falls back to the bootstrap template and never breaks prompt injection).
- **Fix 2**: the client no longer uses "decode state ready" as its editability criterion and looks only at the snapshot's `writable` (always true for this entry on the host side), so a single field's decode failure can no longer lock the whole page.
- **Conclusion / rule**: do not use `z.transform` for volatile settings fields.
- **Fix 3 (template spacing)**: `row` nodes in the templates no longer carry `gap`. GenUI's `row` schema accepts only `items`/`wrap`/`spacer` and fixes row spacing at 12px (`--dsl-g-gap-md`; only `col` supports `gap`), so the previous `gap: 8` was silently ignored and produced an unknown-field warning. The settings-page preview now matches GenUI too: `row`/`grid` are fixed at 12px, `col` reads its own `gap`, and the spec root `gap` defaults to 16px.
- **Regression test**: the test calls `@deepseek-ai/dsh-settings`' own `volatileForm` / `projectForm` / `plainConfig` to reproduce the host projection, then decodes it the way the browser does and asserts that decoding succeeds; it also walks every built-in template and asserts that no `row` node carries a `gap`.

## Installation

### 1. Install GenUI

Check the GenUI version in the marketplace or on npm against your DSH runtime. Only use this command when the default npm version is compatible:

```sh
dsh plugin --profile web add @changfenhuang/dsh-genui
```

### 2. Install dsh-status-card

Copy the link to [dsh-status-card-0.4.1.tgz](https://github.com/liqiming-whu/dsh-status-card/releases/download/v0.4.1/dsh-status-card-0.4.1.tgz) into **Plugins → Add plugin**. Alternatively, download the tarball and run this in its directory:

```sh
dsh plugin --profile web add ./dsh-status-card-0.4.1.tgz
```

For Desktop, fully quit the app and replace `--profile web` with `--profile desktop` in both commands. Enable both plugins in the same profile.

Restart `dsh web` or the desktop app after installation and hard-refresh the browser page.

## Historical versions

`v0.3.1` is the historical version targeting DSH `0.2.0-rc.2` and includes the settings-page fixes described above; earlier versions such as `v0.2.1` also remain in the repository. Consult [Releases](https://github.com/liqiming-whu/dsh-status-card/releases) for the historical assets actually available.

## Usage

Open **Settings → Status Card** to enable the card, choose its language and template, or edit custom inline GenUI JSON. Click **Save title** after editing the title; save an empty title to restore the default. The preview marks unsaved drafts. Custom JSON must pass basic structural checks before saving; GenUI still handles chat rendering.

Browser language changes the settings interface only. The saved **Card language** controls the preview, built-in template language, and injected prompt. Opening settings does not overwrite it.

The Client uses ConfigForms from `@deepseek-ai/dsh-client-ui-settings/client` and retrieves the form through `ctx.configForms.get('status-card')`. Settings are persisted in the profile patch by plugin entry id, not in an independent Settings namespace.

**Saved settings take effect on subsequent model requests, including in existing conversations; no new conversation is required.** Installing the plugin still requires restarting `dsh web` or the desktop app and hard-refreshing the browser. Previously generated replies are not changed retroactively.

## Injection design

The plugin registers a system-prompt section through `ctx.systemPrompt.section()`. Every user-setting field in Config is marked `.volatile()`. During each prompt assembly, the Host reads current values through `entry.field.get()` (`field` stands for the relevant setting field) and builds the status-card instruction instead of caching an installation-time configuration snapshot. `sectionOrder` remains a plain number rather than a volatile setting field.

It does not call `agent.inject()`, register `systemPrompt.context()`, or append `user/message` / `assistant/message` events, so the formatting instruction does not accumulate in conversation history.

## Development and tests

```sh
git clone https://github.com/liqiming-whu/dsh-status-card.git
cd dsh-status-card
pnpm install --frozen-lockfile
pnpm run check
pnpm pack
```

Tests cover non-history prompt injection, the Web settings bundle, the host projection and browser decode regression for volatile fields (`volatileForm` / `projectForm` / `plainConfig`), templates A–F, custom JSON validation, client-bundle purity, and Host/browser builds.

## Preview note

The settings preview is implemented locally rather than importing GenUI client values across plugin boundaries, preserving DSH client-bundle purity. Real conversation `dsh-ui` fences are rendered by GenUI.

## License

[MIT](./LICENSE)
