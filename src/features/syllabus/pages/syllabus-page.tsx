import { useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useBootstrap } from '@/features/demo-access/hooks'
import { useAcademicSnapshot } from '@/features/academic/hooks'
import { useSyllabusWorkspace, useUpdateTopicProgress } from '@/features/syllabus/hooks'

const progressSchema = z.object({ progressPercent: z.number().int().min(0).max(100) })
type TopicWithMeta = {
  id: string
  title: string
  progressPercent: number
  subjectId: string
  gradeId: string
  unitId: string
}

export function SyllabusPage() {
  const { data: bootstrap } = useBootstrap()
  const syllabus = useSyllabusWorkspace(bootstrap?.user.id)
  const academic = useAcademicSnapshot(bootstrap?.tenant?.id)
  const [gradeFilter, setGradeFilter] = useState('all')
  const [subjectFilter, setSubjectFilter] = useState('all')
  const canUpdate = bootstrap?.effectivePermissions.includes('SYLLABUS.progress.update') ?? false
  const metadata = useMemo(() => {
    const topics: TopicWithMeta[] = (syllabus.data?.topics ?? []).map((topic) => ({ ...topic }))
    const units = syllabus.data?.units ?? []
    const gradeIds = [...new Set(topics.map((topic) => topic.gradeId))]
    const subjectIds = [...new Set(topics.map((topic) => topic.subjectId))]
    return { topics, units, gradeIds, subjectIds }
  }, [syllabus.data])
  const filteredTopics = metadata.topics.filter(
    (topic) =>
      (gradeFilter === 'all' || topic.gradeId === gradeFilter) &&
      (subjectFilter === 'all' || topic.subjectId === subjectFilter),
  )
  const unitsById = new Map(metadata.units.map((unit) => [unit.id, unit]))
  if (syllabus.isLoading || academic.isLoading)
    return (
      <div className="phase-page">
        <p>Loading syllabus…</p>
      </div>
    )
  if (syllabus.isError || academic.isError)
    return (
      <div className="phase-page">
        <p role="alert">Syllabus progress could not be loaded.</p>
      </div>
    )
  return (
    <div className="phase-page">
      <header className="phase-heading">
        <div>
          <span className="eyebrow">SYLLABUS</span>
          <h2>Topic progress</h2>
          <p>{bootstrap?.tenant?.name} · progress is shared with the class in this demo</p>
        </div>
      </header>
      <section className="phase-metrics">
        <Metric label="Topics" value={metadata.topics.length} />
        <Metric
          label="Complete"
          value={metadata.topics.filter((topic) => topic.progressPercent === 100).length}
        />
        <Metric
          label="In progress"
          value={
            metadata.topics.filter(
              (topic) => topic.progressPercent > 0 && topic.progressPercent < 100,
            ).length
          }
        />
      </section>
      <div className="phase-filters">
        <label>
          Grade
          <select
            aria-label="Filter syllabus by grade"
            value={gradeFilter}
            onChange={(event) => setGradeFilter(event.target.value)}
          >
            <option value="all">All available grades</option>
            {academic.data?.grades
              .filter((grade) => metadata.gradeIds.includes(grade.id))
              .map((grade) => (
                <option key={grade.id} value={grade.id}>
                  {grade.name}
                </option>
              ))}
          </select>
        </label>
        <label>
          Subject
          <select
            aria-label="Filter syllabus by subject"
            value={subjectFilter}
            onChange={(event) => setSubjectFilter(event.target.value)}
          >
            <option value="all">All available subjects</option>
            {academic.data?.subjects
              .filter((subject) => metadata.subjectIds.includes(subject.id))
              .map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.name}
                </option>
              ))}
          </select>
        </label>
      </div>
      <div className="syllabus-topic-list">
        {filteredTopics.map((topic) => (
          <TopicCard
            key={topic.id}
            topic={topic}
            unitTitle={unitsById.get(topic.unitId)?.title ?? 'Unit'}
            gradeName={
              academic.data?.grades.find((grade) => grade.id === topic.gradeId)?.name ?? 'Grade'
            }
            subjectName={
              academic.data?.subjects.find((subject) => subject.id === topic.subjectId)?.name ??
              'Subject'
            }
            canUpdate={canUpdate}
          />
        ))}
        {filteredTopics.length === 0 && (
          <section className="phase-panel">
            <h3>No topics found</h3>
            <p>There are no syllabus topics for the selected grade and subject.</p>
          </section>
        )}
      </div>
    </div>
  )
}

function TopicCard({
  topic,
  unitTitle,
  gradeName,
  subjectName,
  canUpdate,
}: {
  topic: TopicWithMeta
  unitTitle: string
  gradeName: string
  subjectName: string
  canUpdate: boolean
}) {
  const update = useUpdateTopicProgress()
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<z.infer<typeof progressSchema>>({
    resolver: zodResolver(progressSchema),
    defaultValues: { progressPercent: topic.progressPercent },
  })
  useEffect(() => reset({ progressPercent: topic.progressPercent }), [topic.progressPercent, reset])
  const submit = handleSubmit((values) =>
    update.mutate(
      { topicId: topic.id, progressPercent: values.progressPercent },
      { onSuccess: () => reset(values) },
    ),
  )
  return (
    <article className="phase-panel syllabus-topic">
      <div className="syllabus-topic-header">
        <div>
          <span className="eyebrow">
            {gradeName} · {subjectName}
          </span>
          <h3>{topic.title}</h3>
          <p>{unitTitle}</p>
        </div>
        <strong>{topic.progressPercent}%</strong>
      </div>
      <progress aria-label={`${topic.title} completion`} max={100} value={topic.progressPercent}>
        {topic.progressPercent}%
      </progress>
      <div className="syllabus-progress-copy">
        <span>
          {topic.progressPercent === 100
            ? 'Complete'
            : topic.progressPercent === 0
              ? 'Not started'
              : 'In progress'}
        </span>
        <span>{topic.progressPercent} of 100</span>
      </div>
      {canUpdate && (
        <form className="syllabus-update-form" onSubmit={submit}>
          <label>
            Update progress (%)
            <input
              type="number"
              min="0"
              max="100"
              step="1"
              {...register('progressPercent', { valueAsNumber: true })}
            />
          </label>
          <button className="button button--secondary" disabled={!isDirty || update.isPending}>
            {update.isPending ? 'Saving…' : 'Save progress'}
          </button>
          {errors.progressPercent && (
            <span className="field-error">Enter a whole number from 0 to 100.</span>
          )}
          {update.isError && <span className="field-error">{update.error.message}</span>}
        </form>
      )}
    </article>
  )
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <article className="phase-metric">
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  )
}

export default SyllabusPage
