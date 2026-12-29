import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { App, Button, Card, Col, Descriptions, Empty, Flex, Form, Input, Modal, Row, Select, Table, Tag, Timeline, Typography } from 'antd'
import dayjs from 'dayjs'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { consultationApi } from '../../api/consultationApi'
import { isApiError } from '../../api/errors'
import type { ConsultationDetail } from '../../api/types'
import { PageHeader } from '../../components/PageHeader'
import { ErrorState, LoadingState } from '../../components/QueryStates'
import {
  CHANNEL_LABEL,
  CONSULTATION_NEXT_STAGES,
  CONSULTATION_STAGE_LABEL,
  DESIRED_CLASS_TYPE_LABEL,
  formatDateTime,
  LEAD_SOURCE_LABEL,
} from '../../lib/format'
import { usePageCrumb } from '../../layout/crumb'
import { paths } from '../../routes/paths'
import { StageMoveModal } from './StageMoveModal'
import { useAssigneeOptions, useTrialSessionOptions } from './useConsultationOptions'

/** 상담 상세 (관리자, bo-consultation-detail) */
export function ConsultationDetailPage() {
  const id = Number(useParams().consultationId)
  const { message } = App.useApp()
  const queryClient = useQueryClient()
  const [moveOpen, setMoveOpen] = useState(false)
  const [trialOpen, setTrialOpen] = useState(false)
  const assignees = useAssigneeOptions()
  const query = useQuery({ queryKey: ['consultations', 'detail', id], queryFn: () => consultationApi.get(id) })
  usePageCrumb(query.data?.name)
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['consultations'] })

  const assign = useMutation({
    mutationFn: (assigneeId: number | null) => consultationApi.changeAssignee(id, assigneeId),
    onSuccess: () => {
      message.success('담당 직원을 바꿨습니다.')
      void refresh()
    },
  })

  if (query.isPending) return <Card><LoadingState rows={8} /></Card>
  if (query.isError) return <Card><ErrorState error={query.error} onRetry={() => query.refetch()} /></Card>
  const c = query.data
  const canMove = CONSULTATION_NEXT_STAGES[c.stage].length > 0

  return (
    <>
      <PageHeader
        back={{ to: paths.consultationBoard, label: '상담 CRM' }}
        title={
          <Flex align="center" gap={8} wrap>
            {c.name}
            <Tag color={c.stage === 'enrolled' ? 'success' : c.stage === 'dropped' ? 'default' : 'processing'}>
              {CONSULTATION_STAGE_LABEL[c.stage]}
            </Tag>
            <Tag variant="filled">{CHANNEL_LABEL[c.channel]}</Tag>
          </Flex>
        }
        description={`접수 ${formatDateTime(c.createdAt)} · 현재 단계 ${c.hoursInStage < 24 ? `${c.hoursInStage}시간` : `${Math.floor(c.hoursInStage / 24)}일`}째`}
        extra={
          <>
            {c.memberId && (
              <Link to={paths.memberDetail(c.memberId)}>
                <Button>회원 보기</Button>
              </Link>
            )}
            {canMove && (
              <Button type="primary" onClick={() => setMoveOpen(true)}>
                단계 이동
              </Button>
            )}
          </>
        }
      />
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Flex vertical gap={16}>
            <Card title="신청 정보">
              <Descriptions
                column={1}
                size="small"
                items={[
                  { key: 'phone', label: '휴대폰 번호', children: c.phoneNumber },
                  { key: 'type', label: '희망 수업 종류', children: DESIRED_CLASS_TYPE_LABEL[c.desiredClassType] },
                  { key: 'slot', label: '희망 시간대', children: c.desiredTimeSlot ?? '-' },
                  { key: 'lead', label: '유입경로', children: LEAD_SOURCE_LABEL[c.leadSource] },
                  { key: 'inq', label: '문의 내용', children: <span style={{ whiteSpace: 'pre-wrap' }}>{c.inquiry ?? '-'}</span> },
                  {
                    key: 'cust',
                    label: '연결된 고객',
                    children: c.customerId ? <Link to={paths.customerDetail(c.customerId)}>고객 웹 계정 보기</Link> : '없음 (전화 상담)',
                  },
                  ...(c.dropReason ? [{ key: 'drop', label: '이탈 사유', children: c.dropReason }] : []),
                ]}
              />
            </Card>
            <Card title="담당·체험 수업">
              <Flex vertical gap={12}>
                <div>
                  <Typography.Text strong style={{ display: 'block', marginBottom: 4 }}>담당 직원</Typography.Text>
                  <Select
                    allowClear
                    placeholder="미배정"
                    style={{ minWidth: 220 }}
                    options={assignees.data}
                    value={c.assignee?.id}
                    loading={assign.isPending}
                    onChange={(v?: number) => assign.mutate(v ?? null)}
                  />
                </div>
                <div>
                  <Typography.Text strong style={{ display: 'block', marginBottom: 4 }}>체험 수업</Typography.Text>
                  {c.trialSession ? (
                    <Flex align="center" gap={8} wrap>
                      <span>
                        {dayjs(c.trialSession.startedOn).format('YYYY-MM-DD(dd) HH:mm')} · {c.trialSession.title} · {c.trialSession.instructorName}
                      </span>
                      {c.stage === 'trial_scheduled' && (
                        <Button size="small" onClick={() => setTrialOpen(true)}>
                          변경
                        </Button>
                      )}
                      <Link to={`${paths.schedule}?week=${dayjs(c.trialSession.startedOn).format('YYYY-MM-DD')}`}>시간표에서 보기</Link>
                    </Flex>
                  ) : (
                    <Typography.Text type="secondary">배정된 체험 수업이 없습니다.</Typography.Text>
                  )}
                </div>
              </Flex>
            </Card>
          </Flex>
        </Col>
        <Col xs={24} lg={12}>
          <Flex vertical gap={16}>
            <NotesCard consultation={c} />
            <Card title="단계 이력">
              <Table
                size="small"
                rowKey="id"
                pagination={false}
                dataSource={c.histories}
                columns={[
                  { title: '시각', dataIndex: 'createdAt', render: (v: string) => formatDateTime(v) },
                  {
                    title: '변경',
                    render: (_, h) =>
                      h.fromStage ? `${CONSULTATION_STAGE_LABEL[h.fromStage]} → ${CONSULTATION_STAGE_LABEL[h.toStage]}` : `→ ${CONSULTATION_STAGE_LABEL[h.toStage]} (접수)`,
                  },
                  { title: '직원', render: (_, h) => h.changedBy?.name ?? '고객 웹' },
                  { title: '사유', dataIndex: 'reason', render: (v: string | null) => v ?? '-' },
                ]}
              />
            </Card>
          </Flex>
        </Col>
      </Row>
      <StageMoveModal card={moveOpen ? c : null} onClose={() => setMoveOpen(false)} />
      <TrialChangeModal open={trialOpen} consultation={c} onClose={() => setTrialOpen(false)} />
    </>
  )
}

