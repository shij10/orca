import { describe, expect, it } from 'vitest'
import { parseZcodeModelList } from './zcode-model-list-probe'

describe('parseZcodeModelList', () => {
  it('keeps runnable provider/model rows with their levels and marks the configured default', () => {
    const properties = {
      inputFormat: {
        supportsText: true,
        supportsImage: true,
        supportsVideo: true,
        supportsAudio: false,
        supportsPdf: true
      },
      outputFormat: { supportsText: true }
    }
    const rows = parseZcodeModelList(
      JSON.stringify({
        models: [
          {
            ref: {
              providerId: 'account:bigmodel-individual-coding-plan',
              modelId: 'GLM-5.4'
            },
            label: 'GLM-5.4',
            providerLabel: 'BigModel Individual Coding Plan',
            description: 'Frontier model',
            contextWindow: 500000,
            reasoning: {
              levels: [
                { value: 'low', label: 'low' },
                { value: 'high', label: 'high' },
                { value: 'max', label: 'Maximum' }
              ],
              defaultLevel: 'max'
            },
            properties
          },
          {
            ref: { providerId: '9c1d2e3f', modelId: 'relay-flash' },
            label: 'relay-flash',
            providerLabel: 'relay',
            reasoning: {
              levels: [
                { value: 'disabled', label: 'disabled' },
                { value: 'low', label: 'low' }
              ],
              defaultLevel: 'max'
            },
            properties
          },
          {
            ref: { providerId: '4b5a6c7d', modelId: 'vendor/model-x' },
            label: 'vendor/model-x',
            providerLabel: 'vendor',
            properties
          },
          {
            ref: { providerId: '9c1d2e3f', modelId: 'relay-flash' },
            label: 'relay-flash',
            properties
          },
          {
            ref: { providerId: '4b5a6c7d', modelId: 'retired' },
            label: 'Retired',
            disabledReason: 'Plan required',
            properties
          }
        ],
        defaultSelection: {
          providerId: 'account:bigmodel-individual-coding-plan',
          modelId: 'GLM-5.4'
        }
      })
    )
    expect(rows).toEqual([
      {
        id: 'account:bigmodel-individual-coding-plan/GLM-5.4',
        label: 'GLM-5.4',
        description: 'Frontier model',
        contextWindowTokens: 500000,
        isDefault: true,
        thinkingLevels: [
          { id: 'low', label: 'Low' },
          { id: 'high', label: 'High' },
          { id: 'max', label: 'Maximum' }
        ],
        defaultThinkingLevel: 'max'
      },
      {
        id: '9c1d2e3f/relay-flash',
        label: 'relay-flash',
        description: 'relay',
        thinkingLevels: [
          { id: 'disabled', label: 'Disabled' },
          { id: 'low', label: 'Low' }
        ]
      },
      {
        id: '4b5a6c7d/vendor/model-x',
        label: 'vendor/model-x',
        description: 'vendor'
      }
    ])
  })
})
