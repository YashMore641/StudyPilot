import { defineStorage } from '@aws-amplify/backend'

export const storage = defineStorage({
  name: 'studyPilotMaterials',
  access: (allow) => ({
    'study-materials/{entity_id}/*': [
      allow.entity('identity').to(['read', 'write', 'delete']),
    ],
  }),
})