function NotesCard({ consultation }: { consultation: ConsultationDetail }) {
  const [form] = Form.useForm<{ content: string }>()
  const { message } = App.useApp()
  const queryClient = useQueryClient()
  const add = useMutation({
    mutationFn: (content: string) => consultationApi.addNote(consultation.id, content),
    onSuccess: () => {
      form.resetFields()
      message.success('메모를 남겼습니다.')
      void queryClient.invalidateQueries({ queryKey: ['consultations', 'detail', consultation.id] })
    },
  })
  return (
    <Card title="상담 메모">
      <Form form={form} onFinish={(v) => add.mutate(v.content.trim())} disabled={add.isPending}>
        <Form.Item name="content" rules={[{ required: true, whitespace: true, message: '메모 내용을 입력하세요' }]} style={{ marginBottom: 8 }}>
          <Input.TextArea rows={2} maxLength={2000} placeholder="통화·상담 내용을 남기세요" />
        </Form.Item>
        <Flex justify="flex-end">
          <Button type="primary" htmlType="submit" loading={add.isPending}>
            메모 추가
          </Button>
        </Flex>
      </Form>
      {consultation.notes.length === 0 ? (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="아직 메모가 없습니다." />
      ) : (
        <Timeline
          style={{ marginTop: 16 }}
          items={consultation.notes.map((n) => ({
            key: n.id,
            content: (
              <>
                <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                  {n.author.name} · {formatDateTime(n.createdAt)}
                </Typography.Text>
                <div style={{ whiteSpace: 'pre-wrap' }}>{n.content}</div>
              </>
            ),
          }))}
        />
      )}
    </Card>
  )
}

function TrialChangeModal({ open, consultation, onClose }: { open: boolean; consultation: ConsultationDetail; onClose: () => void }) {
  const [form] = Form.useForm<{ trialSessionId: number }>()
  const { message } = App.useApp()
  const queryClient = useQueryClient()
  const sessions = useTrialSessionOptions(open)
  const change = useMutation({
    mutationFn: (sessionId: number) => consultationApi.changeTrialSession(consultation.id, sessionId),
    meta: { handlesError: true },
    onSuccess: () => {
      message.success('체험 수업을 바꿨습니다.')
      void queryClient.invalidateQueries({ queryKey: ['consultations'] })
      void queryClient.invalidateQueries({ queryKey: ['class-sessions'] })
      onClose()
    },
    onError: (error) => {
      if (isApiError(error) && error.details?.serverCode === 'TRIAL_SESSION_UNAVAILABLE') form.setFields([{ name: 'trialSessionId', errors: [error.message] }])
      else message.error(error.message)
    },
  })
  return (
    <Modal title="체험 수업 변경" open={open} onCancel={onClose} okText="변경" cancelText="취소" onOk={() => form.submit()} okButtonProps={{ loading: change.isPending }} destroyOnHidden>
      <Form form={form} layout="vertical" preserve={false} initialValues={{ trialSessionId: consultation.trialSession?.id }} onFinish={(v) => change.mutate(v.trialSessionId)}>
        <Form.Item name="trialSessionId" label="체험 수업" rules={[{ required: true, message: '체험 수업을 고르세요' }]}>
          <Select options={sessions.data} loading={sessions.isPending} />
        </Form.Item>
      </Form>
    </Modal>
  )
}
