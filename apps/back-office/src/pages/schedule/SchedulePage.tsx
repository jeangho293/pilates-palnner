import { LeftOutlined, PlusOutlined, RightOutlined } from '@ant-design/icons'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Alert, Button, Card, Empty, Flex, Grid, Segmented, Select, Spin, Tag, Typography } from 'antd'
import dayjs, { type Dayjs } from 'dayjs'
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { classSessionApi } from '../../api/classSessionApi'
import type { ClassSession, ClassType } from '../../api/types'
import { useMe } from '../../auth/AuthContext'
import { PageHeader } from '../../components/PageHeader'
import { CLASS_TYPE_LABEL } from '../../lib/format'
import { tokens } from '../../theme/tokens'
import { SessionCreateDrawer } from './SessionCreateDrawer'
import { SessionDetailModal } from './SessionDetailModal'
import { useAssignableInstructors } from './useAssignableInstructors'

const WEEKDAYS = ['월', '화', '수', '목', '금', '토', '일']

/** 그 날짜가 속한 주의 월요일 */
const mondayOf = (d: Dayjs) => d.startOf('day').subtract((d.day() + 6) % 7, 'day')

/** 시간표 (관리자, bo-schedule) · 내 수업 일정 (강사) */
export function SchedulePage() {
  const me = useMe()
  const isAdmin = me.role === 'admin'
  const screens = Grid.useBreakpoint()
  const [sp, setSp] = useSearchParams()
  const weekStart = mondayOf(sp.get('week') ? dayjs(sp.get('week')) : dayjs())
  const [instructorId, setInstructorId] = useState<number | undefined>()
  const [classType, setClassType] = useState<ClassType | 'all'>('all')
  const [createOpen, setCreateOpen] = useState(false)
  const [selected, setSelected] = useState<number | null>(null)
  const instructors = useAssignableInstructors(isAdmin)

  const params = {
    from: weekStart.format('YYYY-MM-DD'),
    to: weekStart.add(6, 'day').format('YYYY-MM-DD'),
    instructorId: isAdmin ? instructorId : undefined,
    classType: classType === 'all' ? undefined : classType,
  }
  const query = useQuery({
    queryKey: ['class-sessions', 'week', params],
    queryFn: () => classSessionApi.list(params),
    placeholderData: keepPreviousData,
  })

  const byDay = useMemo(() => {
    const days: ClassSession[][] = Array.from({ length: 7 }, () => [])
    for (const s of query.data ?? []) days[(dayjs(s.startedOn).day() + 6) % 7]?.push(s)
    return days
  }, [query.data])

  const moveWeek = (weeks: number | null) =>
    setSp(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (weeks === null) next.delete('week')
        else next.set('week', weekStart.add(weeks * 7, 'day').format('YYYY-MM-DD'))
        return next
      },
      { replace: true },
    )

  const isThisWeek = weekStart.isSame(mondayOf(dayjs()), 'day')
  const empty = query.isSuccess && query.data.length === 0

  return (
    <>
      <PageHeader
        title={isAdmin ? '시간표' : '내 수업 일정'}
        description={
          isAdmin
            ? '수업 일정을 만들고 강사를 배정합니다. 같은 강사의 시간이 겹치면 배정이 막힙니다.'
            : '나에게 배정된 수업 일정입니다. 일정 변경은 관리자에게 요청하세요.'
        }
        extra={
          isAdmin && (
            <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>
              수업 일정 만들기
            </Button>
          )
        }
      />
      <Card>
        <Flex align="center" gap={8} wrap style={{ marginBottom: 16 }}>
          <Button icon={<LeftOutlined />} onClick={() => moveWeek(-1)} aria-label="지난주" />
          <Typography.Text strong style={{ minWidth: 200, textAlign: 'center' }}>
            {weekStart.format('YYYY년 M월 D일')} – {weekStart.add(6, 'day').format('M월 D일')}
          </Typography.Text>
          <Button icon={<RightOutlined />} onClick={() => moveWeek(1)} aria-label="다음 주" />
          <Button onClick={() => moveWeek(null)} disabled={isThisWeek}>
            이번 주
          </Button>
          <Flex gap={8} wrap style={{ marginLeft: 'auto' }}>
            {isAdmin && (
              <Select
                allowClear
                placeholder="전체 강사"
                style={{ minWidth: 160 }}
                options={instructors.data}
                loading={instructors.isPending}
                value={instructorId}
                onChange={setInstructorId}
              />
            )}
            <Segmented<ClassType | 'all'>
              value={classType}
              onChange={setClassType}
              options={[
                { label: '전체', value: 'all' },
                { label: '그룹', value: 'group' },
                { label: '개인', value: 'private' },
              ]}
            />
          </Flex>
        </Flex>
        {query.isError && (
          <Alert
            type="error"
            showIcon
            title="시간표를 불러오지 못했습니다."
            description={query.error.message}
            action={<Button onClick={() => query.refetch()}>다시 시도</Button>}
            style={{ marginBottom: 12 }}
          />
        )}
        <Spin spinning={query.isFetching}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: screens.md ? 'repeat(7, minmax(0, 1fr))' : '1fr',
              gap: 8,
            }}
          >
            {WEEKDAYS.map((label, i) => {
              const date = weekStart.add(i, 'day')
              const isToday = date.isSame(dayjs(), 'day')
              const items = byDay[i] ?? []
              if (!screens.md && items.length === 0) return null
              return (
                <div key={label} style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 }}>
                  <Typography.Text
                    type={isToday ? undefined : 'secondary'}
                    strong={isToday}
                    style={{ textAlign: screens.md ? 'center' : 'left', fontSize: 13 }}
                  >
                    {label} {date.format('M/D')}
                    {isToday && ' · 오늘'}
                  </Typography.Text>
                  {items.map((s) => (
                    <SessionCard key={s.id} session={s} showInstructor={isAdmin} onClick={() => setSelected(s.id)} />
                  ))}
                  {items.length === 0 && (
                    <Typography.Text type="secondary" style={{ textAlign: 'center', fontSize: 12, padding: '8px 0' }}>
                      -
                    </Typography.Text>
                  )}
                </div>
              )
            })}
          </div>
          {empty && (
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description={isAdmin ? '이번 주에는 수업 일정이 없습니다.' : '이번 주에 배정된 수업이 없습니다.'}
            />
          )}
        </Spin>
        <Typography.Text type="secondary" style={{ display: 'block', marginTop: 12, fontSize: 12 }}>
          취소된 수업은 줄을 그어 표시하고, 종료 시각이 지난 수업은 '종료'로 바뀝니다.
        </Typography.Text>
      </Card>
      {isAdmin && (
        <SessionCreateDrawer
          open={createOpen}
          onClose={() => setCreateOpen(false)}
          defaultDate={isThisWeek ? dayjs() : weekStart}
          instructors={instructors.data ?? []}
        />
      )}
      <SessionDetailModal
        sessionId={selected}
        onClose={() => setSelected(null)}
        canManage={isAdmin}
        instructors={instructors.data ?? []}
      />
    </>
  )
}

