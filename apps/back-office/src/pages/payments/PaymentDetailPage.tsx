import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert, App, Button, Card, Col, Descriptions, Flex, Form, Input, Modal, Row, Tag, Typography } from 'antd'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { paymentApi } from '../../api/paymentApi'
import type { PaymentDetail } from '../../api/types'
import { PageHeader } from '../../components/PageHeader'
import { ErrorState, LoadingState } from '../../components/QueryStates'
import {
  formatDate,
  formatDateTime,
  formatWon,
  MEMBERSHIP_STATUS_COLOR,
  MEMBERSHIP_STATUS_LABEL,
  PAYMENT_METHOD_LABEL,
  PAYMENT_STATUS_COLOR,
  PAYMENT_STATUS_LABEL,
} from '../../lib/format'
import { usePageCrumb } from '../../layout/crumb'
import { paths } from '../../routes/paths'

/** 결제 상세 (관리자, bo-payment-detail) — 테스트 환불 */
export function PaymentDetailPage() {
  const id = Number(useParams().paymentId)
  const query = useQuery({ queryKey: ['payments', 'detail', id], queryFn: () => paymentApi.get(id) })
  const [refundOpen, setRefundOpen] = useState(false)
  usePageCrumb(query.data ? `${query.data.member.name} · ${query.data.productName}` : undefined)

  if (query.isPending) return <Card><LoadingState rows={8} /></Card>
  if (query.isError) return <Card><ErrorState error={query.error} onRetry={() => query.refetch()} /></Card>
  const p = query.data

  return (
    <>
      <PageHeader
        back={{ to: paths.paymentList, label: '결제 내역' }}
        title={`${formatWon(p.amount)} · ${p.productName}`}
        description={`${p.member.name} · ${PAYMENT_METHOD_LABEL[p.method]} · ${p.paidOn ? formatDateTime(p.paidOn) : '결제 전'}`}
        extra={
          p.refundPreview && (
            <Button danger onClick={() => setRefundOpen(true)}>
              환불
            </Button>
          )
        }
      />
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card title="결제 정보">
            <Descriptions
              column={1}
              size="small"
              bordered
              items={[
                { key: 'status', label: '상태', children: <Tag color={PAYMENT_STATUS_COLOR[p.status]}>{PAYMENT_STATUS_LABEL[p.status]}</Tag> },
                { key: 'member', label: '회원', children: <Link to={paths.memberDetail(p.member.id)}>{p.member.name}</Link> },
                { key: 'amount', label: '결제 금액', children: formatWon(p.amount) },
                { key: 'method', label: '결제 수단', children: PAYMENT_METHOD_LABEL[p.method] },
                { key: 'order', label: '주문 번호', children: <Typography.Text copyable>{p.orderId}</Typography.Text> },
                ...(p.paymentKeyMasked ? [{ key: 'key', label: '결제 키', children: p.paymentKeyMasked }] : []),
                ...(p.recordedBy ? [{ key: 'rec', label: '기록한 직원', children: p.recordedBy.name }] : []),
                ...(p.failureReason ? [{ key: 'fail', label: '실패 사유', children: p.failureReason }] : []),
              ]}
            />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Flex vertical gap={16}>
            {p.refund && (
              <Card title="환불">
                <Descriptions
                  column={1}
                  size="small"
                  bordered
                  items={[
                    { key: 'amount', label: '환불 금액', children: <b>{formatWon(p.refund.amount)}</b> },
                    { key: 'when', label: '환불 시각', children: formatDateTime(p.refund.refundedOn) },
                    { key: 'reason', label: '사유', children: p.refund.reason },
                    { key: 'by', label: '처리 직원', children: p.refund.refundedBy?.name ?? '-' },
                  ]}
                />
              </Card>
            )}
            <Card title="회원권">
              {p.membership ? (
                <Descriptions
                  column={1}
                  size="small"
                  items={[
                    {
                      key: 'name',
                      label: '상품',
                      children: (
                        <Flex gap={6} align="center">
                          {p.membership.productName}
                          <Tag color={MEMBERSHIP_STATUS_COLOR[p.membership.status]}>{MEMBERSHIP_STATUS_LABEL[p.membership.status]}</Tag>
                        </Flex>
                      ),
                    },
                    { key: 'remain', label: '잔여 횟수', children: `${p.membership.remainingCount} / ${p.membership.totalCount}회` },
                    { key: 'exp', label: '만료일', children: formatDate(p.membership.expiredOn) },
                  ]}
                />
              ) : (
                <Typography.Text type="secondary">연결된 회원권이 없습니다.</Typography.Text>
              )}
            </Card>
          </Flex>
        </Col>
      </Row>
      <RefundModal payment={refundOpen ? p : null} onClose={() => setRefundOpen(false)} />
    </>
  )
}

/** 테스트 환불 — 사용한 횟수만큼 빼고 돌려준다 (결제 금액 × 잔여 / 전체, 원 단위 내림) */
function RefundModal({ payment, onClose }: { payment: PaymentDetail | null; onClose: () => void }) {
  const { message } = App.useApp()
  const queryClient = useQueryClient()
  const [form] = Form.useForm<{ reason: string }>()
  const refund = useMutation({
    mutationFn: (reason: string) => paymentApi.refund(payment!.id, reason),
    onSuccess: (res) => {
      message.success(
        `${formatWon(res.refundedAmount)}을 환불했습니다.${res.canceledReservations ? ` 남은 예약 ${res.canceledReservations}건도 취소했습니다.` : ''}`,
      )
      void queryClient.invalidateQueries({ queryKey: ['payments'] })
      void queryClient.invalidateQueries({ queryKey: ['members'] })
      onClose()
    },
  })
  const preview = payment?.refundPreview

  return (
    <Modal
      title="환불할까요?"
      open={!!payment}
      onCancel={onClose}
      okText={preview ? `${formatWon(preview.amount)} 환불` : '환불'}
      cancelText="닫기"
      okButtonProps={{ danger: true, loading: refund.isPending }}
      onOk={() => form.submit()}
      destroyOnHidden
    >
      {payment && preview && (
        <Flex vertical gap={12}>
          <Descriptions
            column={1}
            size="small"
            bordered
            items={[
              { key: 'paid', label: '결제 금액', children: formatWon(payment.amount) },
              {
                key: 'calc',
                label: '계산',
                children:
                  preview.totalCount !== null
                    ? `${formatWon(payment.amount)} × 잔여 ${preview.remainingCount} / 전체 ${preview.totalCount}회 (원 단위 내림)`
                    : '회원권이 없어 전액',
              },
              { key: 'amount', label: '환불 금액', children: <b>{formatWon(preview.amount)}</b> },
            ]}
          />
          <Alert
            type="warning"
            showIcon
            title="되돌릴 수 없습니다."
            description="회원권은 환불 상태가 되어 더 쓸 수 없고, 남은 예약은 모두 취소됩니다. (테스트 결제라 실제 돈은 오가지 않습니다)"
          />
          <Form form={form} layout="vertical" preserve={false} onFinish={(v) => refund.mutate(v.reason.trim())}>
            <Form.Item label="환불 사유" name="reason" rules={[{ required: true, whitespace: true, message: '환불 사유를 입력하세요' }]}>
              <Input maxLength={200} placeholder="예: 이사로 센터 이용 불가" />
            </Form.Item>
          </Form>
        </Flex>
      )}
    </Modal>
  )
}
