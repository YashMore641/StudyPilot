import { defineBackend } from '@aws-amplify/backend'
import { auth } from './auth/resource'
import { data } from './data/resource'
import { storage } from './storage/resource'
import { studyRecovery } from './functions/study-recovery/resource'

defineBackend({
  auth,
  data,
  storage,
  studyRecovery,
})
