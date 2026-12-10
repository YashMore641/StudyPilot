import { useState } from 'react'
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  Check,
  ChevronRight,
  CircleHelp,
  Clock3,
  FileText,
  ShieldCheck,
  Sparkles,
  Target,
} from 'lucide-react'

type LandingPageProps = {
  onGetStarted: () => void
  onSignIn: () => void
}

export function LandingPage({ onGetStarted, onSignIn }: LandingPageProps) {
  const [today] = useState(() => new Date())

  return (
    <div className="landing-page">
      <header className="landing-header">
        <a className="brand" href="#home" aria-label="StudyPilot home">
          <span className="brand-mark"><BookOpen size={18} /></span>
          <span>StudyPilot</span>
        </a>
        <nav className="landing-nav" aria-label="Main navigation">
          <a href="#how-it-works">How it works</a>
          <a href="#features">Features</a>
        </nav>
        <div className="landing-actions">
          <button className="button button-quiet" onClick={onSignIn}>Sign in</button>
          <button className="button button-primary" onClick={onGetStarted}>
            Get started <ArrowRight size={15} />
          </button>
        </div>
      </header>

      <main>
        <section className="landing-hero" id="home">
          <div className="landing-hero-copy">
            <div className="eyebrow"><span className="status-dot" /> A calmer way to study</div>
            <h1>Make a plan.<br /><span>Find your focus.</span></h1>
            <p className="landing-lede">
              Turn your syllabus into a study plan that fits your life. Know what to study today,
              feel ready for exam day, and make steady progress along the way.
            </p>
            <div className="landing-hero-actions">
              <button className="button button-primary button-large" onClick={onGetStarted}>
                Plan your semester <ArrowRight size={16} />
              </button>
              <a className="text-link" href="#how-it-works">See how it works <ChevronRight size={15} /></a>
            </div>
            <div className="landing-proof">
              <ShieldCheck size={16} />
              <span>Your study materials stay private to your account</span>
            </div>
          </div>

          <div className="hero-preview" aria-label="StudyPilot dashboard preview">
            <div className="preview-topbar">
              <div className="preview-brand"><span className="brand-mark small"><BookOpen size={13} /></span> StudyPilot</div>
              <div className="preview-date">{new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric' }).format(today).toUpperCase()}</div>
            </div>
            <div className="preview-content">
              <div className="preview-welcome">
                <div><span className="muted-label">{new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' }).format(today).toUpperCase()}</span><h2>Good morning, Alex</h2></div>
                <span className="preview-avatar">AM</span>
              </div>
              <div className="preview-exam">
                <div className="preview-exam-icon"><CalendarDays size={17} /></div>
                <div><span className="muted-label">NEXT EXAM · BIOLOGY</span><strong>5 days to go</strong></div>
                <span className="preview-progress">68% ready</span>
              </div>
              <div className="preview-columns">
                <div className="preview-panel">
                  <div className="preview-panel-heading"><span>Today's plan</span><span className="preview-count">2 OF 3</span></div>
                  <div className="preview-task done"><span className="preview-check"><Check size={11} /></span><div><strong>Review lecture notes</strong><small>Biology · 30 min</small></div></div>
                  <div className="preview-task"><span className="preview-empty-check" /><div><strong>Practice problems</strong><small>Statistics · 45 min</small></div></div>
                  <div className="preview-task"><span className="preview-empty-check" /><div><strong>Read chapter 8</strong><small>World History · 25 min</small></div></div>
                </div>
                <div className="preview-panel preview-progress-panel">
                  <div className="preview-panel-heading"><span>Syllabus progress</span><span>68%</span></div>
                  <div className="preview-big-number">18 <span>/ 26 topics</span></div>
                  <div className="progress-track"><span style={{ width: '68%' }} /></div>
                  <div className="preview-subject-row"><i className="subject-dot blue-dot" /> Biology <b>72%</b></div>
                  <div className="preview-subject-row"><i className="subject-dot green-dot" /> Statistics <b>58%</b></div>
                  <div className="preview-subject-row"><i className="subject-dot amber-dot" /> History <b>75%</b></div>
                </div>
              </div>
              <div className="preview-ai-note"><Sparkles size={14} /><span>Your plan makes room for a 15-minute review before the exam.</span></div>
            </div>
          </div>
        </section>

        <section className="landing-trust" aria-label="StudyPilot benefits">
          <span>LESS LAST-MINUTE CRAMMING</span><i />
          <span>A PLAN THAT ADAPTS</span><i />
          <span>PROGRESS YOU CAN SEE</span>
        </section>

        <section className="landing-section" id="how-it-works">
          <div className="section-intro">
            <span className="eyebrow">A little structure goes a long way</span>
            <h2>From syllabus to done.</h2>
            <p>Spend less time figuring out where to start and more time learning what matters.</p>
          </div>
          <div className="steps-grid">
            <article className="step-card">
              <span className="step-number">01</span><FileText size={20} />
              <h3>Bring your syllabus</h3>
              <p>Upload a PDF and organize courses, units, and topics in one clear place.</p>
            </article>
            <article className="step-card">
              <span className="step-number">02</span><CalendarDays size={20} />
              <h3>Get a realistic plan</h3>
              <p>Build a weekly timetable around your exam dates and available study hours.</p>
            </article>
            <article className="step-card">
              <span className="step-number">03</span><Target size={20} />
              <h3>Keep moving forward</h3>
              <p>Track progress, recover from missed sessions, and ask questions as you learn.</p>
            </article>
          </div>
        </section>

        <section className="landing-feature-band" id="features">
          <div className="feature-band-copy">
            <span className="eyebrow">Built for real student schedules</span>
            <h2>Plans change.<br />Your progress doesn't have to.</h2>
            <p>When a study session slips, StudyPilot helps you rebalance the week around what is still ahead—not start over.</p>
            <button className="button button-secondary" onClick={onGetStarted}>Explore your dashboard <ArrowRight size={15} /></button>
          </div>
          <div className="feature-list">
            <div><span className="feature-icon"><Clock3 size={17} /></span><div><strong>Time-aware schedules</strong><p>Keep study sessions sized to your available hours.</p></div></div>
            <div><span className="feature-icon"><Sparkles size={17} /></span><div><strong>Help when you're stuck</strong><p>Get clear explanations and practice questions grounded in your materials.</p></div></div>
            <div><span className="feature-icon"><CircleHelp size={17} /></span><div><strong>Progress without pressure</strong><p>See what's done, what's next, and where to focus.</p></div></div>
          </div>
        </section>

        <section className="landing-cta">
          <div><span className="eyebrow">Make this semester feel manageable</span><h2>Start with one good study plan.</h2></div>
          <button className="button button-primary button-large" onClick={onGetStarted}>Get started <ArrowRight size={16} /></button>
        </section>
      </main>
      <footer className="landing-footer">
        <a className="brand" href="#home"><span className="brand-mark"><BookOpen size={16} /></span><span>StudyPilot</span></a>
        <span>Thoughtful tools for focused learning.</span>
        <span>© 2026 StudyPilot</span>
      </footer>
    </div>
  )
}
