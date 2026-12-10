import { defineFunction } from '@aws-amplify/backend'

export const studyRecovery = defineFunction({
  name: 'study-recovery',
  entry: './handler.ts',
})
