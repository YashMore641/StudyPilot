import { useCallback, useEffect, useRef, useState } from 'react'
import { sampleStudyData } from '../data/sampleData'
import { dataClient, hasAmplifyBackend } from '../lib/amplify'
import type {
  Exam,
  StudentSettings,
  StudyData,
  StudyMaterial,
  StudySession,
  StudyTask,
  Subject,
  Topic,
} from '../types/study'

const DEMO_STORAGE_KEY = 'studypilot:demo:v1'

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.'
}

function assertNoErrors(errors?: readonly { message: string }[] | null) {
  if (errors?.length) {
    throw new Error(errors.map((error) => error.message).join('; '))
  }
}

function readDemoData() {
  try {
    const saved = localStorage.getItem(DEMO_STORAGE_KEY)
    if (saved) {
      const restored = JSON.parse(saved) as Partial<StudyData>
      return {
        data: {
          ...sampleStudyData,
          ...restored,
          sessions: restored.sessions ?? sampleStudyData.sessions,
        },
        error: null,
      }
    }
  } catch {
    return {
      data: sampleStudyData,
      error: 'Your saved demo data could not be loaded from this browser.',
    }
  }
  return { data: sampleStudyData, error: null }
}

async function seedInitialData() {
  const { subjects, topics, tasks, exams, sessions, settings } = sampleStudyData
  const results = await Promise.all([
    ...subjects.map((subject) =>
      dataClient.models.Subject.create({
        id: subject.id,
        name: subject.name,
        courseCode: subject.courseCode,
        color: subject.color,
      }),
    ),
    ...topics.map((topic) =>
      dataClient.models.Topic.create({
        id: topic.id,
        subjectId: topic.subjectId,
        name: topic.name,
        unit: topic.unit,
        difficulty: topic.difficulty,
        status: topic.status,
      }),
    ),
    ...tasks.map((task) =>
      dataClient.models.StudyTask.create({
        id: task.id,
        subjectId: task.subjectId,
        topicId: task.topicId,
        title: task.title,
        description: task.description,
        scheduledAt: task.scheduledAt,
        durationMinutes: task.durationMinutes,
        completed: task.completed,
        priority: task.priority,
      }),
    ),
    ...exams.map((exam) =>
      dataClient.models.Exam.create({
        id: exam.id,
        subjectId: exam.subjectId,
        title: exam.title,
        examDate: exam.examDate,
        location: exam.location,
      }),
    ),
    ...sessions.map((session) =>
      dataClient.models.StudySession.create({
        id: session.id,
        subjectId: session.subjectId,
        startedAt: session.startedAt,
        durationMinutes: session.durationMinutes,
        focusRating: session.focusRating,
      }),
    ),
    dataClient.models.StudentProfile.create({
      displayName: settings.displayName,
      availableHoursPerDay: settings.availableHoursPerDay,
      preferredStudyStart: settings.preferredStudyStart,
    }),
  ])
  results.forEach((result) => assertNoErrors(result.errors))
}

