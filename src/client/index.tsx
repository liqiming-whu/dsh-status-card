import React, { useMemo, useRef, useState, useSyncExternalStore } from 'react'
import type { Context } from '@deepseek-ai/cordis'
import type { ConfigForm } from '@deepseek-ai/dsh-client-ui-settings/client'
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import { detectPreferredLocale } from '../locale.ts'
import {
  createTemplateSpec,
  defaultCardTitle,
  DEFAULT_CUSTOM_TEMPLATE,
  getTemplateOptions,
  MAX_CARD_TITLE_LENGTH,
  normalizeCardTitle,
  resolveCardTitle,
  type Locale,
  type TemplateId,
} from '../templates.ts'
import type { StatusCardSettings } from '../index.ts'
import { StatusCardPreview } from './preview.tsx'

const defaults: StatusCardSettings = {
  enabled: true,
  locale: 'zh',
  cardTitle: 'AI 状态',
  template: 'bootstrap',
  customTemplate: DEFAULT_CUSTOM_TEMPLATE,
}

const messages = {
  zh: {
    title: '状态卡片',
    description: '在每次 Agent 回复开头注入 dsh-ui 状态卡片格式要求。注入位于系统提示组装层，不写入对话历史。',
    prerequisite: '使用前请先安装并启用与本机 DSH 匹配的 @changfenhuang/dsh-genui；否则聊天中的 dsh-ui 围栏不会渲染。',
    enabled: '启用回复状态卡片',
    cardLocale: '卡片语言',
    cardTitle: '卡片标题',
    saveTitle: '保存标题',
    titleHint: '留空并保存可恢复默认标题。',
    template: '模板',
    customJson: '自定义 dsh-ui JSON',
    saveCustom: '保存自定义模板',
    saving: '正在保存…',
    saved: '已保存，将在后续模型请求中生效。',
    saveFailed: '保存失败，请检查连接或配置权限后重试。',
    titleOverride: '根标题由上方“卡片标题”统一覆盖。仅校验基本结构，聊天渲染以 GenUI 为准。',
    preview: '实时渲染预览',
    draftPreview: '草稿预览 · 尚未保存',
    disabledPreview: '状态卡片已关闭；预览仅用于查看样式。',
    previewLabel: '状态卡片预览',
  },
  en: {
    title: 'Status Card',
    description: 'Inject a dsh-ui status-card format requirement at the start of every agent reply. The instruction is assembled in the system prompt and is not written to conversation history.',
    prerequisite: 'Install and enable the @changfenhuang/dsh-genui build matching this DSH runtime first; otherwise dsh-ui fences in the conversation cannot render.',
    enabled: 'Enable reply status cards',
    cardLocale: 'Card language',
    cardTitle: 'Card title',
    saveTitle: 'Save title',
    titleHint: 'Clear the field and save to restore the default title.',
    template: 'Template',
    customJson: 'Custom dsh-ui JSON',
    saveCustom: 'Save custom template',
    saving: 'Saving…',
    saved: 'Saved. The change applies to subsequent model requests.',
    saveFailed: 'Could not save. Check the connection or configuration permissions and retry.',
    titleOverride: 'The “Card title” field above overrides the root title. Only basic structure is checked; chat rendering is handled by GenUI.',
    preview: 'Live rendered preview',
    draftPreview: 'Draft preview · Not saved',
    disabledPreview: 'Status cards are disabled; the preview only shows the style.',
    previewLabel: 'Status card preview',
  },
} as const

const sectionStyle: React.CSSProperties = {
  maxWidth: 820,
  display: 'flex',
  flexDirection: 'column',
  gap: 14,
}

const panelStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 10,
  padding: 14,
  border: '1px solid var(--dsw-alias-border-l2, #ccc)',
  borderRadius: 12,
}

/** Map a settings snapshot to the page. The Host alone decides writability. */
export function settingsViewState(snapshot: { value?: StatusCardSettings; writable: boolean }): {
  settings: StatusCardSettings
  writable: boolean
} {
  return { settings: snapshot.value ?? defaults, writable: snapshot.writable }
}

