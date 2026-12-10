import { lazy, Suspense, useState } from 'react'
import { LandingPage } from './pages/LandingPage'
import { hasAmplifyBackend } from './lib/backendStatus'
import './App.css'

const WorkspaceApp = lazy(() => import('./pages/WorkspaceApp'))

function WorkspaceLoader() {
  return <main className="workspace-loading" aria-live="polite">Loading your study space…</main>
}

function App() {
  const [showWorkspace, setShowWorkspace] = useState(false)
  const [requestAuth, setRequestAuth] = useState(false)

  const getStarted = () => {
    if (hasAmplifyBackend) setRequestAuth(true)
    else setShowWorkspace(true)
  }

  if (requestAuth && hasAmplifyBackend) {
    return (
      <Suspense fallback={<WorkspaceLoader />}>
        <WorkspaceApp
          authRequired
          onHome={() => setRequestAuth(false)}
          onAuthSignOut={() => setRequestAuth(false)}
        />
      </Suspense>
    )
  }

  if (showWorkspace) {
    return (
      <Suspense fallback={<WorkspaceLoader />}>
        <WorkspaceApp onHome={() => setShowWorkspace(false)} />
      </Suspense>
    )
  }

  return <LandingPage onGetStarted={getStarted} onSignIn={getStarted} />
}

export default App
