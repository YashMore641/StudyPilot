import outputs from '../../amplify_outputs.json'

type AmplifyOutputs = {
  auth?: { user_pool_id?: string }
  data?: { url?: string }
}

const backendOutputs = outputs as AmplifyOutputs

export const hasAmplifyBackend = Boolean(
  backendOutputs.auth?.user_pool_id && backendOutputs.data?.url,
)