async function loadFromAmplify(): Promise<StudyData> {
  const subjectResult = await dataClient.models.Subject.list({ limit: 200 })
  assertNoErrors(subjectResult.errors)

  if (subjectResult.data.length === 0) {
    await seedInitialData()
  }

  const [subjectsResult, topicsResult, tasksResult, examsResult, sessionsResult, materialsResult, profileResult] =
    await Promise.all([
      dataClient.models.Subject.list({ limit: 200 }),
      dataClient.models.Topic.list({ limit: 500 }),
      dataClient.models.StudyTask.list({ limit: 500 }),
      dataClient.models.Exam.list({ limit: 200 }),
      dataClient.models.StudySession.list({ limit: 500 }),
      dataClient.models.StudyMaterial.list({ limit: 100 }),
      dataClient.models.StudentProfile.list({ limit: 1 }),
    ])

  for (const result of [
    subjectsResult,
    topicsResult,
    tasksResult,
    examsResult,
    sessionsResult,
    materialsResult,
    profileResult,
  ]) {
    assertNoErrors(result.errors)
  }

  const subjects: Subject[] = subjectsResult.data.map((item) => ({
    id: item.id,
    name: item.name,
    courseCode: item.courseCode ?? '',
    color: item.color ?? 'blue',
  }))
  const topics: Topic[] = topicsResult.data.map((item) => ({
    id: item.id,
    subjectId: item.subjectId,
    name: item.name,
    unit: item.unit,
    difficulty: item.difficulty ?? 'MEDIUM',
    status: item.status ?? 'NOT_STARTED',
  }))
  const tasks: StudyTask[] = tasksResult.data.map((item) => ({
    id: item.id,
    subjectId: item.subjectId,
    topicId: item.topicId ?? '',
    title: item.title,
    description: item.description ?? '',
    scheduledAt: item.scheduledAt,
    durationMinutes: item.durationMinutes,
    completed: item.completed,
    priority: item.priority ?? 'NORMAL',
  }))
  const exams: Exam[] = examsResult.data.map((item) => ({
    id: item.id,
    subjectId: item.subjectId,
    title: item.title,
    examDate: item.examDate,
    location: item.location ?? '',
  }))
  const sessions: StudySession[] = sessionsResult.data.map((item) => ({
    id: item.id,
    subjectId: item.subjectId,
    taskId: item.taskId ?? undefined,
    startedAt: item.startedAt,
    durationMinutes: item.durationMinutes,
    focusRating: item.focusRating ?? 0,
  }))
  const materials: StudyMaterial[] = materialsResult.data.map((item) => ({
    id: item.id,
    name: item.name,
    storagePath: item.storagePath,
    extractedText: item.extractedText ?? '',
    uploadedAt: item.uploadedAt,
  }))
  const profile = profileResult.data[0]

  return {
    subjects,
    topics,
    tasks,
    exams,
    sessions,
    materials,
    settings: {
      displayName: profile?.displayName ?? sampleStudyData.settings.displayName,
      availableHoursPerDay:
        profile?.availableHoursPerDay ?? sampleStudyData.settings.availableHoursPerDay,
      preferredStudyStart:
        profile?.preferredStudyStart ?? sampleStudyData.settings.preferredStudyStart,
    },
  }
}

