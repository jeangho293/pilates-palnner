import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Alert, App, DatePicker, Empty, Form, Input, InputNumber, Modal, Radio, Select, Typography } from 'antd'
import dayjs, { type Dayjs } from 'dayjs'
import { useEffect } from 'react'
import { consultationApi } from '../../api/consultationApi'
import { isApiError } from '../../api/errors'
import type { ConsultationCard, ConsultationStage } from '../../api/types'
import { CLASS_TYPE_LABEL, CONSULTATION_NEXT_STAGES, CONSULTATION_STAGE_LABEL, formatWon } from '../../lib/format'
import { useOnSaleProducts, useTrialSessionOptions } from './useConsultationOptions'

interface FormValues {
  stage: ConsultationStage
  trialSessionId?: number
  dropReason?: string
  productId?: number
  startedOn?: Dayjs
  paidAmount?: number
}

/**
 * 상담 단계 이동 (보드·상세 공용). 허용된 단계만 고를 수 있고,
 * 체험 예약은 수업 일정, 이탈은 사유, 등록 완료는 회원권 상품·결제 금액을 함께 받는다.
 */
export function StageMoveModal({
  card,
  initialStage,
  onClose,
}: {
  card: ConsultationCard | null
  initialStage?: ConsultationStage
  onClose: () => void
}) {
  const [form] = Form.useForm<FormValues>()
  const { message } = App.useApp()
  const queryClient = useQueryClient()
  const stage = Form.useWatch('stage', form)
  const productId = Form.useWatch('productId', form)
  const next = card ? CONSULTATION_NEXT_STAGES[card.stage] : []
  const sessions = useTrialSessionOptions(!!card && stage === 'trial_scheduled')
  const products = useOnSaleProducts(!!card && stage === 'enrolled')

  // 상품을 고르면 결제 금액을 상품 가격으로 채운다
  useEffect(() => {
    const p = products.data?.find((x) => x.id === productId)
    if (p) form.setFieldValue('paidAmount', p.price)
  }, [productId, products.data, form])

  const move = useMutation({
    mutationFn: (v: FormValues) =>
      consultationApi.changeStage(card!.id, {
        stage: v.stage,
        trialSessionId: v.stage === 'trial_scheduled' ? v.trialSessionId : undefined,
        dropReason: v.stage === 'dropped' ? v.dropReason?.trim() : undefined,
        enrollment:
          v.stage === 'enrolled'
            ? { productId: v.productId!, startedOn: v.startedOn!.format('YYYY-MM-DD'), paidAmount: v.paidAmount ?? 0 }
            : undefined,
      }),
    meta: { handlesError: true },
    onSuccess: (_, v) => {
      message.success(
        v.stage === 'enrolled'
          ? `${card!.name} 님을 회원으로 등록하고 회원권을 만들었습니다.`
          : `${CONSULTATION_STAGE_LABEL[v.stage]}(으)로 옮겼습니다.`,
      )
      void queryClient.invalidateQueries({ queryKey: ['consultations'] })
      void queryClient.invalidateQueries({ queryKey: ['class-sessions'] })
      if (v.stage === 'enrolled') void queryClient.invalidateQueries({ queryKey: ['members'] })
      onClose()
    },
    onError: (error) => {
      const code = isApiError(error) ? error.details?.serverCode : undefined
      if (code === 'TRIAL_SESSION_UNAVAILABLE') form.setFields([{ name: 'trialSessionId', errors: [error.message] }])
      else if (code === 'MEMBERSHIP_PRODUCT_NOT_ON_SALE') form.setFields([{ name: 'productId', errors: [error.message] }])
      else message.error(error.message)
    },
  })

  return (
    <Modal
      title={card ? `${card.name} — 단계 이동` : '단계 이동'}
      open={!!card}
      onCancel={onClose}
      okText={stage === 'enrolled' ? '등록 완료' : stage === 'dropped' ? '이탈 처리' : '옮기기'}
      okButtonProps={{ danger: stage === 'dropped', loading: move.isPending, disabled: next.length === 0 }}
      cancelText="취소"
      onOk={() => form.submit()}
      destroyOnHidden
    >
      {next.length === 0 ? (
        <Alert type="info" showIcon title="등록 완료·이탈한 상담은 더 옮길 수 없습니다." />
      ) : (
        <Form<FormValues>
          form={form}
          layout="vertical"
          preserve={false}
          // 모달이 열릴 때마다 새로 그려지므로(destroyOnHidden) 첫 허용 단계·오늘 날짜로 시작한다
          initialValues={{ stage: initialStage ?? next[0], startedOn: dayjs() }}
          onFinish={(v) => move.mutate(v)}
          disabled={move.isPending}
        >
          <Typography.Paragraph type="secondary" style={{ marginBottom: 12 }}>
            현재 단계 <b>{card && CONSULTATION_STAGE_LABEL[card.stage]}</b> · 바뀐 단계는 누가 언제 옮겼는지 단계 이력에 남습니다.
          </Typography.Paragraph>
          <Form.Item name="stage" label="옮길 단계">
            <Radio.Group
              optionType="button"
              options={next.map((s) => ({ value: s, label: CONSULTATION_STAGE_LABEL[s] }))}
            />
          </Form.Item>
          {stage === 'trial_scheduled' && (
            <Form.Item
              name="trialSessionId"
              label="체험 수업"
              extra="앞으로 4주의 예정된 수업입니다. 정원이 찬 수업은 고를 수 없습니다."
              rules={[{ required: true, message: '체험 수업을 고르세요' }]}
            >
              <Select
                options={sessions.data}
                loading={sessions.isPending}
                placeholder="수업 일정 선택"
                notFoundContent={<Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="배정할 수 있는 수업이 없습니다. 시간표에서 수업을 먼저 만드세요." />}
              />
            </Form.Item>
          )}
          {stage === 'dropped' && (
            <Form.Item name="dropReason" label="이탈 사유" rules={[{ required: true, whitespace: true, message: '이탈 사유를 입력하세요' }]}>
              <Input.TextArea rows={3} maxLength={200} placeholder="예: 가격 부담, 거리가 멀다" />
            </Form.Item>
          )}
          {stage === 'enrolled' && (
            <>
              <Form.Item name="productId" label="회원권 상품 (판매 중)" rules={[{ required: true, message: '회원권 상품을 고르세요' }]}>
                <Select
                  loading={products.isPending}
                  placeholder="상품 선택"
                  options={products.data?.map((p) => ({
                    value: p.id,
                    label: `${p.name} · ${CLASS_TYPE_LABEL[p.classType]} ${p.totalCount}회/${p.validDays}일 · ${formatWon(p.price)}`,
                  }))}
                  notFoundContent={<Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="판매 중인 상품이 없습니다. 회원권 상품을 먼저 만드세요." />}
                />
              </Form.Item>
              <Form.Item name="startedOn" label="회원권 시작일" rules={[{ required: true, message: '시작일을 고르세요' }]}>
                <DatePicker style={{ width: '100%' }} />
              </Form.Item>
              <Form.Item name="paidAmount" label="결제 금액 (현장 결제)" rules={[{ required: true, message: '결제 금액을 입력하세요' }]}>
                <InputNumber
                  min={0}
                  precision={0}
                  step={10000}
                  suffix="원"
                  style={{ width: '100%' }}
                  formatter={(v) => (v === undefined || v === null ? '' : Number(v).toLocaleString('ko-KR'))}
                  parser={(v) => Number((v ?? '').replace(/[^\d]/g, '')) as 0}
                />
              </Form.Item>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                등록 완료하면 회원과 회원권이 함께 만들어집니다. 회원권 만료일은 시작일부터 유효기간만큼입니다.
              </Typography.Text>
            </>
          )}
        </Form>
      )}
    </Modal>
  )
}
