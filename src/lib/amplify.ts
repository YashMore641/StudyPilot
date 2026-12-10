import { Amplify } from 'aws-amplify'
import { generateClient } from 'aws-amplify/api'
import { createAIHooks } from '@aws-amplify/ui-react-ai'
import type { Schema } from '../../amplify/data/resource'
import outputs from '../../amplify_outputs.json'
import { hasAmplifyBackend } from './backendStatus'

export { hasAmplifyBackend } from './backendStatus'

if (hasAmplifyBackend) {
  Amplify.configure(outputs)
}

export const dataClient = generateClient<Schema>({ authMode: 'userPool' })
export const { useAIConversation, useAIGeneration } = createAIHooks(dataClient)
