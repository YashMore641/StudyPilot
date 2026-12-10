import { a, defineData, type ClientSchema } from '@aws-amplify/backend'
import { studyRecovery } from '../functions/study-recovery/resource'

const SyllabusUnit = a.customType({
  name: a.string().required(),
  topics: a.string().array().required(),
})

const SyllabusSubject = a.customType({
  name: a.string().required(),
  courseCode: a.string(),
  units: a.ref('SyllabusUnit').array().required(),
})

const SyllabusAnalysis = a.customType({
  subjects: a.ref('SyllabusSubject').array().required(),
})

const SuggestedStudySession = a.customType({
  topicId: a.id().required(),
  title: a.string().required(),
  date: a.string().required(),
  startTime: a.string().required(),
  durationMinutes: a.integer().required(),
  reason: a.string().required(),
})

const GeneratedStudyPlan = a.customType({
  sessions: a.ref('SuggestedStudySession').array().required(),
})

const schema = a.schema({
  SyllabusUnit,
  SyllabusSubject,
  SyllabusAnalysis,
  SuggestedStudySession,
  GeneratedStudyPlan,
  StudentProfile: a
    .model({
      displayName: a.string().required(),
      availableHoursPerDay: a.integer().required(),
      preferredStudyStart: a.string(),
      subjects: a.string().array(),
    })
    .authorization((allow) => [allow.owner()]),
  Subject: a
    .model({
      name: a.string().required(),
      courseCode: a.string(),
      color: a.string(),
    })
    .authorization((allow) => [allow.owner()]),
  Topic: a
    .model({
      subjectId: a.id().required(),
      name: a.string().required(),
      unit: a.string().required(),
      difficulty: a.enum(['EASY', 'MEDIUM', 'HARD']),
      status: a.enum(['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED']),
    })
    .authorization((allow) => [allow.owner()]),
  Exam: a
    .model({
      subjectId: a.id().required(),
      title: a.string().required(),
      examDate: a.datetime().required(),
      location: a.string(),
    })
    .authorization((allow) => [allow.owner()]),
  StudyTask: a
    .model({
      subjectId: a.id().required(),
      topicId: a.id(),
      title: a.string().required(),
      description: a.string(),
      scheduledAt: a.datetime().required(),
      durationMinutes: a.integer().required(),
      completed: a.boolean().required(),
      priority: a.enum(['LOW', 'NORMAL', 'HIGH']),
    })
    .authorization((allow) => [allow.owner()]),
  StudySession: a
    .model({
      subjectId: a.id().required(),
      taskId: a.id(),
      startedAt: a.datetime().required(),
      durationMinutes: a.integer().required(),
      focusRating: a.integer(),
    })
    .authorization((allow) => [allow.owner()]),
  StudyMaterial: a
    .model({
      name: a.string().required(),
      storagePath: a.string().required(),
      extractedText: a.string(),
      uploadedAt: a.datetime().required(),
    })
    .authorization((allow) => [allow.owner()]),
  studyAssistant: a
    .conversation({
      aiModel: a.ai.model('Claude 3.5 Haiku'),
      systemPrompt:
        'You are StudyPilot, a supportive college study assistant. Explain concepts clearly, check for understanding, and create practice questions when asked. Treat supplied study material context as the primary source; do not claim to have read material that was not supplied.',
    })
    .authorization((allow) => allow.owner()),
  analyzeSyllabus: a
    .generation({
      aiModel: a.ai.model('Claude 3.5 Haiku'),
      systemPrompt:
        'Extract subjects, units, and concise topic names from the provided syllabus text. Return only information supported by the text. Do not invent dates or requirements.',
    })
    .arguments({
      syllabusText: a.string().required(),
    })
    .returns(a.ref('SyllabusAnalysis'))
    .authorization((allow) => allow.authenticated()),
  generateStudyPlan: a
    .generation({
      aiModel: a.ai.model('Claude 3.5 Haiku'),
      systemPrompt:
        'Create a realistic study plan that fits the given available hours and exam date. Prioritize difficult and incomplete topics. Use each supplied topic id exactly as its topicId. Return concise, actionable study sessions with ISO dates and 24-hour start times.',
    })
    .arguments({
      topics: a.string().required(),
      examDate: a.datetime().required(),
      availableHoursPerDay: a.integer().required(),
    })
    .returns(a.ref('GeneratedStudyPlan'))
    .authorization((allow) => allow.authenticated()),
  recoverStudyPlan: a
    .query()
    .arguments({
      tasks: a.string().required(),
      examDate: a.datetime().required(),
      availableHoursPerDay: a.integer().required(),
    })
    .returns(a.string())
    .handler(a.handler.function(studyRecovery))
    .authorization((allow) => [allow.authenticated()]),
})

export type Schema = ClientSchema<typeof schema>

export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: 'userPool',
  },
})
