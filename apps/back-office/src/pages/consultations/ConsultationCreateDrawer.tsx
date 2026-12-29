import { useMutation, useQueryClient } from '@tanstack/react-query'
import { App, Button, Drawer, Flex, Form, Grid, Input, Radio, Select } from 'antd'
import { consultationApi } from '../../api/consultationApi'
import type { ConsultationCreateInput } from '../../api/types'
import { LEAD_SOURCE_LABEL } from '../../lib/format'

/** 전화 상담 직접 등록 Drawer (bo-consultation-board) */
export function ConsultationCreateDrawer({
  open,
  onClose,
  assignees,
}: {
  open: boolean
  onClose: () => void
  assignees: { value: number; label: string }[]
}) {
  const screens = Grid.useBreakpoint()
  const [form] = Form.useForm<ConsultationCreateInput>()
  const { message } = App.useApp()
  const queryClient = useQueryClient()
  const create = useMutation({
    mutationFn: consultationApi.create,
    onSuccess: async (_, input) => {
      message.success(`${input.name} 님 전화 상담을 신청 단계에 등록했습니다.`)
      await queryClient.invalidateQueries({ queryKey: ['consultations'] })
      onClose()
    },
  })

  return (
    <Drawer
      title="전화 상담 등록"
      open={open}
      onClose={onClose}
      size={screens.sm ? 480 : '100%'}
      destroyOnHidden
      footer={
        <Flex justify="flex-end" gap={8}>
          <Button onClick={onClose}>취소</Button>
          <Button type="primary" loading={create.isPending} onClick={() => form.submit()}>
            등록
          </Button>
        </Flex>
      }
    >
      <Form<ConsultationCreateInput>
        form={form}
        layout="vertical"
        preserve={false}
        disabled={create.isPending}
        initialValues={{ desiredClassType: 'group', leadSource: 'search' }}
        onFinish={(v) =>
          create.mutate({
            ...v,
            name: v.name.trim(),
            phoneNumber: v.phoneNumber.trim(),
            desiredTimeSlot: v.desiredTimeSlot?.trim() || undefined,
            inquiry: v.inquiry?.trim() || undefined,
          })
        }
      >
        <Form.Item name="name" label="이름" rules={[{ required: true, whitespace: true, message: '이름을 입력하세요' }]}>
          <Input maxLength={30} />
        </Form.Item>
        <Form.Item
          name="phoneNumber"
          label="휴대폰 번호"
          rules={[
            { required: true, message: '휴대폰 번호를 입력하세요' },
            { pattern: /^01\d-?\d{3,4}-?\d{4}$/, message: '휴대폰 번호 형식이 올바르지 않습니다' },
          ]}
        >
          <Input placeholder="010-0000-0000" maxLength={13} />
        </Form.Item>
        <Form.Item name="desiredClassType" label="희망 수업 종류">
          <Radio.Group
            optionType="button"
            options={[
              { label: '그룹', value: 'group' },
              { label: '개인', value: 'private' },
              { label: '미정', value: 'undecided' },
            ]}
          />
        </Form.Item>
        <Form.Item name="desiredTimeSlot" label="희망 시간대">
          <Input maxLength={100} placeholder="예: 평일 저녁" />
        </Form.Item>
        <Form.Item name="leadSource" label="유입경로">
          <Select options={Object.entries(LEAD_SOURCE_LABEL).map(([value, label]) => ({ value, label }))} />
        </Form.Item>
        <Form.Item name="inquiry" label="문의 내용">
          <Input.TextArea rows={3} maxLength={2000} />
        </Form.Item>
        <Form.Item name="assigneeId" label="담당 직원">
          <Select allowClear placeholder="미배정" options={assignees} />
        </Form.Item>
      </Form>
    </Drawer>
  )
}