function SessionCard({ session, showInstructor, onClick }: { session: ClassSession; showInstructor: boolean; onClick: () => void }) {
  const canceled = session.status === 'canceled'
  const finished = session.status === 'finished'
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        textAlign: 'left',
        cursor: 'pointer',
        border: `1px solid ${tokens.neutral.border}`,
        borderLeft: `3px solid ${session.classType === 'private' ? tokens.brand.sub : tokens.brand.main}`,
        borderRadius: 8,
        padding: '6px 8px',
        background: canceled ? tokens.neutral.bg : tokens.neutral.surface,
        opacity: canceled || finished ? 0.65 : 1,
        font: 'inherit',
        fontSize: 12,
      }}
    >
      <div style={{ textDecoration: canceled ? 'line-through' : undefined }}>
        <strong>{dayjs(session.startedOn).format('HH:mm')}</strong> {session.title}
      </div>
      <div style={{ color: tokens.neutral.muted }}>
        {showInstructor && `${session.instructor.name} · `}
        {CLASS_TYPE_LABEL[session.classType].replace(' 수업', '')} · {session.bookedCount}/{session.capacity}
      </div>
      {(canceled || finished) && (
        <Tag style={{ marginTop: 2, fontSize: 11 }} variant="filled">
          {canceled ? '취소됨' : '종료'}
        </Tag>
      )}
    </button>
  )
}
