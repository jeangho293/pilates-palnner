import { PhoneOutlined, SearchOutlined, WarningOutlined } from '@ant-design/icons'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Alert, Badge, Button, Card, Empty, Flex, Input, Segmented, Select, Spin, Tag, Typography } from 'antd'
import dayjs from 'dayjs'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { consultationApi } from '../../api/consultationApi'
import type { ConsultationCard, ConsultationChannel } from '../../api/types'
import { useMe } from '../../auth/AuthContext'
import { PageHeader } from '../../components/PageHeader'
import {
  CHANNEL_LABEL,
  CONSULTATION_NEXT_STAGES,
  CONSULTATION_STAGE_LABEL,
  CONSULTATION_STAGES,
  DESIRED_CLASS_TYPE_LABEL,
} from '../../lib/format'
import { useDebouncedCallback } from '../../lib/useDebouncedCallback'
import { paths } from '../../routes/paths'
import { tokens } from '../../theme/tokens'
import { ConsultationCreateDrawer } from './ConsultationCreateDrawer'
import { StageMoveModal } from './StageMoveModal'
import { useAssigneeOptions } from './useConsultationOptions'

/** 신청 단계 체류 경고 기준(시간) — 성공 지표: 신청 단계 24시간 초과 0건 */
const APPLIED_WARN_HOURS = 20
const APPLIED_LIMIT_HOURS = 24

