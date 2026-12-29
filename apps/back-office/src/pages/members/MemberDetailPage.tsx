import { MinusOutlined, PlusOutlined } from '@ant-design/icons'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert, App, Button, Card, Col, DatePicker, Descriptions, Empty, Flex, Form, Input, InputNumber, List, Modal, Row, Table, Tag, Typography } from 'antd'
import dayjs, { type Dayjs } from 'dayjs'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { memberApi } from '../../api/memberApi'
import type { MemberDetail } from '../../api/types'
import { PageHeader } from '../../components/PageHeader'
import { ErrorState, LoadingState } from '../../components/QueryStates'
import {
  CLASS_TYPE_LABEL,
  formatDate,
  formatDateTime,
  formatWon,
  HOLDING_STATUS_LABEL,
  MEMBERSHIP_STATUS_COLOR,
  MEMBERSHIP_STATUS_LABEL,
} from '../../lib/format'
import { usePageCrumb } from '../../layout/crumb'
import { paths } from '../../routes/paths'

type Membership = MemberDetail['memberships'][number]

/** 회원 상세 (관리자, bo-member-detail) */
export function MemberDetailPage() {
  const id = Number(useParams().memberId)
  const query = useQuery({ queryKey: ['members', 'detail', id], queryFn: () => memberApi.get(id) })
  const [adjusting, setAdjusting] = useState<Membership | null>(null)
  const [holding, setHolding] = useState<Membership | null>(null)
  usePageCrumb(query.data?.name)

  if (query.isPending) return <Card><LoadingState rows={8} /></Card>
  if (query.isError) return <Card><ErrorState error={query.error} onRetry={() => query.refetch()} /></Card>
  const m = query.data
  const [current, ...past] = m.memberships
  const adjustments = m.memberships.flatMap((ms) => ms.adjustments.map((a) => ({ ...a, productName: ms.productName })))

  return (
    <>
      <PageHeader
        back={{ to: paths.memberList, label: '회원 목록' }}
        title={m.name}
        description={`${m.phoneNumber} · 등록일 ${formatDate(m.registeredOn)} · ${m.customerId ? '고객 웹 계정 연결됨' : '센터 직접 등록'}`}
        extra={
          m.sourceConsultationId && (
            <Link to={paths.consultationDetail(m.sourceConsultationId)}>
              <Button>원래 상담 보기</Button>
            </Link>
          )
        }
      />
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Flex vertical gap={16}>
            <Card title="회원권">
              {current ? (
                <MembershipCard membership={current} memberId={m.id} onAdjust={() => setAdjusting(current)} onHold={() => setHolding(current)} />
              ) : (
                <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="회원권이 없습니다." />
              )}
              {past.length > 0 && (
                <Flex vertical gap={8} style={{ marginTop: 12 }}>
                  <Typography.Text type="secondary">지난 회원권</Typography.Text>
                  {past.map((p) => (
                    <MembershipCard key={p.id} membership={p} memberId={m.id} compact onAdjust={() => setAdjusting(p)} onHold={() => setHolding(p)} />
                  ))}
                </Flex>
              )}
            </Card>
            <MemoCard member={m} />
          </Flex>
        </Col>
        <Col xs={24} lg={12}>
          <Flex vertical gap={16}>
          <Card title={`다가오는 예약 ${m.upcomingReservations.length}건`}>
            {m.upcomingReservations.length ? (
              <List
                size="small"
                dataSource={m.upcomingReservations}
                renderItem={(r) => (
                  <List.Item extra={<Link to={paths.sessionRoster(r.sessionId)}>명단</Link>}>
                    <List.Item.Meta title={r.title} description={`${dayjs(r.startedOn).format('M월 D일(dd) HH:mm')} · ${r.instructorName}`} />
                  </List.Item>
                )}
              />
            ) : (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="예정된 예약이 없습니다. 시간표의 예약 명단에서 대리 예약할 수 있습니다." />
            )}
          </Card>
          <Card title="조정 이력">
            <Table
              size="small"
              rowKey="id"
              pagination={false}
              dataSource={adjustments}
              locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="아직 조정한 적이 없습니다." /> }}
              columns={[
                { title: '시각', dataIndex: 'createdAt', render: (v: string) => formatDateTime(v) },
                {
                  title: '변경',
                  render: (_, a) => `${a.beforeCount} → ${a.afterCount} (${a.delta > 0 ? '+' : ''}${a.delta})`,
                },
                { title: '사유', dataIndex: 'reason' },
                { title: '직원', render: (_, a) => a.adjustedBy.name },
              ]}
            />
          </Card>
          </Flex>
        </Col>
      </Row>
      <AdjustModal membership={adjusting} memberId={m.id} onClose={() => setAdjusting(null)} />
      <HoldModal membership={holding} onClose={() => setHolding(null)} />
    </>
  )
}

