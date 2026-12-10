import { useMemo, useState } from 'react'
import {
  ArrowDownRight,
  ArrowRight,
  BookOpen,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  Circle,
  Clock3,
  FileText,
  ListFilter,
  LoaderCircle,
  MessageSquareText,
  Pencil,
  Plus,
  RefreshCw,
  Send,
  Sparkles,
  Upload,
} from 'lucide-react'
import { AIConversation } from '@aws-amplify/ui-react-ai'
import { fetchAuthSession } from 'aws-amplify/auth'
import { uploadData } from 'aws-amplify/storage'
import { dataClient, hasAmplifyBackend, useAIConversation } from '../lib/amplify'
import type { useStudyData } from '../hooks/useStudyData'
import type { StudyTask, Topic, TopicStatus } from '../types/study'

type StudyStore = ReturnType<typeof useStudyData>
type PageProps = {
  store: StudyStore
}

const dateLabel = (value: string, options?: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-US', options ?? { month: 'short', day: 'numeric' }).format(new Date(value))

const relativeDays = (value: string) => {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const date = new Date(value)
  date.setHours(0, 0, 0, 0)
  return Math.max(0, Math.ceil((date.getTime() - today.getTime()) / 86_400_000))
}

function getWeeklyActivity(sessions: StudyStore['data']['sessions']) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today)
    date.setDate(today.getDate() - 6 + index)
    return { date, hours: 0 }
  })

  for (const session of sessions) {
    const sessionDate = new Date(session.startedAt)
    sessionDate.setHours(0, 0, 0, 0)
    const day = days.find((item) => item.date.getTime() === sessionDate.getTime())
    if (day) day.hours += session.durationMinutes / 60
  }

  return {
    days,
    totalHours: days.reduce((total, day) => total + day.hours, 0),
  }
}

const subjectName = (store: StudyStore, id: string) =>
  store.data.subjects.find((subject) => subject.id === id)?.name ?? 'Course'

const subjectCode = (store: StudyStore, id: string) =>
  store.data.subjects.find((subject) => subject.id === id)?.courseCode ?? ''