function StatusCardSettingsSection({ scope, browserLocale }: { scope: ConfigForm<StatusCardSettings>; browserLocale: Locale }) {
  const subscribe = useMemo(() => scope.subscribe.bind(scope), [scope])
  const getSnapshot = useMemo(() => scope.getSnapshot.bind(scope), [scope])
  const state = useSyncExternalStore(subscribe, getSnapshot)
  const { settings, writable } = settingsViewState(state)
  const text = messages[browserLocale]
  const cardLocale = settings.locale
  const templateOptions = getTemplateOptions(browserLocale)
  // Following the snapshot only while there is no local edit prevents a remote
  // update from erasing the draft. Keep raw input (including spaces) while typing.
  const [titleEdit, setTitleEdit] = useState<string>()
  const [customEdit, setCustomEdit] = useState<string>()
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'saveFailed'>('idle')
  const inFlight = useRef(false)
  const locked = !writable || saveState === 'saving'
  const titleDraft = titleEdit ?? settings.cardTitle
  const customDraft = customEdit ?? settings.customTemplate
  const titleDirty = titleDraft !== settings.cardTitle
  const customDirty = settings.template === 'custom' && customDraft !== settings.customTemplate
  const title = resolveCardTitle(titleDraft, cardLocale)

  const save = async <K extends keyof StatusCardSettings>(key: K, value: StatusCardSettings[K]) => {
    if (!writable || inFlight.current) return
    inFlight.current = true
    setSaveState('saving')
    try {
      if (await scope.set(key, value)) {
        if (key === 'cardTitle') setTitleEdit(undefined)
        if (key === 'customTemplate') setCustomEdit(undefined)
        setSaveState('saved')
      } else {
        setSaveState('saveFailed')
      }
    } catch {
      setSaveState('saveFailed')
    } finally {
      inFlight.current = false
    }
  }

  let preview: React.ReactNode
  let previewError = ''
  try {
    const previewSpec = createTemplateSpec(settings.template, title, customDraft, cardLocale)
    preview = <StatusCardPreview spec={previewSpec} locale={browserLocale} />
  } catch (error) {
    previewError = error instanceof Error ? error.message : String(error)
    preview = null
  }

  return (
    <section style={sectionStyle} lang={browserLocale === 'zh' ? 'zh-CN' : 'en'}>
      <div>
        <h2 style={{ margin: 0 }}>{text.title}</h2>
        <p style={{ marginBottom: 0 }}>{text.description}</p>
        <p role="note" style={{ marginBottom: 0, color: 'var(--dsw-alias-color-warning, #a66)' }}>{text.prerequisite}</p>
      </div>

      <div style={panelStyle}>
        <label>
          <input
            type="checkbox"
            checked={settings.enabled}
            disabled={locked}
            onChange={event => void save('enabled', event.target.checked)}
          />{' '}
          {text.enabled}
        </label>

        <label>
          {text.cardLocale}
          <select
            value={cardLocale}
            disabled={locked}
            onChange={event => void save('locale', event.target.value as Locale)}
            style={{ display: 'block', width: '100%', marginTop: 6 }}
          >
            <option value="zh" lang="zh-CN">中文</option>
            <option value="en" lang="en">English</option>
          </select>
        </label>

        <div>
          <label>
            {text.cardTitle}
            <input
              value={titleDraft}
              disabled={locked}
              maxLength={MAX_CARD_TITLE_LENGTH}
              placeholder={defaultCardTitle(cardLocale)}
              onChange={event => { setTitleEdit(event.target.value); setSaveState('idle') }}
              style={{ display: 'block', width: '100%', marginTop: 6 }}
            />
          </label>
          <button type="button" disabled={locked || !titleDirty} onClick={() => void save('cardTitle', normalizeCardTitle(titleDraft))} style={{ marginTop: 6, marginRight: 8 }}>
            {text.saveTitle}
          </button>
          <small>{text.titleHint}</small>
        </div>

        <label>
          {text.template}
          <select
            value={settings.template}
            disabled={locked}
            onChange={event => void save('template', event.target.value as TemplateId)}
            style={{ display: 'block', width: '100%', marginTop: 6 }}
          >
            {templateOptions.map(option => (
              <option key={option.id} value={option.id}>{option.label} · {option.description}</option>
            ))}
          </select>
        </label>

        {settings.template === 'custom' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <label>
              {text.customJson}
              <textarea
                value={customDraft}
                disabled={locked}
                rows={12}
                spellCheck={false}
                onChange={event => { setCustomEdit(event.target.value); setSaveState('idle') }}
                style={{ display: 'block', width: '100%', marginTop: 6, fontFamily: 'ui-monospace, monospace' }}
              />
            </label>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <button type="button" disabled={locked || !customDirty || Boolean(previewError)} onClick={() => void save('customTemplate', customDraft)}>
                {text.saveCustom}
              </button>
              <small>{text.titleOverride}</small>
            </div>
            {previewError && <div role="alert" lang={cardLocale} style={{ color: 'var(--dsw-alias-color-danger, #d33)' }}>{previewError}</div>}
          </div>
        )}
        {saveState !== 'idle' && <div role={saveState === 'saveFailed' ? 'alert' : 'status'}>{text[saveState]}</div>}
      </div>

      <div style={panelStyle}>
        <strong>{text.preview}</strong>
        {(titleDirty || customDirty) && <small>{text.draftPreview}</small>}
        {!settings.enabled && <small>{text.disabledPreview}</small>}
        {!previewError && <div aria-label={text.previewLabel} lang={cardLocale}>{preview}</div>}
      </div>
    </section>
  )
}

export const inject = ['slots', 'configForms']

export function apply(ctx: Context): void {
  // Browser preference only localizes the settings chrome. The configured
  // card locale stays untouched until the user explicitly changes it.
  const browserLocale = detectPreferredLocale(globalThis.navigator?.languages, globalThis.navigator?.language)
  const scope = ctx.configForms.get<StatusCardSettings>('status-card')
  ctx.effect(() => ctx.configForms.whileServed(['status-card'], () =>
    ctx.slots.inject('settings.section', () => ctx.slots.register({
      name: 'settings.section',
      id: 'status-card',
      order: 36,
      label: () => messages[browserLocale].title,
      inject: () => ({ scope, browserLocale }),
    }, StatusCardSettingsSection))))
}