function MembershipCard({
  membership: ms,
  memberId,
  onAdjust,
  onHold,
  compact,
}: {
  membership: Membership
  memberId: number
  onAdjust: () => void
  onHold: () => void
  compact?: boolean
}) {
  const { message, modal } = App.useApp()
  const queryClient = useQueryClient()
  const release = useMutation({
    mutationFn: (holdingId: number) => memberApi.releaseHolding(holdingId),
    onSuccess: (res) => {
      message.success(`홀딩을 해제했습니다. 만료일이 ${formatDate(res.expiredOn)}로 당겨졌습니다 (${res.returnedDays}일).`)
      void queryClient.invalidateQueries({ queryKey: ['members', 'detail', memberId] })
    },
  })
  const confirmRelease = (h: Membership['holdings'][number]) =>
    modal.confirm({
      title: '홀딩을 해제할까요?',
      content: `${formatDate(h.startedOn)} ~ ${formatDate(h.endedOn)} 홀딩을 지금 끝냅니다. 쓰지 않은 일수만큼 만료일이 당겨집니다.`,
      okText: '해제',
      cancelText: '닫기',
      onOk: () => release.mutateAsync(h.id),
    })
  const usable = ms.status !== 'expired' && ms.status !== 'refunded'
  return (
    <Card size="small" type={compact ? 'inner' : undefined}>
      <Flex align="center" gap={8} wrap style={{ marginBottom: 8 }}>
        <Typography.Text strong>{ms.productName}</Typography.Text>
        <Tag color={MEMBERSHIP_STATUS_COLOR[ms.status]}>{MEMBERSHIP_STATUS_LABEL[ms.status]}</Tag>
        <Tag variant="filled">{CLASS_TYPE_LABEL[ms.classType]}</Tag>
      </Flex>
      <Descriptions
        column={1}
        size="small"
        items={[
          { key: 'remain', label: '잔여 횟수', children: <b>{ms.remainingCount} / {ms.totalCount}회</b> },
          { key: 'period', label: '기간', children: `${formatDate(ms.startedOn)} ~ ${formatDate(ms.expiredOn)}` },
          {
            key: 'paid',
            label: '결제',
            children: (
              <span>
                {formatWon(ms.paidAmount)} · {ms.paymentMethod === 'onsite' ? '현장 결제' : '토스'}
                {ms.issuedBy ? ` · ${ms.issuedBy.name}` : ''}
                {ms.paymentId && (
                  <>
                    {' · '}
                    <Link to={paths.paymentDetail(ms.paymentId)}>결제 상세</Link>
                  </>
                )}
              </span>
            ),
          },
          ...(ms.refundedOn ? [{ key: 'refund', label: '환불', children: formatDateTime(ms.refundedOn) }] : []),
        ]}
      />
      {ms.holdings.length > 0 && (
        <Flex vertical gap={4} style={{ marginTop: 8 }}>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            홀딩 이력
          </Typography.Text>
          {ms.holdings.map((h) => (
            <Flex key={h.id} gap={8} align="center" wrap style={{ fontSize: 13 }}>
              <Tag color={h.status === 'holding' ? 'warning' : 'default'}>{HOLDING_STATUS_LABEL[h.status]}</Tag>
              <span>
                {formatDate(h.startedOn)} ~ {formatDate(h.endedOn)} ({h.days}일)
              </span>
              {h.reason && <Typography.Text type="secondary">{h.reason}</Typography.Text>}
              {h.status === 'holding' && (
                <Button size="small" type="link" onClick={() => confirmRelease(h)}>
                  조기 해제
                </Button>
              )}
            </Flex>
          ))}
        </Flex>
      )}
      {usable && (
        <Flex gap={8} style={{ marginTop: 8 }}>
          <Button size="small" onClick={onAdjust}>
            잔여 횟수 조정
          </Button>
          <Button size="small" onClick={onHold}>
            홀딩
          </Button>
        </Flex>
      )}
    </Card>
  )
}

