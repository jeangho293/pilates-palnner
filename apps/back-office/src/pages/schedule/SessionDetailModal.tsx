import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert, App, Button, Descriptions, Flex, Form, Input, Modal, Select, Skeleton, Tag } from 'antd'
import dayjs from 'dayjs'
import { useState } from 'react'
import { classSessionApi } from '../../api/classSessionApi'
import { isApiError } from '../../api/errors'
import { CLASS_TYPE_LABEL } from '../../lib/format'

const STATUS_LABEL = { scheduled: '예정', canceled: '취소됨', finished: '종료' } as const
const WEEKDAY = ['일', '월', '화', '수', '목', '금', '토']

/** 수업 일정 상세 — 관리자는 강사 변경·취소 */
export function SessionDetailModal({
  sessionId,
  onClose,
  canManage,
  instructors,
}: {
  sessionId: number | null
  onClose: () => void
  canManage: boolean
  instructors: { value: number; label: string }[]
}) {
  const { message } = App.useApp()
  const queryClient = useQueryClient()
  const [cancelOpen, setCancelOpen] = useState(false)
  const [conflict, setConflict] = useState<string | null>(null)
  const [form] = Form.useForm<{ reason: string }>()

  const query = useQuery({
    queryKey: ['class-sessions', 'detail', sessionId],
    queryFn: () => classSessionApi.get(sessionId!),
    enabled: sessionId !== null,
  })
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['class-sessions'] })

  const change = useMutation({
    mutationFn: (instructorId: number) => classSessionApi.changeInstructor(sessionId!, instructorId),
    meta: { handlesError: true },
    onSuccess: () => {
      setConflict(null)
      message.success('강사를 바꿨습니다.')
      void refresh()
    },
    onError: (error) => {
      if (isApiError(error) && error.details?.serverCode === 'CLASS_SESSION_OVERLAP') setConflict(error.message)
      else message.error(error.message)
    },
  })
  const cancel = useMutation({
    mutationFn: (reason: string) => classSessionApi.cancel(sessionId!, reason),
    onSuccess: () => {
      message.success('수업을 취소했습니다.')
      setCancelOpen(false)
      void refresh()
    },
  })

  const s = query.data
  const editable = canManage && s?.status === 'scheduled'
  const start = s ? dayjs(s.startedOn) : null

  return (
    <>
      <Modal
        title={s ? s.title : '수업 일정'}
        open={sessionId !== null}
        onCancel={() => {
          setConflict(null)
          onClose()
        }}
        footer={
          <Flex justify="flex-end" gap={8}>
            {editable && (
              <Button danger onClick={() => setCancelOpen(true)}>
                수업 취소
              </Button>
            )}
            <Button onClick={onClose}>닫기</Button>
          </Flex>
        }
        destroyOnHidden
      >
        {query.isPending ? (
          <Skeleton active />
        ) : query.isError ? (
          <Alert type="error" showIcon title="수업 일정을 불러오지 못했습니다." description={query.error.message} />
        ) : (
          s &&
          start && (
            <Flex vertical gap={12}>
              {conflict && <Alert type="error" showIcon title="강사 시간이 겹칩니다" description={conflict} />}
              <Descriptions
                column={1}
                size="small"
                bordered
                items={[
                  {
                    key: 'when',
                    label: '일시',
                    children: `${start.format('YYYY-MM-DD')}(${WEEKDAY[start.day()]}) ${start.format('HH:mm')}–${dayjs(s.endedOn).format('HH:mm')}`,
                  },
                  { key: 'type', label: '수업 종류', children: CLASS_TYPE_LABEL[s.classType] },
                  {
                    key: 'ins',
                    label: '강사',
                    children: editable ? (
                      <Select
                        style={{ width: '100%' }}
                        value={s.instructor.id}
                        options={instructors}
                        loading={change.isPending}
                        onChange={(v) => change.mutate(v)}
                      />
                    ) : (
                      s.instructor.name
                    ),
                  },
                  { key: 'cap', label: '정원', children: `${s.bookedCount} / ${s.capacity}명 (체험 배정 포함)` },
                  {
                    key: 'status',
                    label: '상태',
                    children: (
                      <Flex gap={6} align="center" wrap>
                        <Tag color={s.status === 'scheduled' ? 'processing' : 'default'}>{STATUS_LABEL[s.status]}</Tag>
                        {s.canceledReason && <span>사유: {s.canceledReason}</span>}
                        {s.recurrenceGroupId && <Tag variant="filled">매주 반복</Tag>}
                      </Flex>
                    ),
                  },
                ]}
              />
            </Flex>
          )
        )}
      </Modal>
      <Modal
        title="수업을 취소할까요?"
        open={cancelOpen}
        onCancel={() => setCancelOpen(false)}
        okText="수업 취소"
        okButtonProps={{ danger: true, loading: cancel.isPending }}
        cancelText="닫기"
        onOk={() => form.submit()}
        destroyOnHidden
      >
        <p style={{ marginBottom: 12 }}>취소한 수업은 되돌릴 수 없습니다. 반복으로 만든 수업이면 이 수업만 취소됩니다.</p>
        <Form form={form} layout="vertical" preserve={false} onFinish={(v) => cancel.mutate(v.reason.trim())}>
          <Form.Item label="취소 사유" name="reason" rules={[{ required: true, whitespace: true, message: '취소 사유를 입력하세요' }]}>
            <Input maxLength={200} placeholder="예: 강사 사정" />
          </Form.Item>
        </Form>
      </Modal>
    </>
  )
}
