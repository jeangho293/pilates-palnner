import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Alert, App, Button, Checkbox, DatePicker, Drawer, Flex, Form, Grid, Input, InputNumber, Radio, Select, TimePicker } from 'antd'
import type { Dayjs } from 'dayjs'
import { useState } from 'react'
import { classSessionApi } from '../../api/classSessionApi'
import { isApiError } from '../../api/errors'
import type { ClassType } from '../../api/types'

interface FormValues {
  classType: ClassType
  title: string
  instructorId: number
  date: Dayjs
  time: [Dayjs, Dayjs]
  capacity: number
  repeat: boolean
  weekdays: number[]
  weeks: number
}

const WEEKDAY_OPTIONS = ['월', '화', '수', '목', '금', '토', '일'].map((label, i) => ({ label, value: i + 1 }))

/** 수업 일정 만들기 Drawer (bo-schedule) */
export function SessionCreateDrawer({
  open,
  onClose,
  defaultDate,
  instructors,
}: {
  open: boolean
  onClose: () => void
  defaultDate: Dayjs
  instructors: { value: number; label: string }[]
}) {
  const screens = Grid.useBreakpoint()
  const [form] = Form.useForm<FormValues>()
  const { message } = App.useApp()
  const queryClient = useQueryClient()
  const [conflict, setConflict] = useState<string | null>(null)
  const classType = Form.useWatch('classType', form)
  const repeat = Form.useWatch('repeat', form)

  const create = useMutation({
    mutationFn: classSessionApi.create,
    meta: { handlesError: true },
    onSuccess: async ({ count }) => {
      message.success(count > 1 ? `수업 일정 ${count}개를 만들었습니다.` : '수업 일정을 만들었습니다.')
      await queryClient.invalidateQueries({ queryKey: ['class-sessions'] })
      onClose()
    },
    onError: (error) => {
      if (isApiError(error) && error.details?.serverCode === 'CLASS_SESSION_OVERLAP') {
        setConflict(error.message)
        return
      }
      message.error(error.message)
    },
  })

  const submit = (v: FormValues) => {
    setConflict(null)
    create.mutate({
      classType: v.classType,
      title: v.title.trim(),
      instructorId: v.instructorId,
      date: v.date.format('YYYY-MM-DD'),
      startTime: v.time[0].format('HH:mm'),
      endTime: v.time[1].format('HH:mm'),
      capacity: v.classType === 'private' ? 1 : v.capacity,
      repeat: v.repeat ? { weekdays: v.weekdays, weeks: v.weeks } : undefined,
    })
  }

  return (
    <Drawer
      title="수업 일정 만들기"
      open={open}
      onClose={onClose}
      size={screens.sm ? 480 : '100%'}
      destroyOnHidden
      afterOpenChange={(o) => !o && setConflict(null)}
      footer={
        <Flex justify="flex-end" gap={8}>
          <Button onClick={onClose}>취소</Button>
          <Button type="primary" loading={create.isPending} onClick={() => form.submit()}>
            만들기
          </Button>
        </Flex>
      }
    >
      <Form<FormValues>
        form={form}
        layout="vertical"
        preserve={false}
        disabled={create.isPending}
        onValuesChange={() => conflict && setConflict(null)}
        initialValues={{
          classType: 'group',
          capacity: 6,
          date: defaultDate,
          repeat: false,
          weekdays: [((defaultDate.day() + 6) % 7) + 1],
          weeks: 4,
        }}
        onFinish={submit}
      >
        {conflict && <Alert type="error" showIcon title="강사 시간이 겹칩니다" description={conflict} style={{ marginBottom: 16 }} />}
        <Form.Item label="수업 종류" name="classType">
          <Radio.Group
            optionType="button"
            options={[
              { label: '그룹 수업', value: 'group' },
              { label: '개인 수업', value: 'private' },
            ]}
          />
        </Form.Item>
        <Form.Item label="수업명" name="title" rules={[{ required: true, whitespace: true, message: '수업명을 입력하세요' }]}>
          <Input maxLength={50} placeholder="예: 기구 필라테스 중급" />
        </Form.Item>
        <Form.Item label="강사" name="instructorId" rules={[{ required: true, message: '강사를 고르세요' }]}>
          <Select options={instructors} placeholder="강사 선택" showSearch optionFilterProp="label" />
        </Form.Item>
        <Flex gap={12} wrap>
          <Form.Item label={repeat ? '시작 날짜' : '날짜'} name="date" rules={[{ required: true, message: '날짜를 고르세요' }]} style={{ flex: '1 1 160px' }}>
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item
            label="시간"
            name="time"
            rules={[
              { required: true, message: '시간을 고르세요' },
              {
                validator: (_, v?: [Dayjs, Dayjs]) =>
                  !v || v[1].isAfter(v[0]) ? Promise.resolve() : Promise.reject(new Error('종료 시각은 시작보다 뒤여야 합니다')),
              },
            ]}
            style={{ flex: '1 1 200px' }}
          >
            <TimePicker.RangePicker format="HH:mm" minuteStep={5} style={{ width: '100%' }} />
          </Form.Item>
        </Flex>
        <Form.Item
          label="정원"
          name="capacity"
          extra={classType === 'private' ? '개인 수업은 정원 1명으로 고정됩니다.' : undefined}
          rules={[{ required: true, message: '정원을 입력하세요' }]}
        >
          <InputNumber min={1} max={100} precision={0} suffix="명" disabled={classType === 'private'} style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item name="repeat" valuePropName="checked" style={{ marginBottom: repeat ? 8 : undefined }}>
          <Checkbox>매주 반복</Checkbox>
        </Form.Item>
        {repeat && (
          <>
            <Form.Item label="반복 요일" name="weekdays" rules={[{ required: true, type: 'array', min: 1, message: '요일을 하나 이상 고르세요' }]}>
              <Checkbox.Group options={WEEKDAY_OPTIONS} />
            </Form.Item>
            <Form.Item
              label="반복 주 수"
              name="weeks"
              extra="시작 날짜가 있는 주부터 최대 12주까지 만듭니다. 겹치는 일정이 하나라도 있으면 아무것도 만들지 않습니다."
              rules={[{ required: true, message: '주 수를 입력하세요' }]}
            >
              <InputNumber min={1} max={12} precision={0} suffix="주" style={{ width: '100%' }} />
            </Form.Item>
          </>
        )}
      </Form>
    </Drawer>
  )
}
