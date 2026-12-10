import type { StudyData } from '../types/study'

const dateAt = (dayOffset: number, hour: number) => {
  const date = new Date()
  date.setDate(date.getDate() + dayOffset)
  date.setHours(hour, 0, 0, 0)
  return date.toISOString()
}

export const sampleStudyData: StudyData = {
  subjects: [
    { id: 'subject-bio', name: 'Biology', courseCode: 'BIO 204', color: 'blue' },
    { id: 'subject-stats', name: 'Statistics', courseCode: 'STAT 210', color: 'green' },
    { id: 'subject-history', name: 'World History', courseCode: 'HIST 108', color: 'amber' },
  ],
  topics: [
    { id: 'topic-cell', subjectId: 'subject-bio', name: 'Cellular respiration', unit: 'Unit 4 · Metabolism', difficulty: 'HARD', status: 'IN_PROGRESS' },
    { id: 'topic-genetics', subjectId: 'subject-bio', name: 'Mendelian genetics', unit: 'Unit 5 · Genetics', difficulty: 'MEDIUM', status: 'NOT_STARTED' },
    { id: 'topic-evolution', subjectId: 'subject-bio', name: 'Natural selection', unit: 'Unit 6 · Evolution', difficulty: 'EASY', status: 'COMPLETED' },
    { id: 'topic-probability', subjectId: 'subject-stats', name: 'Probability distributions', unit: 'Unit 3 · Probability', difficulty: 'HARD', status: 'IN_PROGRESS' },
    { id: 'topic-hypothesis', subjectId: 'subject-stats', name: 'Hypothesis testing', unit: 'Unit 4 · Inference', difficulty: 'MEDIUM', status: 'NOT_STARTED' },
    { id: 'topic-regression', subjectId: 'subject-stats', name: 'Linear regression', unit: 'Unit 5 · Modeling', difficulty: 'EASY', status: 'COMPLETED' },
    { id: 'topic-renaissance', subjectId: 'subject-history', name: 'The Italian Renaissance', unit: 'Unit 7 · Early modern Europe', difficulty: 'MEDIUM', status: 'COMPLETED' },
    { id: 'topic-reformation', subjectId: 'subject-history', name: 'Reformation and reform', unit: 'Unit 8 · Religious change', difficulty: 'EASY', status: 'NOT_STARTED' },
  ],
  tasks: [
    { id: 'task-1', subjectId: 'subject-bio', topicId: 'topic-cell', title: 'Review cellular respiration notes', description: 'Focus on the Krebs cycle and ATP yield', scheduledAt: dateAt(0, 10), durationMinutes: 45, completed: false, priority: 'HIGH' },
    { id: 'task-2', subjectId: 'subject-stats', topicId: 'topic-probability', title: 'Practice distribution problems', description: 'Complete problem set 3, questions 1–8', scheduledAt: dateAt(0, 13), durationMinutes: 60, completed: false, priority: 'NORMAL' },
    { id: 'task-3', subjectId: 'subject-history', topicId: 'topic-renaissance', title: 'Make Renaissance flashcards', description: 'Review key figures and dates', scheduledAt: dateAt(0, 15), durationMinutes: 30, completed: true, priority: 'LOW' },
    { id: 'task-4', subjectId: 'subject-bio', topicId: 'topic-genetics', title: 'Read genetics chapter', description: 'Chapter 12, sections 1–3', scheduledAt: dateAt(1, 10), durationMinutes: 50, completed: false, priority: 'NORMAL' },
    { id: 'task-5', subjectId: 'subject-stats', topicId: 'topic-hypothesis', title: 'Review hypothesis testing', description: 'Work through lecture examples', scheduledAt: dateAt(2, 11), durationMinutes: 45, completed: false, priority: 'HIGH' },
  ],
  exams: [
    { id: 'exam-bio', subjectId: 'subject-bio', title: 'Biology midterm', examDate: dateAt(5, 9), location: 'Science Hall 204' },
    { id: 'exam-stats', subjectId: 'subject-stats', title: 'Statistics quiz', examDate: dateAt(12, 14), location: 'Online' },
    { id: 'exam-history', subjectId: 'subject-history', title: 'World History final', examDate: dateAt(24, 10), location: 'Humanities 110' },
  ],
  sessions: [
    { id: 'session-1', subjectId: 'subject-bio', startedAt: dateAt(-6, 9), durationMinutes: 75, focusRating: 4 },
    { id: 'session-2', subjectId: 'subject-stats', startedAt: dateAt(-5, 14), durationMinutes: 90, focusRating: 4 },
    { id: 'session-3', subjectId: 'subject-history', startedAt: dateAt(-4, 10), durationMinutes: 60, focusRating: 3 },
    { id: 'session-4', subjectId: 'subject-bio', startedAt: dateAt(-3, 11), durationMinutes: 105, focusRating: 5 },
    { id: 'session-5', subjectId: 'subject-stats', startedAt: dateAt(-2, 13), durationMinutes: 80, focusRating: 4 },
    { id: 'session-6', subjectId: 'subject-bio', startedAt: dateAt(-1, 9), durationMinutes: 100, focusRating: 4 },
    { id: 'session-7', subjectId: 'subject-history', startedAt: dateAt(0, 8), durationMinutes: 90, focusRating: 5 },
  ],
  materials: [],
  settings: {
    displayName: 'Alex Morgan',
    availableHoursPerDay: 3,
    preferredStudyStart: '09:00',
  },
}
