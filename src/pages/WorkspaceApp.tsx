import { useState } from 'react'
import { Authenticator } from '@aws-amplify/ui-react'
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  PanelLeftClose,
  Settings,
  X,
} from 'lucide-react'
import { DashboardPage, SyllabusPage, PlannerPage, AssistantPage, AnalyticsPage, SettingsPage } from './WorkspacePages'
import { useStudyData } from '../hooks/useStudyData'
import { hasAmplifyBackend } from '../lib/amplify'

type PageId = 'dashboard' | 'syllabus' | 'planner' | 'assistant' | 'analytics' | 'settings'

const navigation: { id: PageId; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
  { id: 'syllabus', label: 'Syllabus', icon: BookOpen },
  { id: 'planner', label: 'Study planner', icon: CalendarDays },
  { id: 'assistant', label: 'Study assistant', icon: MessageSquareText },
  { id: 'analytics', label: 'Performance', icon: BarChart3 },
]

const pageTitles: Record<PageId, string> = {
  dashboard: 'Overview',
  syllabus: 'Syllabus',
  planner: 'Study planner',
  assistant: 'Study assistant',
  analytics: 'Performance',
  settings: 'Profile & settings',
}

function WorkspaceShell({
  onHome,
  userName,
  onSignOut,
}: {
  onHome: () => void
  userName?: string
  onSignOut?: () => void
}) {
  const [page, setPage] = useState<PageId>('dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [currentDate] = useState(() => new Date())
  const store = useStudyData()
  const pageProps = { store }

  const currentPage = (() => {
    switch (page) {
      case 'syllabus': return <SyllabusPage {...pageProps} />
      case 'planner': return <PlannerPage {...pageProps} />
      case 'assistant': return <AssistantPage {...pageProps} />
      case 'analytics': return <AnalyticsPage {...pageProps} />
      case 'settings': return <SettingsPage {...pageProps} />
      default: return <DashboardPage {...pageProps} />
    }
  })()

  const selectPage = (nextPage: PageId) => {
    setPage(nextPage)
    setSidebarOpen(false)
  }

  return (
    <div className="workspace">
      {sidebarOpen && <button className="mobile-backdrop" aria-label="Close navigation" onClick={() => setSidebarOpen(false)} />}
      <aside className={`workspace-sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-brand-row">
          <button className="brand sidebar-brand" onClick={onHome} aria-label="Go to StudyPilot home">
            <span className="brand-mark"><BookOpen size={17} /></span><span>StudyPilot</span>
          </button>
          <button className="icon-button sidebar-collapse" aria-label="Close navigation" onClick={() => setSidebarOpen(false)}><PanelLeftClose size={16} /></button>
          <button className="icon-button sidebar-close" aria-label="Close navigation" onClick={() => setSidebarOpen(false)}><X size={17} /></button>
        </div>
        <div className="workspace-selector"><span className="workspace-selector-mark">A</span><span><strong>My semester</strong><small>Personal workspace</small></span><ChevronRight size={14} /></div>
        <div className="sidebar-section-label">STUDY SPACE</div>
        <nav className="sidebar-nav" aria-label="Study navigation">
          {navigation.map(({ id, label, icon: Icon }) => (
            <button key={id} className={`sidebar-link ${page === id ? 'active' : ''}`} onClick={() => selectPage(id)}>
              <Icon size={17} strokeWidth={1.8} /><span>{label}</span>
              {id === 'planner' && <span className="nav-count">{store.data.tasks.filter((task) => !task.completed).length}</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-section-label sidebar-section-spaced">ACCOUNT</div>
        <nav className="sidebar-nav" aria-label="Account navigation">
          <button className={`sidebar-link ${page === 'settings' ? 'active' : ''}`} onClick={() => selectPage('settings')}><Settings size={17} strokeWidth={1.8} /><span>Profile & settings</span></button>
          <a className="sidebar-link" href="mailto:support@studypilot.example"><CircleHelp size={17} strokeWidth={1.8} /><span>Help & support</span></a>
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-exam-note"><div><CalendarDays size={15} /><strong>Next exam</strong></div><span>{store.data.exams[0]?.title ?? 'Add an exam to get started'}</span><small>{store.data.exams[0] ? `${Math.max(0, Math.ceil((new Date(store.data.exams[0].examDate).getTime() - currentDate.getTime()) / 86_400_000))} days away` : 'Your dates will show here'}</small></div>
          <div className="sidebar-user">
            <span className="user-avatar">{(userName ?? store.data.settings.displayName).slice(0, 1).toUpperCase()}</span>
            <span className="sidebar-user-details"><strong>{userName ?? store.data.settings.displayName}</strong><small>{hasAmplifyBackend ? 'Student account' : 'Demo workspace'}</small></span>
            {onSignOut ? <button className="icon-button signout-button" onClick={onSignOut} aria-label="Sign out"><LogOut size={15} /></button> : <button className="icon-button signout-button" onClick={onHome} aria-label="Return to landing page"><ChevronLeft size={16} /></button>}
          </div>
        </div>
      </aside>

      <div className="workspace-main">
        <header className="workspace-topbar">
          <button className="mobile-menu-button" onClick={() => setSidebarOpen(true)} aria-label="Open navigation"><Menu size={19} /></button>
          <div className="breadcrumbs"><span>Study space</span><ChevronRight size={14} /><strong>{pageTitles[page]}</strong></div>
          <div className="topbar-right">
            {!hasAmplifyBackend && <span className="demo-badge"><i /> Demo mode</span>}
            <span className="topbar-divider" />
            <button className="topbar-date" onClick={() => selectPage('planner')}><CalendarDays size={15} />{new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(currentDate)}</button>
            <button className="topbar-avatar" onClick={() => selectPage('settings')} aria-label="Open profile settings">{(userName ?? store.data.settings.displayName).slice(0, 1).toUpperCase()}</button>
          </div>
        </header>
        <main className="workspace-content">
          {store.error && <div className="error-banner" role="alert"><span>{store.error}</span><button onClick={() => store.setError(null)} aria-label="Dismiss error"><X size={15} /></button></div>}
          {store.loading && <div className="loading-banner"><span className="loading-dot" />Loading your private study data…</div>}
          {currentPage}
          <footer className="workspace-footer"><span>StudyPilot · Your semester, one step at a time</span><span>Light theme · Private by design</span></footer>
        </main>
      </div>
    </div>
  )
}

export default function WorkspaceApp({
  authRequired = false,
  onHome,
  onAuthSignOut,
}: {
  authRequired?: boolean
  onHome: () => void
  onAuthSignOut?: () => void
}) {
  if (!authRequired || !hasAmplifyBackend) {
    return <WorkspaceShell onHome={onHome} />
  }

  return (
    <Authenticator>
      {({ user, signOut }) => (
        <WorkspaceShell
          userName={user?.signInDetails?.loginId}
          onHome={() => {
            signOut?.()
            onHome()
          }}
          onSignOut={() => {
            signOut?.()
            onAuthSignOut?.()
          }}
        />
      )}
    </Authenticator>
  )
}