/** 상담 CRM 칸반 보드 (관리자, bo-consultation-board) */
export function ConsultationBoardPage() {
  const me = useMe()
  const [keyword, setKeyword] = useState('')
  const [text, setText] = useState('')
  const [mine, setMine] = useState(false)
  const [assigneeId, setAssigneeId] = useState<number | undefined>()
  const [channel, setChannel] = useState<ConsultationChannel | 'all'>('all')
  const [createOpen, setCreateOpen] = useState(false)
  const [moving, setMoving] = useState<ConsultationCard | null>(null)
  const assignees = useAssigneeOptions()
  const debounced = useDebouncedCallback((v: string) => setKeyword(v.trim()), 300)

  const params = {
    keyword: keyword || undefined,
    assigneeId: mine ? me.id : assigneeId,
    channel: channel === 'all' ? undefined : channel,
  }
  const query = useQuery({
    queryKey: ['consultations', 'board', params],
    queryFn: () => consultationApi.board(params),
    placeholderData: keepPreviousData,
  })
  const cards = query.data ?? []
  const overdue = cards.filter((c) => c.stage === 'applied' && c.hoursInStage >= APPLIED_LIMIT_HOURS).length

  return (
    <>
      <PageHeader
        title="상담 CRM"
        description="상담 신청을 단계별로 옮겨 등록까지 이어 가세요. 신청 단계에 오래 머문 상담은 빨갛게 표시됩니다."
        extra={
          <Button type="primary" icon={<PhoneOutlined />} onClick={() => setCreateOpen(true)}>
            전화 상담 등록
          </Button>
        }
      />
      {overdue > 0 && (
        <Alert
          type="error"
          showIcon
          icon={<WarningOutlined />}
          title={`신청 단계에 24시간 넘게 머문 상담이 ${overdue}건 있습니다. 먼저 연락해 주세요.`}
          style={{ marginBottom: 16 }}
        />
      )}
      <Card styles={{ body: { padding: 12 } }} style={{ marginBottom: 16 }}>
        <Flex gap={8} wrap align="center">
          <Input
            allowClear
            prefix={<SearchOutlined />}
            placeholder="이름·휴대폰 번호 뒷자리"
            value={text}
            onChange={(e) => {
              setText(e.target.value)
              debounced(e.target.value)
            }}
            style={{ maxWidth: 260, flex: '1 1 200px' }}
          />
          <Segmented
            value={mine ? 'mine' : 'all'}
            onChange={(v) => setMine(v === 'mine')}
            options={[
              { label: '전체 담당', value: 'all' },
              { label: '내 담당', value: 'mine' },
            ]}
          />
          {!mine && (
            <Select allowClear placeholder="담당 직원" style={{ minWidth: 140 }} options={assignees.data} value={assigneeId} onChange={setAssigneeId} />
          )}
          <Segmented<ConsultationChannel | 'all'>
            value={channel}
            onChange={setChannel}
            options={[
              { label: '전체 경로', value: 'all' },
              { label: '고객 웹', value: 'web' },
              { label: '전화', value: 'phone' },
            ]}
          />
          <Typography.Text type="secondary" style={{ marginLeft: 'auto', fontSize: 13 }}>
            상담 {cards.length}건
          </Typography.Text>
        </Flex>
      </Card>
      {query.isError && (
        <Alert
          type="error"
          showIcon
          title="상담 보드를 불러오지 못했습니다."
          description={query.error.message}
          action={<Button onClick={() => query.refetch()}>다시 시도</Button>}
          style={{ marginBottom: 12 }}
        />
      )}
      <Spin spinning={query.isFetching}>
        {query.isSuccess && cards.length === 0 && !params.keyword && !params.assigneeId && !params.channel ? (
          <Card>
            <Empty description="아직 접수된 상담 신청이 없습니다. 고객 웹에서 신청이 들어오거나 전화 상담을 등록하면 여기에 나타납니다." />
          </Card>
        ) : (
          <div style={{ display: 'flex', gap: 12, overflowX: 'auto', paddingBottom: 8, alignItems: 'flex-start' }}>
            {CONSULTATION_STAGES.map((stage) => {
              const items = cards.filter((c) => c.stage === stage)
              return (
                <div
                  key={stage}
                  style={{
                    flex: '1 0 200px',
                    minWidth: 200,
                    background: tokens.neutral.surface2,
                    borderRadius: 10,
                    padding: 8,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <Flex align="center" gap={6} style={{ padding: '2px 4px' }}>
                    <Typography.Text strong>{CONSULTATION_STAGE_LABEL[stage]}</Typography.Text>
                    <Badge count={items.length} showZero color={tokens.neutral.muted} />
                  </Flex>
                  {items.map((c) => (
                    <ConsultationCardView key={c.id} card={c} onMove={() => setMoving(c)} />
                  ))}
                  {items.length === 0 && (
                    <Typography.Text type="secondary" style={{ textAlign: 'center', fontSize: 12, padding: 12 }}>
                      없음
                    </Typography.Text>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </Spin>
      <ConsultationCreateDrawer open={createOpen} onClose={() => setCreateOpen(false)} assignees={assignees.data ?? []} />
      <StageMoveModal card={moving} onClose={() => setMoving(null)} />
    </>
  )
}

function ConsultationCardView({ card, onMove }: { card: ConsultationCard; onMove: () => void }) {
  const navigate = useNavigate()
  const overdue = card.stage === 'applied' && card.hoursInStage >= APPLIED_LIMIT_HOURS
  const warn = card.stage === 'applied' && !overdue && card.hoursInStage >= APPLIED_WARN_HOURS
  const canMove = CONSULTATION_NEXT_STAGES[card.stage].length > 0
  return (
    <Card
      size="small"
      hoverable
      onClick={() => navigate(paths.consultationDetail(card.id))}
      style={{ borderColor: overdue ? tokens.semantic.danger : undefined }}
      styles={{ body: { padding: 10, display: 'flex', flexDirection: 'column', gap: 4 } }}
    >
      <Flex align="center" gap={4} wrap>
        <Typography.Text strong>{card.name}</Typography.Text>
        <Tag variant="filled" style={{ marginInlineEnd: 0 }}>
          {CHANNEL_LABEL[card.channel]}
        </Tag>
        <Tag variant="filled" style={{ marginInlineEnd: 0 }}>
          {DESIRED_CLASS_TYPE_LABEL[card.desiredClassType]}
        </Tag>
      </Flex>
      <Typography.Text type="secondary" style={{ fontSize: 12 }}>
        {card.trialSession
          ? `체험 ${dayjs(card.trialSession.startedOn).format('M/D HH:mm')} · ${card.trialSession.title}`
          : card.stage === 'dropped'
            ? `사유: ${card.dropReason ?? '-'}`
            : `${stayLabel(card.hoursInStage)} 전 ${card.stage === 'applied' ? '접수' : '이동'}`}
      </Typography.Text>
      <Typography.Text type="secondary" style={{ fontSize: 12 }}>
        담당 {card.assignee?.name ?? '미배정'}
      </Typography.Text>
      {(overdue || warn) && (
        <Typography.Text type="danger" style={{ fontSize: 12 }}>
          {overdue ? '신청 단계 24시간 초과' : '신청 단계 24시간 임박'}
        </Typography.Text>
      )}
      {canMove && (
        <Button
          size="small"
          style={{ alignSelf: 'flex-start', marginTop: 2 }}
          onClick={(e) => {
            e.stopPropagation()
            onMove()
          }}
        >
          단계 이동 ▸
        </Button>
      )}
    </Card>
  )
}

function stayLabel(hours: number) {
  if (hours < 1) return '방금'
  if (hours < 24) return `${hours}시간`
  return `${Math.floor(hours / 24)}일`
}