export function useStudyData() {
  const [initialState] = useState(() =>
    hasAmplifyBackend
      ? { data: sampleStudyData, error: null }
      : readDemoData(),
  )
  const [data, setData] = useState<StudyData>(initialState.data)
  const [loading, setLoading] = useState(hasAmplifyBackend)
  const [error, setError] = useState<string | null>(initialState.error)
  const profileId = useRef<string | null>(null)

  useEffect(() => {
    if (!hasAmplifyBackend) return

    let active = true
    void loadFromAmplify()
      .then((loadedData) => {
        if (active) {
          setData(loadedData)
        }
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(`Could not load your study data: ${getErrorMessage(loadError)}`)
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (hasAmplifyBackend) return
    try {
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(data))
    } catch {
      setError('Your changes could not be saved in this browser.')
    }
  }, [data])

  const toggleTask = useCallback(async (taskId: string) => {
    const task = data.tasks.find((item) => item.id === taskId)
    if (!task) return

    const completed = !task.completed
    if (hasAmplifyBackend) {
      const result = await dataClient.models.StudyTask.update({ id: taskId, completed })
      assertNoErrors(result.errors)
    }
    setData((current) => ({
      ...current,
      tasks: current.tasks.map((item) =>
        item.id === taskId ? { ...item, completed } : item,
      ),
    }))
    if (completed && !data.sessions.some((session) => session.taskId === taskId)) {
      if (hasAmplifyBackend) {
        const result = await dataClient.models.StudySession.create({
          subjectId: task.subjectId,
          taskId,
          startedAt: new Date().toISOString(),
          durationMinutes: task.durationMinutes,
          focusRating: 4,
        })
        assertNoErrors(result.errors)
        if (!result.data) throw new Error('The task was completed, but its study time could not be recorded.')
        const session: StudySession = {
          id: result.data.id,
          subjectId: result.data.subjectId,
          taskId: result.data.taskId ?? undefined,
          startedAt: result.data.startedAt,
          durationMinutes: result.data.durationMinutes,
          focusRating: result.data.focusRating ?? 4,
        }
        setData((current) => ({ ...current, sessions: [...current.sessions, session] }))
      } else {
        const session: StudySession = {
          id: crypto.randomUUID(),
          subjectId: task.subjectId,
          taskId,
          startedAt: new Date().toISOString(),
          durationMinutes: task.durationMinutes,
          focusRating: 4,
        }
        setData((current) => ({ ...current, sessions: [...current.sessions, session] }))
      }
    }
  }, [data.tasks, data.sessions])

  const updateTopic = useCallback(async (
    topicId: string,
    updates: Partial<Pick<Topic, 'name' | 'unit' | 'difficulty' | 'status'>>,
  ) => {
    if (hasAmplifyBackend) {
      const result = await dataClient.models.Topic.update({ id: topicId, ...updates })
      assertNoErrors(result.errors)
    }
    setData((current) => ({
      ...current,
      topics: current.topics.map((topic) =>
        topic.id === topicId ? { ...topic, ...updates } : topic,
      ),
    }))
  }, [])

  const addSubject = useCallback(async (name: string, courseCode: string) => {
    const subject: Subject = {
      id: crypto.randomUUID(),
      name,
      courseCode,
      color: 'blue',
    }
    if (hasAmplifyBackend) {
      const result = await dataClient.models.Subject.create(subject)
      assertNoErrors(result.errors)
      if (result.data) subject.id = result.data.id
    }
    setData((current) => ({ ...current, subjects: [...current.subjects, subject] }))
    return subject
  }, [])

  const addTopic = useCallback(async (topic: Omit<Topic, 'id'>) => {
    const newTopic: Topic = { ...topic, id: crypto.randomUUID() }
    if (hasAmplifyBackend) {
      const result = await dataClient.models.Topic.create(newTopic)
      assertNoErrors(result.errors)
      if (result.data) newTopic.id = result.data.id
    }
    setData((current) => ({ ...current, topics: [...current.topics, newTopic] }))
    return newTopic
  }, [])

  const addTask = useCallback(async (task: Omit<StudyTask, 'id'>) => {
    const newTask: StudyTask = { ...task, id: crypto.randomUUID() }
    if (hasAmplifyBackend) {
      const result = await dataClient.models.StudyTask.create(newTask)
      assertNoErrors(result.errors)
      if (result.data) newTask.id = result.data.id
    }
    setData((current) => ({ ...current, tasks: [...current.tasks, newTask] }))
  }, [])

  const addExam = useCallback(async (exam: Omit<Exam, 'id'>) => {
    const newExam: Exam = { ...exam, id: crypto.randomUUID() }
    if (hasAmplifyBackend) {
      const result = await dataClient.models.Exam.create(newExam)
      assertNoErrors(result.errors)
      if (result.data) newExam.id = result.data.id
    }
    setData((current) => ({ ...current, exams: [...current.exams, newExam] }))
  }, [])

  const updateExam = useCallback(async (
    examId: string,
    updates: Partial<Pick<Exam, 'title' | 'examDate' | 'location'>>,
  ) => {
    if (hasAmplifyBackend) {
      const result = await dataClient.models.Exam.update({ id: examId, ...updates })
      assertNoErrors(result.errors)
    }
    setData((current) => ({
      ...current,
      exams: current.exams.map((exam) =>
        exam.id === examId ? { ...exam, ...updates } : exam,
      ),
    }))
  }, [])

  const updateTaskSchedule = useCallback(async (taskId: string, scheduledAt: string) => {
    if (hasAmplifyBackend) {
      const result = await dataClient.models.StudyTask.update({ id: taskId, scheduledAt })
      assertNoErrors(result.errors)
    }
    setData((current) => ({
      ...current,
      tasks: current.tasks.map((task) =>
        task.id === taskId ? { ...task, scheduledAt } : task,
      ),
    }))
  }, [])

  const saveSettings = useCallback(async (settings: StudentSettings) => {
    if (hasAmplifyBackend) {
      if (!profileId.current) {
        const result = await dataClient.models.StudentProfile.list({ limit: 1 })
        assertNoErrors(result.errors)
        profileId.current = result.data[0]?.id ?? null
      }
      const result = profileId.current
        ? await dataClient.models.StudentProfile.update({
            id: profileId.current,
            ...settings,
          })
        : await dataClient.models.StudentProfile.create(settings)
      assertNoErrors(result.errors)
      if (result.data) profileId.current = result.data.id
    }
    setData((current) => ({ ...current, settings }))
  }, [])

  const addMaterial = useCallback(async (material: Omit<StudyMaterial, 'id'>) => {
    const newMaterial: StudyMaterial = { ...material, id: crypto.randomUUID() }
    if (hasAmplifyBackend) {
      const result = await dataClient.models.StudyMaterial.create(newMaterial)
      assertNoErrors(result.errors)
      if (result.data) newMaterial.id = result.data.id
    }
    setData((current) => ({
      ...current,
      materials: [newMaterial, ...current.materials],
    }))
  }, [])

  return {
    data,
    loading,
    error,
    setError,
    toggleTask,
    updateTopic,
    addSubject,
    addTopic,
    addTask,
    addExam,
    updateExam,
    updateTaskSchedule,
    saveSettings,
    addMaterial,
  }
}