function AdjustModal({ membership, memberId, onClose }: { membership: Membership | null; memberId: number; onClose: () => void }) {
  const [form] = Form.useForm<{ delta: number; reason: string }>()
  const delta = Form.useWatch('delta', form) ?? 0
  const { message } = App.useApp()
  const queryClient = useQueryClient()
  const adjust = useMutation({
    mutationFn: (v: { delta: number; reason: string }) => memberApi.adjust(membership!.id, v),
    onSuccess: (res) => {
      message.success(`잔여 횟수를 ${res.remainingCount}회로 조정했습니다.`)
      void queryClient.invalidateQueries({ queryKey: ['members'] })
      onClose()
    },
  })
  const before = membership?.remainingCount ?? 0
  const after = before + (delta || 0)
  return (
    <Modal
      title="잔여 횟수 조정"
      open={!!membership}
      onCancel={onClose}
      okText="조정"
      cancelText="취소"
      okButtonProps={{ loading: adjust.isPending }}
      onOk={() => form.submit()}
      destroyOnHidden
      key={memberId}
    >
      <Typography.Paragraph type="secondary">
        현재 {before}회. 조정 내역은 누가·언제·왜 바꿨는지 이력에 남습니다. 0회 아래로는 줄일 수 없습니다.
      </Typography.Paragraph>
      <Form form={form} layout="vertical" preserve={false} initialValues={{ delta: 1 }} onFinish={(v) => adjust.mutate({ delta: v.delta, reason: v.reason.trim() })}>
        <Form.Item
          label="증감"
          name="delta"
          extra={`조정 후 ${Math.max(0, after)}회`}
          rules={[
            { required: true, message: '증감을 입력하세요' },
            {
              validator: (_, v: number) =>
                v === 0
                  ? Promise.reject(new Error('0이 아닌 값으로 입력하세요'))
                  : before + v < 0
                    ? Promise.reject(new Error('0회 아래로는 줄일 수 없습니다'))
                    : Promise.resolve(),
            },
          ]}
        >
          <Flex gap={8} align="center">
            <Button icon={<MinusOutlined />} onClick={() => form.setFieldValue('delta', (delta || 0) - 1)} aria-label="1회 빼기" />
            <InputNumber
              precision={0}
              value={delta}
              onChange={(v) => form.setFieldValue('delta', v ?? 0)}
              formatter={(v) => (Number(v) > 0 ? `+${v}` : `${v}`)}
              parser={(v) => Number((v ?? '').replace('+', ''))}
              style={{ width: 100 }}
            />
            <Button icon={<PlusOutlined />} onClick={() => form.setFieldValue('delta', (delta || 0) + 1)} aria-label="1회 더하기" />
          </Flex>
        </Form.Item>
        <Form.Item label="사유 (필수)" name="reason" rules={[{ required: true, whitespace: true, message: '조정 사유를 입력하세요' }]}>
          <Input maxLength={200} placeholder="예: 강사 사정으로 수업 취소 보상" />
        </Form.Item>
      </Form>
    </Modal>
  )
}

