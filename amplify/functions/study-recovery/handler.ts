type RecoveryTask = {
  id: string
  title: string
  durationMinutes: number
  difficulty: number
  completed: boolean
}

type RecoveryEvent = {
  arguments: {
    tasks: string
    examDate: string
    availableHoursPerDay: number
  }
}

export const handler = async (event: RecoveryEvent): Promise<string> => {
  const { tasks: taskJson, examDate, availableHoursPerDay } = event.arguments
  const tasks = JSON.parse(taskJson) as RecoveryTask[]

  if (!Number.isFinite(availableHoursPerDay) || availableHoursPerDay <= 0) {
    throw new Error('Available study hours must be greater than zero.')
  }

  const daysUntilExam = Math.max(
    1,
    Math.ceil((new Date(examDate).getTime() - Date.now()) / 86_400_000),
  )
  const minutesPerDay = Math.floor(availableHoursPerDay * 60)
  let dayOffset = daysUntilExam > 1 ? 1 : 0
  let minutesScheduled = 0

  const revisedTasks = tasks
    .filter((task) => !task.completed)
    .sort(
      (left, right) =>
        right.difficulty - left.difficulty ||
        left.durationMinutes - right.durationMinutes,
    )
    .map((task) => {
      if (minutesScheduled + task.durationMinutes > minutesPerDay) {
        dayOffset = Math.min(dayOffset + 1, daysUntilExam - 1)
        minutesScheduled = 0
      }

      const scheduledDate = new Date()
      scheduledDate.setDate(scheduledDate.getDate() + dayOffset)
      minutesScheduled += task.durationMinutes

      return {
        ...task,
        scheduledDate: scheduledDate.toISOString().slice(0, 10),
      }
    })

  return JSON.stringify({ daysUntilExam, revisedTasks })
}
