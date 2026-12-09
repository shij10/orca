import { agentChoiceCliApply } from '../../../agent-launch/choices/agent-choice-cli-apply'
import type { CommitMessageModelCapability } from '../../../source-control/ai/generation/commit-message-agent-spec'
import type {
  AgentSessionOptionCatalog,
  CatalogModel,
  CatalogOption
} from './agent-session-option-catalog-types'
import { parseZcodeModelList } from '../model-catalog/zcode-model-list-probe'

const ZCODE_EFFORT: CatalogOption = {
  id: 'effort',
  label: 'Reasoning effort',
  category: 'thought_level',
  kind: {
    type: 'select',
    // A listed model offers its own subset; this is every level a launch may name for one.
    choices: [
      { value: 'none', label: 'None' },
      { value: 'disabled', label: 'Disabled' },
      { value: 'low', label: 'Low' },
      { value: 'medium', label: 'Medium' },
      { value: 'high', label: 'High' },
      { value: 'xhigh', label: 'Extra high' },
      { value: 'max', label: 'Max' }
    ],
    // ZCode applies the model's own default level when the value names none.
    defaultValue: ''
  },
  apply: { composedIntoModel: true }
}

/** A listed model offers only the levels `zcode models` names for it. */
export function zcodeListedEffort(
  model: Pick<CommitMessageModelCapability, 'thinkingLevels' | 'defaultThinkingLevel'>
): CatalogOption[] {
  const levels = model.thinkingLevels ?? []
  if (!levels.length) {
    return []
  }
  return [
    {
      ...ZCODE_EFFORT,
      kind: {
        type: 'select',
        choices: levels.map(({ id, label }) => ({ value: id, label })),
        // ZCode runs this level when `--model` names none.
        defaultValue: model.defaultThinkingLevel ?? ''
      }
    }
  ]
}

function parseZcodeCatalogModels(stdout: string): CatalogModel[] {
  return parseZcodeModelList(stdout).map((model) => ({
    ...model,
    options: zcodeListedEffort(model)
  }))
}

export const ZCODE_SESSION_OPTION_CATALOG: AgentSessionOptionCatalog = {
  supportsWorkerLaunchPreferences: true,
  hostListingNamesConfiguredModel: true,
  // ZCode lists what the signed-in account may run; seed none and discover picker rows.
  models: [],
  modelApply: {
    ...agentChoiceCliApply(
      'zcode',
      [{ kind: 'value', names: ['--model'], lift: 'separate-and-long-equals' }],
      '--model'
    )
  },
  // Saved model IDs remain launch selections even when discovery no longer lists them.
  discoveredModelsAreAuthoritative: true,
  unknownModelOptions: [ZCODE_EFFORT],
  composeModelValue: (modelId, values) =>
    typeof values.effort === 'string' && values.effort ? `${modelId}$${values.effort}` : modelId,
  listModels: { command: 'zcode models --json', parse: parseZcodeCatalogModels }
}
