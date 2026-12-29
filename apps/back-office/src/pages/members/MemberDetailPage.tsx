import { MinusOutlined, PlusOutlined } from '@ant-design/icons'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { App, Button, Card, Col, Descriptions, Empty, Flex, Form, Input, InputNumber, Modal, Row, Table, Tag, Typography } from 'antd'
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
                <MembershipCard membership={current} onAdjust={() => setAdjusting(current)} />
              ) : (
                <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="회원권이 없습니다." />
              )}
              {past.length > 0 && (
                <Flex vertical gap={8} style={{ marginTop: 12 }}>
                  <Typography.Text type="secondary">지난 회원권</Typography.Text>
                  {past.map((p) => (
                    <MembershipCard key={p.id} membership={p} compact onAdjust={() => setAdjusting(p)} />
                  ))}
                </Flex>
              )}
            </Card>
            <MemoCard member={m} />
          </Flex>
        </Col>
        <Col xs={24} lg={12}>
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
        </Col>
      </Row>
      <AdjustModal membership={adjusting} memberId={m.id} onClose={() => setAdjusting(null)} />
    </>
  )
}

function MembershipCard({ membership: ms, onAdjust, compact }: { membership: Membership; onAdjust: () => void; compact?: boolean }) {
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
            children: `${formatWon(ms.paidAmount)} · ${ms.paymentMethod === 'onsite' ? '현장 결제' : '토스'}${ms.issuedBy ? ` · ${ms.issuedBy.name}` : ''}`,
          },
        ]}
      />
      {ms.status !== 'expired' && (
        <Button size="small" style={{ marginTop: 8 }} onClick={onAdjust}>
          잔여 횟수 조정
        </Button>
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
