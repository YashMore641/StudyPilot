export type TopicStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED'
export type TopicDifficulty = 'EASY' | 'MEDIUM' | 'HARD'

export type Subject = {
  id: string
  name: string
  courseCode: string
  color: string
}

export type Topic = {
  id: string
  subjectId: string
  name: string
  unit: string
  difficulty: TopicDifficulty
  status: TopicStatus
}

export type StudyTask = {
  id: string
  subjectId: string
  topicId: string
  title: string
  description: string
  scheduledAt: string
  durationMinutes: number
  completed: boolean
  priority: 'LOW' | 'NORMAL' | 'HIGH'
}

export type Exam = {
  id: string
  subjectId: string
  title: string
  examDate: string
  location: string
}

export type StudyMaterial = {
  id: string
  name: string
  storagePath: string
  extractedText: string
  uploadedAt: string
}

export type StudySession = {
  id: string
  subjectId: string
  taskId?: string
  startedAt: string
  durationMinutes: number
  focusRating: number
}

export type StudentSettings = {
  displayName: string
  availableHoursPerDay: number
  preferredStudyStart: string
}

export type StudyData = {
  subjects: Subject[]
  topics: Topic[]
  tasks: StudyTask[]
  exams: Exam[]
  sessions: StudySession[]
  materials: StudyMaterial[]
  settings: StudentSettings
}
