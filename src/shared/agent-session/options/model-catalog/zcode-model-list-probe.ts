import type { CommitMessageModel } from '../../../source-control/ai/generation/commit-message-agent-spec'
import { labelFromModelId } from './model-id-label'

export const ZCODE_MODEL_LIST_ARGS = ['models', '--json']

function isJsonObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function field(value: unknown, key: string): unknown {
  return isJsonObject(value) ? value[key] : undefined
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

/** `zcode models --json`: ZCode's own model options and the selection a launch without `--model` runs. */
export function parseZcodeModelList(stdout: string): CommitMessageModel[] {
  let listing: unknown
  try {
    listing = JSON.parse(stdout.trim())
  } catch {
    return []
  }
  const rows: unknown = field(listing, 'models')
  if (!Array.isArray(rows)) {
    return []
  }
  const defaultRef = field(listing, 'defaultSelection')
  const defaultId = modelSelector(defaultRef)
  const byId = new Map<string, CommitMessageModel>()
  for (const row of rows) {
    // A disabled row names a model this account cannot run.
    if (text(field(row, 'disabledReason'))) {
      continue
    }
    const id = modelSelector(field(row, 'ref'))
    if (!id || byId.has(id)) {
      continue
    }
    const reasoning = field(row, 'reasoning')
    const levels: unknown = field(reasoning, 'levels')
    const thinkingLevels = Array.isArray(levels)
      ? levels.flatMap((level) => {
          const value = text(field(level, 'value'))
          const label = text(field(level, 'label'))
          if (!value) {
            return []
          }
          // ZCode names a level by its value; one Orca does not translate reads better capitalized.
          return [
            {
              id: value,
              label:
                label && label !== value ? label : value.charAt(0).toUpperCase() + value.slice(1)
            }
          ]
        })
      : []
    const declaredDefault = text(field(reasoning, 'defaultLevel'))
    const contextWindow = field(row, 'contextWindow')
    const description = text(field(row, 'description')) || text(field(row, 'providerLabel'))
    byId.set(id, {
      id,
      label: text(field(row, 'label')) || labelFromModelId(id),
      ...(description ? { description } : {}),
      ...(typeof contextWindow === 'number' && Number.isFinite(contextWindow) && contextWindow > 0
        ? { contextWindowTokens: contextWindow }
        : {}),
      ...(id === defaultId ? { isDefault: true } : {}),
      ...(thinkingLevels.length
        ? {
            thinkingLevels,
            ...(thinkingLevels.some((level) => level.id === declaredDefault)
              ? { defaultThinkingLevel: declaredDefault }
              : {})
          }
        : {})
    })
  }
  return [...byId.values()]
}

/** The `provider/model` selector that `--model` takes, or null when either half is missing. */
function modelSelector(ref: unknown): string | null {
  const provider = text(field(ref, 'providerId'))
  const model = text(field(ref, 'modelId'))
  return provider && model ? `${provider}/${model}` : null
}