function PageTitle({ eyebrow, title, description, action }: {
  eyebrow?: string
  title: string
  description?: string
  action?: React.ReactNode
}) {
  return (
    <div className="page-title-row">
      <div>
        {eyebrow && <div className="page-eyebrow">{eyebrow}</div>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {action && <div className="page-title-action">{action}</div>}
    </div>
  )
}

function ProgressBar({ value, color = 'blue' }: { value: number; color?: string }) {
  return <div className={`progress-track progress-${color}`}><span style={{ width: `${value}%` }} /></div>
}

function TaskRow({ task, store, compact = false }: { task: StudyTask; store: StudyStore; compact?: boolean }) {
  const [saving, setSaving] = useState(false)
  const toggle = async () => {
    setSaving(true)
    store.setError(null)
    try {
      await store.toggleTask(task.id)
    } catch (error) {
      store.setError(error instanceof Error ? error.message : 'Unable to update this task.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className={`task-row ${task.completed ? 'task-completed' : ''} ${compact ? 'task-row-compact' : ''}`}>
      <button className={`task-toggle ${task.completed ? 'is-checked' : ''}`} onClick={toggle} disabled={saving} aria-label={task.completed ? 'Mark task incomplete' : 'Mark task complete'}>
        {saving ? <LoaderCircle size={15} className="spin" /> : task.completed ? <Check size={14} /> : <Circle size={16} />}
      </button>
      <div className="task-main">
        <strong>{task.title}</strong>
        {!compact && <span>{task.description}</span>}
      </div>
      <span className="task-subject">{subjectName(store, task.subjectId)}</span>
      {!compact && <span className="task-duration"><Clock3 size={13} /> {task.durationMinutes} min</span>}
    </div>
  )
}

export function DashboardPage({ store }: PageProps) {
  const [today] = useState(() => new Date())
  const totalTopics = store.data.topics.length
  const completedTopics = store.data.topics.filter((topic) => topic.status === 'COMPLETED').length
  const completion = totalTopics ? Math.round((completedTopics / totalTopics) * 100) : 0
  const nextExam = [...store.data.exams].sort(
    (left, right) => new Date(left.examDate).getTime() - new Date(right.examDate).getTime(),
  )[0]
  const todayKey = today.toDateString()
  const todayTasks = store.data.tasks.filter(
    (task) => new Date(task.scheduledAt).toDateString() === todayKey,
  )
  const subjects = store.data.subjects.map((subject) => {
    const topics = store.data.topics.filter((topic) => topic.subjectId === subject.id)
    const done = topics.filter((topic) => topic.status === 'COMPLETED').length
    return { ...subject, progress: topics.length ? Math.round((done / topics.length) * 100) : 0, done, count: topics.length }
  })
  const activity = getWeeklyActivity(store.data.sessions)
  const maxHours = Math.max(1, ...activity.days.map((day) => day.hours))

  return (
    <div className="page-stack">
      <PageTitle
        eyebrow={new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' }).format(today).toUpperCase()}
        title={`Good morning, ${store.data.settings.displayName.split(' ')[0]}`}
        description="A clear plan makes room for steady progress."
      />

      {nextExam && (
        <section className="exam-banner">
          <div className="exam-banner-icon"><CalendarDays size={19} /></div>
          <div className="exam-banner-main">
            <span className="muted-label">UP NEXT · {subjectName(store, nextExam.subjectId).toUpperCase()}</span>
            <h2>{nextExam.title}</h2>
            <span>{dateLabel(nextExam.examDate, { weekday: 'long', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</span>
          </div>
          <div className="exam-countdown"><strong>{relativeDays(nextExam.examDate)}</strong><span>days left</span></div>
          <div className="exam-prep"><span>Preparation</span><strong>{completion}%</strong><ProgressBar value={completion} /></div>
        </section>
      )}

      <div className="stats-grid">
        <article className="stat-card">
          <div className="stat-label">Syllabus completed <BookOpen size={16} /></div>
          <div className="stat-value">{completion}<span>%</span></div>
          <div className="stat-foot">{completedTopics} of {totalTopics} topics finished</div>
          <ProgressBar value={completion} />
        </article>
        <article className="stat-card">
          <div className="stat-label">Study hours this week <Clock3 size={16} /></div>
          <div className="stat-value">{activity.totalHours.toFixed(1)}<span className="stat-unit">hrs</span></div>
          <div className="stat-foot positive"><Clock3 size={14} /> From completed study sessions</div>
        </article>
        <article className="stat-card">
          <div className="stat-label">Tasks for today <CheckCircle2 size={16} /></div>
          <div className="stat-value">{todayTasks.filter((task) => task.completed).length}<span>/{todayTasks.length}</span></div>
          <div className="stat-foot">{todayTasks.filter((task) => !task.completed).length} sessions still planned</div>
        </article>
        <article className="stat-card">
          <div className="stat-label">Topics to revisit <ArrowDownRight size={16} /></div>
          <div className="stat-value">{store.data.topics.filter((topic) => topic.difficulty === 'HARD' && topic.status !== 'COMPLETED').length}</div>
          <div className="stat-foot">Marked as challenging</div>
        </article>
      </div>

      <div className="dashboard-grid">
        <section className="panel today-panel">
          <div className="panel-heading">
            <div><h2>Today's study plan</h2><p>{todayTasks.length} sessions · {todayTasks.reduce((total, task) => total + task.durationMinutes, 0)} minutes</p></div>
            <span className="panel-date">{dateLabel(today.toISOString(), { month: 'short', day: 'numeric' })}</span>
          </div>
          {todayTasks.length ? (
            <div className="task-list">
              {todayTasks.map((task) => (
                <div className="scheduled-task" key={task.id}>
                  <span className="task-time">{dateLabel(task.scheduledAt, { hour: 'numeric', minute: '2-digit' })}</span>
                  <TaskRow task={task} store={store} compact />
                </div>
              ))}
            </div>
          ) : <div className="empty-state"><CheckCircle2 size={22} /><strong>Nothing scheduled for today</strong><span>Use your planner to add a focused study session.</span></div>}
        </section>

        <section className="panel weekly-panel">
          <div className="panel-heading"><div><h2>Study activity</h2><p>Your time, week by week</p></div><button className="icon-button" aria-label="More activity options"><ListFilter size={16} /></button></div>
          <div className="weekly-total"><strong>{activity.totalHours.toFixed(1)}</strong><span>hours in the last 7 days</span></div>
          <div className="bar-chart" aria-label="Study hours for the last seven days">
            {activity.days.map(({ date, hours }) => (
              <div className="bar-column" key={date.toDateString()}>
                <div className="bar-track"><span style={{ height: `${(hours / maxHours) * 100}%` }} /></div>
                <span>{new Intl.DateTimeFormat('en-US', { weekday: 'narrow' }).format(date)}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="panel subjects-panel">
          <div className="panel-heading"><div><h2>Subject progress</h2><p>Completed syllabus topics</p></div><span className="muted-label">{subjects.length} COURSES</span></div>
          <div className="subject-progress-list">
            {subjects.map((subject) => (
              <div className="subject-progress-item" key={subject.id}>
                <div className="subject-progress-title"><span><i className={`subject-dot ${subject.color}-dot`} />{subject.name}</span><strong>{subject.progress}%</strong></div>
                <ProgressBar value={subject.progress} color={subject.color} />
                <span className="subject-progress-meta">{subject.done} of {subject.count} topics</span>
              </div>
            ))}
          </div>
        </section>

        <section className="panel next-up-panel">
          <div className="panel-heading"><div><h2>Coming up</h2><p>Keep important dates in view</p></div><CalendarDays size={16} /></div>
          <div className="exam-list">
            {store.data.exams.slice(0, 3).map((exam) => (
              <div className="exam-list-item" key={exam.id}>
                <div className="exam-date-box"><strong>{new Date(exam.examDate).getDate()}</strong><span>{new Intl.DateTimeFormat('en-US', { month: 'short' }).format(new Date(exam.examDate))}</span></div>
                <div><strong>{exam.title}</strong><span>{subjectCode(store, exam.subjectId)} · {relativeDays(exam.examDate)} days</span></div>
                <ChevronDown size={15} />
              </div>
            ))}
          </div>
          <div className="panel-note"><Sparkles size={14} /><span>Your plan adjusts as you complete tasks.</span></div>
        </section>
      </div>
    </div>
  )
}

export function SyllabusPage({ store }: PageProps) {
  const [busy, setBusy] = useState(false)
  const [uploadName, setUploadName] = useState('')
  const [newSubject, setNewSubject] = useState('')
  const [subjectCode, setSubjectCode] = useState('')
  const [addingTopicTo, setAddingTopicTo] = useState<string | null>(null)
  const [newTopic, setNewTopic] = useState('')

  const onUpload = async (file?: File) => {
    if (!file) return
    setBusy(true)
    setUploadName(file.name)
    store.setError(null)
    try {
      const { extractPdfText } = await import('../lib/pdf')
      const extractedText = await extractPdfText(file)
      let storagePath = `local/${file.name}`
      if (hasAmplifyBackend) {
        const session = await fetchAuthSession()
        const identityId = session.identityId
        if (!identityId) throw new Error('Your account does not have a storage identity. Sign in again and retry.')
        storagePath = `study-materials/${identityId}/${crypto.randomUUID()}-${file.name}`
        await uploadData({
          path: storagePath,
          data: file,
          options: { contentType: 'application/pdf' },
        }).result

        await store.addMaterial({
          name: file.name,
          storagePath,
          extractedText,
          uploadedAt: new Date().toISOString(),
        })

        const analysis = await dataClient.generations.analyzeSyllabus({ syllabusText: extractedText })
        if (analysis.errors?.length) {
          throw new Error(analysis.errors.map((error) => error.message).join('; '))
        }
        for (const subject of analysis.data?.subjects ?? []) {
          if (!subject?.name) continue
          const createdSubject = await store.addSubject(subject.name, subject.courseCode ?? '')
          for (const unit of subject.units ?? []) {
            if (!unit?.name) continue
            for (const topicName of unit.topics ?? []) {
              if (!topicName) continue
              await store.addTopic({
                subjectId: createdSubject.id,
                name: topicName,
                unit: unit.name,
                difficulty: 'MEDIUM',
                status: 'NOT_STARTED',
              })
            }
          }
        }
      }

      if (!hasAmplifyBackend) {
        await store.addMaterial({
          name: file.name,
          storagePath,
          extractedText,
          uploadedAt: new Date().toISOString(),
        })
      }
    } catch (error) {
      store.setError(error instanceof Error ? error.message : 'Unable to process this syllabus.')
    } finally {
      setBusy(false)
    }
  }

  const addSubject = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!newSubject.trim()) return
    try {
      await store.addSubject(newSubject.trim(), subjectCode.trim())
      setNewSubject('')
      setSubjectCode('')
    } catch (error) {
      store.setError(error instanceof Error ? error.message : 'Unable to add this subject.')
    }
  }

  const addTopic = async (event: React.FormEvent<HTMLFormElement>, subjectId: string) => {
    event.preventDefault()
    if (!newTopic.trim()) return
    try {
      await store.addTopic({
        subjectId,
        name: newTopic.trim(),
        unit: 'New topics',
        difficulty: 'MEDIUM',
        status: 'NOT_STARTED',
      })
      setNewTopic('')
      setAddingTopicTo(null)
    } catch (error) {
      store.setError(error instanceof Error ? error.message : 'Unable to add this topic.')
    }
  }

  return (
    <div className="page-stack">
      <PageTitle eyebrow="YOUR COURSE MATERIALS" title="Syllabus" description="Keep every course, unit, and topic organized in one place." action={<button className="button button-primary" onClick={() => document.getElementById('syllabus-file')?.click()}><Upload size={15} /> Upload syllabus</button>} />
      <input id="syllabus-file" type="file" accept="application/pdf,.pdf" className="visually-hidden" onChange={(event) => void onUpload(event.target.files?.[0])} />
      <section className="upload-panel">
        <div className="upload-icon"><FileText size={19} /></div>
        <div className="upload-copy"><strong>Import a syllabus PDF</strong><span>StudyPilot extracts course structure and topics. PDF files up to 20 MB.</span>{uploadName && <small>{busy ? 'Processing' : 'Most recent'}: {uploadName}</small>}</div>
        <button className="button button-secondary" onClick={() => document.getElementById('syllabus-file')?.click()} disabled={busy}>{busy ? <><LoaderCircle size={15} className="spin" /> Processing…</> : 'Choose PDF'}</button>
      </section>
      {!hasAmplifyBackend && <div className="inline-notice"><Sparkles size={15} /><span>Demo mode stores your changes in this browser. Connect an Amplify backend to upload PDFs privately and extract topics with AI.</span></div>}

      <section className="panel syllabus-panel">
        <div className="panel-heading"><div><h2>Your subjects</h2><p>{store.data.subjects.length} courses · {store.data.topics.length} topics</p></div><span className="muted-label">EDITABLE SYLLABUS</span></div>
        {store.data.subjects.length ? (
          <div className="syllabus-subject-list">
            {store.data.subjects.map((subject) => {
              const topics = store.data.topics.filter((topic) => topic.subjectId === subject.id)
              const done = topics.filter((topic) => topic.status === 'COMPLETED').length
              const units = [...new Set(topics.map((topic) => topic.unit))]
              return (
                <details className="syllabus-subject" key={subject.id} open>
                  <summary className="syllabus-subject-header">
                    <span className={`subject-marker ${subject.color}-fill`} />
                    <span className="syllabus-subject-name"><strong>{subject.name}</strong><small>{subject.courseCode || 'COURSE'}</small></span>
                    <span className="syllabus-progress">{done}/{topics.length} topics</span>
                    <span className="syllabus-progress-bar"><ProgressBar value={topics.length ? Math.round(done / topics.length * 100) : 0} /></span>
                    <ChevronDown size={16} />
                  </summary>
                  <div className="syllabus-units">
                    {units.map((unit) => (
                      <div className="syllabus-unit" key={unit}>
                        <div className="unit-heading"><strong>{unit}</strong><span>{topics.filter((topic) => topic.unit === unit).length} topics</span></div>
                        {topics.filter((topic) => topic.unit === unit).map((topic) => (
                          <TopicRow key={topic.id} topic={topic} store={store} />
                        ))}
                      </div>
                    ))}
                    {addingTopicTo === subject.id ? (
                      <form className="add-topic-form" onSubmit={(event) => void addTopic(event, subject.id)}>
                        <input autoFocus value={newTopic} onChange={(event) => setNewTopic(event.target.value)} placeholder="Topic name" aria-label="New topic name" />
                        <button className="button button-primary button-small" type="submit">Add topic</button>
                        <button className="button button-secondary button-small" type="button" onClick={() => setAddingTopicTo(null)}>Cancel</button>
                      </form>
                    ) : <button className="text-button add-topic-button" onClick={() => setAddingTopicTo(subject.id)}><Plus size={14} /> Add topic</button>}
                  </div>
                </details>
              )
            })}
          </div>
        ) : <div className="empty-state"><BookOpen size={22} /><strong>Your syllabus is ready for its first course</strong><span>Upload a PDF or add a subject below.</span></div>}
        <form className="add-subject-form" onSubmit={(event) => void addSubject(event)}>
          <input value={newSubject} onChange={(event) => setNewSubject(event.target.value)} placeholder="Subject name" aria-label="Subject name" />
          <input value={subjectCode} onChange={(event) => setSubjectCode(event.target.value)} placeholder="Course code (optional)" aria-label="Course code" />
          <button className="button button-secondary" type="submit"><Plus size={15} /> Add subject</button>
        </form>
      </section>
      <section className="panel materials-panel">
        <div className="panel-heading"><div><h2>Uploaded materials</h2><p>Reference documents attached to your study plan</p></div><FileText size={16} /></div>
        {store.data.materials.length ? store.data.materials.map((material) => (
          <div className="material-row" key={material.id}><FileText size={17} /><div><strong>{material.name}</strong><span>Uploaded {dateLabel(material.uploadedAt)}</span></div><CheckCircle2 size={16} className="success-icon" /></div>
        )) : <div className="empty-inline">No materials uploaded yet.</div>}
      </section>
    </div>
  )
}

function TopicRow({ topic, store }: { topic: Topic; store: StudyStore }) {
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(topic.name)
  const nextStatus: Record<TopicStatus, TopicStatus> = {
    NOT_STARTED: 'IN_PROGRESS',
    IN_PROGRESS: 'COMPLETED',
    COMPLETED: 'NOT_STARTED',
  }
  const update = async () => {
    setSaving(true)
    store.setError(null)
    try {
      await store.updateTopic(topic.id, { status: nextStatus[topic.status] })
    } catch (error) {
      store.setError(error instanceof Error ? error.message : 'Unable to update this topic.')
    } finally {
      setSaving(false)
    }
  }

  const saveName = async () => {
    if (!name.trim()) return
    setSaving(true)
    store.setError(null)
    try {
      await store.updateTopic(topic.id, { name: name.trim() })
      setEditing(false)
    } catch (error) {
      store.setError(error instanceof Error ? error.message : 'Unable to rename this topic.')
    } finally {
      setSaving(false)
    }
  }

  const changeDifficulty = async (difficulty: Topic['difficulty']) => {
    setSaving(true)
    store.setError(null)
    try {
      await store.updateTopic(topic.id, { difficulty })
    } catch (error) {
      store.setError(error instanceof Error ? error.message : 'Unable to update topic difficulty.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="topic-row">
      <button className={`topic-status status-${topic.status.toLowerCase()}`} onClick={() => void update()} disabled={saving} aria-label={`Set ${topic.name} status`}>
        {saving ? <LoaderCircle size={14} className="spin" /> : topic.status === 'COMPLETED' ? <Check size={14} /> : <Circle size={14} />}
      </button>
      {editing ? <input className="topic-name-edit" value={name} onChange={(event) => setName(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') void saveName() }} aria-label={`Rename ${topic.name}`} /> : <span className={topic.status === 'COMPLETED' ? 'topic-done' : ''}>{topic.name}</span>}
      <span className={`difficulty difficulty-${topic.difficulty.toLowerCase()}`}>{topic.difficulty.toLowerCase()}</span>
      <select aria-label={`Difficulty for ${topic.name}`} value={topic.difficulty} onChange={(event) => {
        const difficulty = event.currentTarget.value
        if (difficulty === 'EASY' || difficulty === 'MEDIUM' || difficulty === 'HARD') {
          void changeDifficulty(difficulty)
        }
      }} disabled={saving}>
        <option value="EASY">Easy</option>
        <option value="MEDIUM">Medium</option>
        <option value="HARD">Hard</option>
      </select>
      <button className="topic-edit-button" type="button" onClick={() => editing ? void saveName() : setEditing(true)} disabled={saving} aria-label={`${editing ? 'Save' : 'Edit'} topic name`}>
        {editing ? <Check size={13} /> : <Pencil size={12} />}
      </button>
    </div>
  )
}

export function PlannerPage({ store }: PageProps) {
  const [view, setView] = useState<'week' | 'list'>('week')
  const [recovering, setRecovering] = useState(false)
  const [recoveryResult, setRecoveryResult] = useState('')
  const [addingTask, setAddingTask] = useState(false)
  const [selectedTopicId, setSelectedTopicId] = useState(store.data.topics[0]?.id ?? '')
  const [taskDate, setTaskDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [taskTime, setTaskTime] = useState(store.data.settings.preferredStudyStart)
  const [taskDuration, setTaskDuration] = useState(45)
  const [planLoading, setPlanLoading] = useState(false)
  const [savingPlan, setSavingPlan] = useState(false)
  const [planSaved, setPlanSaved] = useState(false)
  const [planError, setPlanError] = useState<string | null>(null)
  const [suggestedSessions, setSuggestedSessions] = useState<Array<{
    topicId: string
    title: string
    date: string
    startTime: string
    durationMinutes: number
    reason: string
  }>>([])
  const nextExam = [...store.data.exams].sort((a, b) => new Date(a.examDate).getTime() - new Date(b.examDate).getTime())[0]
  const openTasks = store.data.tasks.filter((task) => !task.completed)
  const groupedTasks = useMemo(() => {
    const groups = new Map<string, StudyTask[]>()
    for (const task of store.data.tasks) {
      const key = new Date(task.scheduledAt).toDateString()
      groups.set(key, [...(groups.get(key) ?? []), task])
    }
    return [...groups.entries()].sort((left, right) => new Date(left[0]).getTime() - new Date(right[0]).getTime())
  }, [store.data.tasks])

  const buildPlan = async () => {
    if (!hasAmplifyBackend) {
      setRecoveryResult('Demo timetable preview refreshed. Connect your Amplify backend to generate an AI study plan.')
      return
    }
    setPlanLoading(true)
    setPlanError(null)
    try {
      const result = await dataClient.generations.generateStudyPlan({
        topics: JSON.stringify(store.data.topics.filter((topic) => topic.status !== 'COMPLETED').map((topic) => ({
          id: topic.id,
          subjectId: topic.subjectId,
          subject: subjectName(store, topic.subjectId),
          title: topic.name,
          difficulty: topic.difficulty,
        }))),
        examDate: nextExam?.examDate ?? new Date(Date.now() + 14 * 86_400_000).toISOString(),
        availableHoursPerDay: store.data.settings.availableHoursPerDay,
      })
      if (result.errors?.length) throw new Error(result.errors.map((error) => error.message).join('; '))
      if (!result.data) throw new Error('The AI planner returned no study sessions.')
      setSuggestedSessions((result.data.sessions ?? []).filter((session): session is NonNullable<typeof session> => session != null))
      setPlanSaved(false)
    } catch (error) {
      setPlanError(error instanceof Error ? error.message : 'The AI planner could not complete this request.')
    } finally {
      setPlanLoading(false)
    }
  }

  const saveSuggestedPlan = async () => {
    setSavingPlan(true)
    setPlanError(null)
    try {
      const scheduledTasks = suggestedSessions.map((session) => {
        const topic = store.data.topics.find((item) => item.id === session.topicId)
        if (!topic) throw new Error(`The suggested session "${session.title}" references an unknown topic.`)
        const scheduledAt = new Date(`${session.date}T${session.startTime}:00`)
        if (Number.isNaN(scheduledAt.getTime())) {
          throw new Error(`The suggested session "${session.title}" has an invalid date or start time.`)
        }
        return {
          subjectId: topic.subjectId,
          topicId: topic.id,
          title: session.title,
          description: session.reason,
          scheduledAt: scheduledAt.toISOString(),
          durationMinutes: session.durationMinutes,
          completed: false,
          priority: topic.difficulty === 'HARD' ? 'HIGH' as const : 'NORMAL' as const,
        }
      })
      for (const task of scheduledTasks) {
        await store.addTask(task)
      }
      setPlanSaved(true)
      setRecoveryResult(`${scheduledTasks.length} AI-planned session${scheduledTasks.length === 1 ? '' : 's'} added to your timetable.`)
    } catch (error) {
      setPlanError(error instanceof Error ? error.message : 'Unable to save the generated study plan.')
    } finally {
      setSavingPlan(false)
    }
  }

  const addStudyTask = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const topic = store.data.topics.find((item) => item.id === selectedTopicId)
    if (!topic) {
      store.setError('Add a topic to your syllabus before scheduling a study session.')
      return
    }
    store.setError(null)
    try {
      await store.addTask({
        subjectId: topic.subjectId,
        topicId: topic.id,
        title: topic.name,
        description: `Study ${topic.name}`,
        scheduledAt: new Date(`${taskDate}T${taskTime}:00`).toISOString(),
        durationMinutes: taskDuration,
        completed: false,
        priority: topic.difficulty === 'HARD' ? 'HIGH' : 'NORMAL',
      })
      setAddingTask(false)
    } catch (error) {
      store.setError(error instanceof Error ? error.message : 'Unable to add this study session.')
    }
  }

  const recover = async () => {
    setRecovering(true)
    setRecoveryResult('')
    store.setError(null)
    try {
      const missedTasks = openTasks.filter((task) => new Date(task.scheduledAt).getTime() < Date.now())
      if (!missedTasks.length) {
        setRecoveryResult('You are on track. No missed sessions need to be rescheduled.')
        return
      }
      const tasksToReplan = missedTasks
      if (hasAmplifyBackend && nextExam) {
        const result = await dataClient.queries.recoverStudyPlan({
          tasks: JSON.stringify(tasksToReplan.map((task) => ({
            id: task.id,
            title: task.title,
            durationMinutes: task.durationMinutes,
            difficulty: store.data.topics.find((topic) => topic.id === task.topicId)?.difficulty === 'HARD' ? 3 : 2,
            completed: task.completed,
          }))),
          examDate: nextExam.examDate,
          availableHoursPerDay: store.data.settings.availableHoursPerDay,
        })
        if (result.errors?.length) throw new Error(result.errors.map((error) => error.message).join('; '))
        if (!result.data) throw new Error('The recovery planner returned no revised sessions.')
        const revised = JSON.parse(result.data) as {
          revisedTasks: Array<{ id: string; scheduledDate: string }>
        }
        for (const task of revised.revisedTasks) {
          const [year, month, day] = task.scheduledDate.split('-').map(Number)
          const [hour, minute] = store.data.settings.preferredStudyStart.split(':').map(Number)
          const scheduledAt = new Date(year, month - 1, day, hour, minute).toISOString()
          await store.updateTaskSchedule(task.id, scheduledAt)
        }
        setRecoveryResult('Missed sessions were rescheduled around your available study time and next exam.')
      } else {
        const date = new Date()
        date.setDate(date.getDate() + 1)
        date.setHours(Number(store.data.settings.preferredStudyStart.slice(0, 2)), Number(store.data.settings.preferredStudyStart.slice(3)), 0, 0)
        for (const task of tasksToReplan) {
          await store.updateTaskSchedule(task.id, date.toISOString())
          date.setDate(date.getDate() + 1)
        }
        setRecoveryResult(`Rescheduled ${tasksToReplan.length} missed session${tasksToReplan.length === 1 ? '' : 's'} for the days ahead.`)
      }
    } catch (error) {
      store.setError(error instanceof Error ? error.message : 'Unable to rebuild your study plan.')
    } finally {
      setRecovering(false)
    }
  }

  return (
    <div className="page-stack">
      <PageTitle eyebrow="MAKE TIME FOR WHAT MATTERS" title="Study planner" description="A steady schedule, shaped around your exams and available time." action={<div className="planner-title-actions"><button className="button button-secondary" onClick={() => setAddingTask((current) => !current)}><Plus size={14} /> Add session</button><button className="button button-primary" onClick={() => void buildPlan()} disabled={planLoading}><Sparkles size={15} />{planLoading ? 'Building plan…' : 'Build my plan'}</button></div>} />
      <section className="planner-summary">
        <div><span className="muted-label">NEXT EXAM</span><strong>{nextExam?.title ?? 'No exam scheduled'}</strong><span>{nextExam ? `${relativeDays(nextExam.examDate)} days · ${dateLabel(nextExam.examDate)}` : 'Add an exam to get started'}</span></div>
        <div className="planner-summary-divider" />
        <div><span className="muted-label">AVAILABLE STUDY TIME</span><strong>{store.data.settings.availableHoursPerDay} hours per day</strong><span>Preferred start · {store.data.settings.preferredStudyStart}</span></div>
        <button className="button button-secondary" onClick={() => void recover()} disabled={recovering}>{recovering ? <LoaderCircle size={15} className="spin" /> : <RefreshCw size={15} />} Rebalance week</button>
      </section>
      {recoveryResult && <div className="inline-notice success-notice"><CheckCircle2 size={15} /><span>{recoveryResult}</span></div>}
      {planError && <div className="inline-notice error-notice">{planError}</div>}
      {suggestedSessions.length ? (
        <section className="panel generated-plan">
          <div className="panel-heading"><div><h2>Suggested study sessions</h2><p>Generated for your current exam and available hours</p></div>{planSaved ? <span className="save-confirmation"><CheckCircle2 size={14} /> Added to timetable</span> : <button className="button button-secondary button-small" onClick={() => void saveSuggestedPlan()} disabled={savingPlan}>{savingPlan ? <LoaderCircle size={13} className="spin" /> : <Plus size={13} />} Add sessions</button>}</div>
          {suggestedSessions.map((session, index) => (
            <div className="generated-session" key={`${session.date}-${index}`}><CalendarDays size={16} /><div><strong>{session.title}</strong><span>{session.date} · {session.startTime} · {session.durationMinutes} min</span><small>{session.reason}</small></div></div>
          ))}
        </section>
      ) : null}
      {addingTask && <form className="panel planner-task-form" onSubmit={(event) => void addStudyTask(event)}>
        <div className="panel-heading"><div><h2>Schedule a study session</h2><p>Choose a topic and set aside a focused block.</p></div></div>
        <label><span>Topic</span><select value={selectedTopicId} onChange={(event) => setSelectedTopicId(event.target.value)} required><option value="" disabled>Select a topic</option>{store.data.topics.filter((topic) => topic.status !== 'COMPLETED').map((topic) => <option value={topic.id} key={topic.id}>{subjectName(store, topic.subjectId)} · {topic.name}</option>)}</select></label>
        <label><span>Date</span><input type="date" value={taskDate} onChange={(event) => setTaskDate(event.target.value)} required /></label>
        <label><span>Start time</span><input type="time" value={taskTime} onChange={(event) => setTaskTime(event.target.value)} required /></label>
        <label><span>Duration</span><select value={taskDuration} onChange={(event) => setTaskDuration(Number(event.target.value))}><option value={25}>25 minutes</option><option value={45}>45 minutes</option><option value={60}>1 hour</option><option value={90}>1.5 hours</option></select></label>
        <div className="planner-form-actions"><button className="button button-secondary" type="button" onClick={() => setAddingTask(false)}>Cancel</button><button className="button button-primary" type="submit">Add to plan</button></div>
      </form>}
      <section className="panel planner-board">
        <div className="panel-heading">
          <div><h2>This week's schedule</h2><p>{openTasks.length} upcoming sessions · {openTasks.reduce((total, task) => total + task.durationMinutes, 0)} minutes planned</p></div>
          <div className="segmented-control"><button className={view === 'week' ? 'selected' : ''} onClick={() => setView('week')}>Week</button><button className={view === 'list' ? 'selected' : ''} onClick={() => setView('list')}>List</button></div>
        </div>
        {view === 'week' ? (
          <div className="planner-week-grid">
            {Array.from({ length: 7 }, (_, index) => {
              const date = new Date()
              date.setDate(date.getDate() + index)
              const dayTasks = store.data.tasks.filter((task) => new Date(task.scheduledAt).toDateString() === date.toDateString())
              return <div className={`planner-day ${index === 0 ? 'planner-day-today' : ''}`} key={date.toDateString()}>
                <div className="planner-day-title"><span>{new Intl.DateTimeFormat('en-US', { weekday: 'short' }).format(date)}</span><strong>{date.getDate()}</strong></div>
                <div className="planner-day-tasks">{dayTasks.map((task) => <div className={`planner-event ${task.completed ? 'event-complete' : ''}`} key={task.id}><span>{new Intl.DateTimeFormat('en-US', { hour: 'numeric' }).format(new Date(task.scheduledAt))}</span><strong>{task.title}</strong><small>{subjectName(store, task.subjectId)}</small></div>)}</div>
                {!dayTasks.length && <span className="planner-empty-day">No sessions</span>}
              </div>
            })}
          </div>
        ) : (
          <div className="planner-list">
            {groupedTasks.length ? groupedTasks.map(([day, tasks]) => <div className="planner-list-day" key={day}><h3>{new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date(day))}</h3>{tasks.map((task) => <TaskRow key={task.id} task={task} store={store} />)}</div>) : <div className="empty-state">No study sessions planned.</div>}
          </div>
        )}
      </section>
      <div className="planner-footnote"><Sparkles size={14} />Missed a session? Rebalance your week to prioritize the work that matters before your next exam.</div>
    </div>
  )
}

function DemoAssistant() {
  const [question, setQuestion] = useState('')
  const [messages, setMessages] = useState([
    { role: 'assistant', text: 'Hi Alex! What are you working on today? I can explain a concept, make a quick summary, or quiz you on a topic.' },
  ])
  const send = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!question.trim()) return
    setMessages((current) => [
      ...current,
      { role: 'user', text: question.trim() },
      { role: 'assistant', text: 'This is a demo response. Connect your Amplify backend and Bedrock model to get AI answers grounded in your uploaded study materials.' },
    ])
    setQuestion('')
  }
  return <div className="demo-chat">
    <div className="demo-chat-messages">{messages.map((message, index) => <div className={`demo-message message-${message.role}`} key={`${message.role}-${index}`}><span>{message.role === 'assistant' ? 'SP' : 'AM'}</span><p>{message.text}</p></div>)}</div>
    <div className="suggested-prompts">{['Explain this topic simply', 'Make me a practice quiz', 'Summarize my notes'].map((prompt) => <button key={prompt} onClick={() => setQuestion(prompt)}>{prompt}</button>)}</div>
    <form className="assistant-form" onSubmit={send}><input value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Ask a question about your coursework…" aria-label="Ask the study assistant" /><button className="button button-primary" aria-label="Send message" type="submit"><Send size={15} /></button></form>
  </div>
}

export function AssistantPage({ store }: PageProps) {
  const context = useMemo(() => {
    let remainingCharacters = 24_000
    const materials: Array<{ name: string; text: string }> = []
    for (const material of store.data.materials) {
      if (!material.extractedText || remainingCharacters <= 0) continue
      const text = material.extractedText.slice(0, Math.min(8_000, remainingCharacters))
      materials.push({ name: material.name, text })
      remainingCharacters -= text.length
    }
    return materials
  }, [store.data.materials])

  return (
    <div className="page-stack assistant-page">
      <PageTitle eyebrow="YOUR LEARNING COMPANION" title="Study assistant" description="Ask a question, work through a tricky concept, or make a practice quiz." />
      <div className="assistant-layout">
        <section className="panel assistant-chat-panel">
          <div className="assistant-chat-header"><div className="assistant-avatar"><Sparkles size={17} /></div><div><strong>StudyPilot assistant</strong><span><i className="status-dot" /> Ready to help</span></div><button className="icon-button" aria-label="Assistant settings"><MessageSquareText size={16} /></button></div>
          {hasAmplifyBackend ? <LiveAssistant context={context} /> : <DemoAssistant />}
        </section>
        <aside className="assistant-sidebar">
          <section className="panel assistant-context-panel"><div className="panel-heading"><div><h2>Study context</h2><p>Materials available to your assistant</p></div><FileText size={16} /></div>
            {store.data.materials.length ? store.data.materials.map((material) => <div className="context-file" key={material.id}><FileText size={16} /><div><strong>{material.name}</strong><span>{material.extractedText ? 'Text ready to reference' : 'Uploaded'}</span></div></div>) : <div className="context-empty">Upload a syllabus or study notes to give your assistant more context.</div>}
            <span className="privacy-caption">Your materials are private to your account.</span>
          </section>
        </aside>
      </div>
      {!hasAmplifyBackend && <div className="inline-notice"><Sparkles size={15} /><span>Demo mode is active. Connect Amplify and enable a Bedrock model to use AI conversations with your uploaded materials.</span></div>}
    </div>
  )
}

function LiveAssistant({ context }: { context: Array<{ name: string; text: string }> }) {
  const [state, sendMessage] = useAIConversation('studyAssistant')

  return (
    <>
      <div className="live-chat">
        <AIConversation
          messages={state.data?.messages ?? []}
          isLoading={state.isLoading}
          handleSendMessage={(input) => {
            sendMessage({
              ...input,
              aiContext: { uploadedStudyMaterials: context },
            })
          }}
          aiContext={() => ({ uploadedStudyMaterials: context })}
          suggestedPrompts={[
            { inputText: 'Explain cellular respiration in simple terms.' },
            { inputText: 'Create five practice questions from my uploaded notes.' },
            { inputText: 'Help me plan a 30-minute review session.' },
          ]}
          welcomeMessage={<div className="assistant-welcome"><strong>What would you like to understand?</strong><span>Your uploaded materials are included as context when available.</span></div>}
        />
      </div>
      {state.hasError && <div className="assistant-error">{state.errors?.map((error) => error.message).join('; ') || 'The assistant could not respond.'}</div>}
      <div className="live-suggested-prompts">
        <span>Try asking</span>
        <button onClick={() => sendMessage({ content: [{ text: 'Can you explain my hardest topic in simpler terms?' }], aiContext: { uploadedStudyMaterials: context } })}>Explain my hardest topic simply</button>
        <button onClick={() => sendMessage({ content: [{ text: 'Create a quick quiz based on my study materials.' }], aiContext: { uploadedStudyMaterials: context } })}>Make a practice quiz</button>
        <button onClick={() => sendMessage({ content: [{ text: 'What should I review before my next exam?' }], aiContext: { uploadedStudyMaterials: context } })}>What should I review next?</button>
      </div>
    </>
  )
}

export function AnalyticsPage({ store }: PageProps) {
  const completed = store.data.topics.filter((topic) => topic.status === 'COMPLETED').length
  const pending = store.data.topics.length - completed
  const hardTopics = store.data.topics.filter((topic) => topic.difficulty === 'HARD' && topic.status !== 'COMPLETED')
  const subjectStats = store.data.subjects.map((subject) => {
    const topics = store.data.topics.filter((topic) => topic.subjectId === subject.id)
    const done = topics.filter((topic) => topic.status === 'COMPLETED').length
    return { subject, topics, done, progress: topics.length ? Math.round((done / topics.length) * 100) : 0 }
  })
  const activity = getWeeklyActivity(store.data.sessions)
  const maxActivity = Math.max(1, ...activity.days.map((day) => day.hours))

  return (
    <div className="page-stack">
      <PageTitle eyebrow="A CLEAR VIEW OF YOUR PROGRESS" title="Performance" description="Use your progress to decide what deserves your attention next." />
      <div className="stats-grid analytics-stats">
        <article className="stat-card"><div className="stat-label">Topics completed <CheckCircle2 size={16} /></div><div className="stat-value">{completed}</div><div className="stat-foot">Across {store.data.subjects.length} subjects</div></article>
        <article className="stat-card"><div className="stat-label">Topics remaining <BookOpen size={16} /></div><div className="stat-value">{pending}</div><div className="stat-foot">Not yet completed</div></article>
        <article className="stat-card"><div className="stat-label">Focus this week <Clock3 size={16} /></div><div className="stat-value">{activity.totalHours.toFixed(1)}<span className="stat-unit">hrs</span></div><div className="stat-foot positive"><Clock3 size={14} /> From study sessions</div></article>
        <article className="stat-card"><div className="stat-label">Needs another look <ArrowDownRight size={16} /></div><div className="stat-value">{hardTopics.length}</div><div className="stat-foot">Difficult topics still in progress</div></article>
      </div>
      <div className="analytics-grid">
        <section className="panel analytics-subjects"><div className="panel-heading"><div><h2>Progress by subject</h2><p>Completed topics compared with your syllabus</p></div><span className="muted-label">CURRENT</span></div>
          {subjectStats.map(({ subject, topics, done, progress }) => <div className="analytics-subject-row" key={subject.id}><div className="analytics-subject-top"><div><i className={`subject-dot ${subject.color}-dot`} /><strong>{subject.name}</strong><span>{subject.courseCode}</span></div><b>{progress}%</b></div><ProgressBar value={progress} color={subject.color} /><div className="analytics-subject-meta"><span>{done} completed</span><span>{topics.length - done} remaining</span></div></div>)}
        </section>
        <section className="panel analytics-activity"><div className="panel-heading"><div><h2>Weekly study activity</h2><p>Hours spent studying each day</p></div><span className="muted-label">LAST 7 DAYS</span></div><div className="activity-chart">{activity.days.map(({ date, hours }) => <div className="activity-column" key={date.toDateString()}><span className="activity-hours">{hours.toFixed(1)}h</span><div className="activity-bar-wrap"><span style={{ height: `${hours / maxActivity * 100}%` }} /></div><span className="activity-day">{new Intl.DateTimeFormat('en-US', { weekday: 'short' }).format(date)}</span></div>)}</div></section>
        <section className="panel completion-panel"><div className="panel-heading"><div><h2>Topics at a glance</h2><p>Your syllabus status, across all courses</p></div><ListFilter size={16} /></div><div className="completion-visual"><div className="completion-number"><strong>{store.data.topics.length ? Math.round(completed / store.data.topics.length * 100) : 0}%</strong><span>complete</span></div><div className="completion-legend"><span><i className="legend-dot done-dot" />Completed <b>{completed}</b></span><span><i className="legend-dot pending-dot" />Pending <b>{pending}</b></span></div></div><ProgressBar value={store.data.topics.length ? completed / store.data.topics.length * 100 : 0} /></section>
        <section className="panel weak-topics"><div className="panel-heading"><div><h2>Focus topics</h2><p>Challenging topics to prioritize</p></div><ArrowRight size={16} /></div>{hardTopics.length ? hardTopics.map((topic) => <div className="weak-topic-row" key={topic.id}><div><strong>{topic.name}</strong><span>{subjectName(store, topic.subjectId)} · {topic.unit}</span></div><span className="difficulty difficulty-hard">Needs review</span></div>) : <div className="empty-inline">No difficult topics left to revisit. Nice work.</div>}</section>
      </div>
    </div>
  )
}

export function SettingsPage({ store }: PageProps) {
  const [displayName, setDisplayName] = useState(store.data.settings.displayName)
  const [hours, setHours] = useState(store.data.settings.availableHoursPerDay)
  const [startTime, setStartTime] = useState(store.data.settings.preferredStudyStart)
  const [examTitle, setExamTitle] = useState('')
  const [examSubjectId, setExamSubjectId] = useState(store.data.subjects[0]?.id ?? '')
  const [examDate, setExamDate] = useState(() => {
    const date = new Date()
    date.setDate(date.getDate() + 14)
    return date.toISOString().slice(0, 10)
  })
  const [examLocation, setExamLocation] = useState('')
  const [saved, setSaved] = useState(false)
  const save = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSaved(false)
    store.setError(null)
    try {
      await store.saveSettings({
        displayName: displayName.trim() || 'Student',
        availableHoursPerDay: Number(hours),
        preferredStudyStart: startTime,
      })
      setSaved(true)
    } catch (error) {
      store.setError(error instanceof Error ? error.message : 'Unable to save these settings.')
    }
  }

  const addExam = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!examTitle.trim() || !examSubjectId) return
    store.setError(null)
    try {
      await store.addExam({
        title: examTitle.trim(),
        subjectId: examSubjectId,
        examDate: new Date(`${examDate}T09:00:00`).toISOString(),
        location: examLocation.trim(),
      })
      setExamTitle('')
      setExamLocation('')
    } catch (error) {
      store.setError(error instanceof Error ? error.message : 'Unable to add this exam.')
    }
  }

  return (
    <div className="page-stack">
      <PageTitle eyebrow="MAKE STUDYPILOT WORK FOR YOU" title="Profile & settings" description="Set a pace that fits your semester and your day." />
      <form className="settings-layout" onSubmit={(event) => void save(event)}>
        <section className="panel settings-panel"><div className="panel-heading"><div><h2>Student profile</h2><p>Personalize your StudyPilot workspace</p></div></div><label className="form-field"><span>Display name</span><input value={displayName} onChange={(event) => setDisplayName(event.target.value)} /></label><label className="form-field"><span>Available study hours per day</span><select value={hours} onChange={(event) => setHours(Number(event.target.value))}>{[1, 2, 3, 4, 5, 6, 7, 8].map((value) => <option value={value} key={value}>{value} {value === 1 ? 'hour' : 'hours'}</option>)}</select><small>StudyPilot uses this to keep suggested schedules realistic.</small></label><label className="form-field"><span>Preferred start time</span><input type="time" value={startTime} onChange={(event) => setStartTime(event.target.value)} /></label></section>
        <section className="panel settings-panel"><div className="panel-heading"><div><h2>Study preferences</h2><p>Your defaults for planning and reminders</p></div></div><div className="setting-item"><div><strong>Appearance</strong><span>StudyPilot uses a light theme for clarity.</span></div><span className="static-select">Light <ChevronDown size={14} /></span></div><div className="setting-item"><div><strong>Exam reminders</strong><span>Upcoming exams appear on your dashboard.</span></div><span className="setting-badge">On</span></div><div className="setting-item"><div><strong>Subject preferences</strong><span>{store.data.subjects.length} courses in your syllabus</span></div><span className="setting-badge">{store.data.subjects.length} subjects</span></div></section>
        <div className="settings-save-row">{saved && <span className="save-confirmation"><CheckCircle2 size={15} /> Settings saved</span>}<button className="button button-primary" type="submit">Save changes</button></div>
      </form>
      <section className="panel exam-settings-panel">
        <div className="panel-heading"><div><h2>Examination schedule</h2><p>Keep upcoming exams and deadlines current.</p></div><CalendarDays size={16} /></div>
        {store.data.exams.length ? <div className="exam-settings-list">{store.data.exams.map((exam) => <ExamSettingRow key={exam.id} exam={exam} store={store} />)}</div> : <div className="empty-inline">No exams scheduled yet.</div>}
        <form className="exam-add-form" onSubmit={(event) => void addExam(event)}>
          <input value={examTitle} onChange={(event) => setExamTitle(event.target.value)} placeholder="Exam name" aria-label="Exam name" required />
          <select value={examSubjectId} onChange={(event) => setExamSubjectId(event.target.value)} aria-label="Exam subject" required><option value="" disabled>Select subject</option>{store.data.subjects.map((subject) => <option value={subject.id} key={subject.id}>{subject.name}</option>)}</select>
          <input type="date" value={examDate} onChange={(event) => setExamDate(event.target.value)} aria-label="Exam date" required />
          <input value={examLocation} onChange={(event) => setExamLocation(event.target.value)} placeholder="Location (optional)" aria-label="Exam location" />
          <button className="button button-secondary" type="submit" disabled={!store.data.subjects.length}><Plus size={14} /> Add exam</button>
        </form>
      </section>
      {!hasAmplifyBackend && <div className="inline-notice"><Sparkles size={15} /><span>Settings are saved to this browser in demo mode. With Amplify connected, they are stored in your private student profile.</span></div>}
    </div>
  )
}

function ExamSettingRow({ exam, store }: { exam: StudyStore['data']['exams'][number]; store: StudyStore }) {
  const [title, setTitle] = useState(exam.title)
  const [date, setDate] = useState(exam.examDate.slice(0, 10))
  const [location, setLocation] = useState(exam.location)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const update = async () => {
    setSaving(true)
    setSaved(false)
    store.setError(null)
    try {
      await store.updateExam(exam.id, {
        title: title.trim(),
        examDate: new Date(`${date}T09:00:00`).toISOString(),
        location: location.trim(),
      })
      setSaved(true)
    } catch (error) {
      store.setError(error instanceof Error ? error.message : 'Unable to update this exam.')
    } finally {
      setSaving(false)
    }
  }

  return <div className="exam-settings-row">
    <input value={title} onChange={(event) => setTitle(event.target.value)} aria-label="Exam title" />
    <input type="date" value={date} onChange={(event) => setDate(event.target.value)} aria-label="Exam date" />
    <input value={location} onChange={(event) => setLocation(event.target.value)} placeholder="Location" aria-label="Exam location" />
    <button className="button button-secondary button-small" onClick={() => void update()} disabled={saving}>{saving ? <LoaderCircle size={13} className="spin" /> : saved ? <Check size={13} /> : 'Save'}</button>
  </div>
}