/** 홀딩 — 한 번에 1~30일, 오늘 이후 시작. 만료일이 일수만큼 늦춰진다 */
function HoldModal({ membership, onClose }: { membership: Membership | null; onClose: () => void }) {
  const { message } = App.useApp()
  const queryClient = useQueryClient()
  const [form] = Form.useForm<{ startedOn: Dayjs; days: number; reason?: string }>()
  const startedOn = Form.useWatch('startedOn', form)
  const days = Form.useWatch('days', form)
  const [error, setError] = useState<string | null>(null)
  const hold = useMutation({
    mutationFn: (v: { startedOn: Dayjs; days: number; reason?: string }) =>
      memberApi.hold(membership!.id, { startedOn: v.startedOn.format('YYYY-MM-DD'), days: v.days, reason: v.reason?.trim() || undefined }),
    meta: { handlesError: true },
    onSuccess: (res) => {
      message.success(`홀딩했습니다. 만료일이 ${formatDate(res.expiredOn)}로 늦춰졌습니다.`)
      void queryClient.invalidateQueries({ queryKey: ['members'] })
      close()
    },
    onError: (e) => setError(e.message),
  })
  const close = () => {
    setError(null)
    onClose()
  }
  const validDays = typeof days === 'number' && days >= 1 && days <= 30

  return (
    <Modal
      title="회원권 홀딩"
      open={!!membership}
      onCancel={close}
      okText="홀딩"
      cancelText="취소"
      okButtonProps={{ loading: hold.isPending }}
      onOk={() => form.submit()}
      destroyOnHidden
    >
      {membership && (
        <Form
          form={form}
          layout="vertical"
          preserve={false}
          initialValues={{ startedOn: dayjs(), days: 7 }}
          onFinish={(v) => hold.mutate(v)}
        >
          <Typography.Paragraph type="secondary">
            {membership.productName} · 현재 만료일 {formatDate(membership.expiredOn)}. 홀딩 기간에는 예약할 수 없고, 그 기간에 이미 잡힌 예약이 있으면
            먼저 취소해야 합니다.
          </Typography.Paragraph>
          {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 12 }} closable onClose={() => setError(null)} />}
          <Flex gap={12} wrap>
            <Form.Item label="시작일" name="startedOn" rules={[{ required: true, message: '시작일을 고르세요' }]}>
              <DatePicker disabledDate={(d) => d.isBefore(dayjs(), 'day')} allowClear={false} />
            </Form.Item>
            <Form.Item
              label="일수"
              name="days"
              rules={[
                { required: true, message: '일수를 입력하세요' },
                { type: 'number', min: 1, max: 30, message: '한 번에 1~30일까지 할 수 있습니다' },
              ]}
            >
              <InputNumber min={1} max={30} precision={0} suffix="일" style={{ width: 120 }} />
            </Form.Item>
          </Flex>
          {startedOn && validDays && (
            <Alert
              type="info"
              showIcon
              style={{ marginBottom: 12 }}
              title={`${startedOn.format('M월 D일')} ~ ${startedOn.add(days - 1, 'day').format('M월 D일')} 홀딩 → 만료일 ${dayjs(membership.expiredOn).add(days, 'day').format('YYYY-MM-DD')}`}
            />
          )}
          <Form.Item label="사유 (선택)" name="reason">
            <Input maxLength={200} placeholder="예: 해외 출장" />
          </Form.Item>
        </Form>
      )}
    </Modal>
  )
}

function MemoCard({ member }: { member: MemberDetail }) {
  const [memo, setMemo] = useState(member.memo ?? '')
  const { message } = App.useApp()
  const queryClient = useQueryClient()
  const save = useMutation({
    mutationFn: () => memberApi.changeMemo(member.id, memo),
    onSuccess: () => {
      message.success('메모를 저장했습니다.')
      void queryClient.invalidateQueries({ queryKey: ['members', 'detail', member.id] })
    },
  })
  return (
    <Card title="직원 메모">
      <Input.TextArea rows={3} maxLength={2000} value={memo} onChange={(e) => setMemo(e.target.value)} placeholder="부상 이력 등 직원끼리 공유할 내용" />
      <Flex justify="flex-end" style={{ marginTop: 8 }}>
        <Button onClick={() => save.mutate()} loading={save.isPending} disabled={memo === (member.memo ?? '')}>
          저장
        </Button>
      </Flex>
    </Card>
  )
}
