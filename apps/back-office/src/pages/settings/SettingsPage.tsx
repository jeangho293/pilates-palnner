import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import dayjs from 'dayjs'
import { App, Button, Card, Flex, Form, InputNumber, Typography } from 'antd'
import { settingApi } from '../../api/settingApi'
import { PageHeader } from '../../components/PageHeader'
import { ErrorState, LoadingState } from '../../components/QueryStates'
import { formatDateTime } from '../../lib/format'

/** 센터 설정 (관리자, bo-settings) */
export function SettingsPage() {
  const { message } = App.useApp()
  const queryClient = useQueryClient()
  const query = useQuery({ queryKey: ['settings'], queryFn: settingApi.get })
  const [form] = Form.useForm<{ cancelDeadlineHours: number }>()
  const hours = Form.useWatch('cancelDeadlineHours', form)
  const save = useMutation({
    mutationFn: (v: { cancelDeadlineHours: number }) => settingApi.update(v),
    onSuccess: () => {
      message.success('설정을 저장했습니다.')
      void queryClient.invalidateQueries({ queryKey: ['settings'] })
    },
  })

  return (
    <>
      <PageHeader title="센터 설정" description="예약 규칙처럼 센터 전체에 적용되는 값입니다." />
      <Card title="예약 취소 마감" style={{ maxWidth: 640 }}>
        {query.isPending ? (
          <LoadingState rows={3} />
        ) : query.isError ? (
          <ErrorState error={query.error} onRetry={() => query.refetch()} />
        ) : (
          <Form
            form={form}
            layout="vertical"
            initialValues={{ cancelDeadlineHours: query.data.cancelDeadlineHours }}
            onFinish={(v) => save.mutate(v)}
          >
            <Form.Item
              label="수업 시작 몇 시간 전까지 취소하면 횟수를 돌려줄까요?"
              name="cancelDeadlineHours"
              rules={[{ required: true, message: '시간을 입력하세요' }]}
              extra={typeof hours === 'number' ? `예: 19:00 수업이면 ${deadlineExample(hours)}까지 취소하면 횟수가 돌아갑니다. 마감 뒤 취소는 직원이 돌려줄지 고릅니다.` : undefined}
            >
              <InputNumber min={0} max={72} precision={0} suffix="시간 전" style={{ width: 160 }} />
            </Form.Item>
            <Flex justify="space-between" align="center" wrap gap={8}>
              <Typography.Text type="secondary">
                {query.data.updatedBy
                  ? `마지막 변경: ${query.data.updatedBy.name} · ${formatDateTime(query.data.updatedAt)}`
                  : '아직 바꾼 적이 없습니다 (기본 3시간).'}
              </Typography.Text>
              <Button type="primary" htmlType="submit" loading={save.isPending} disabled={hours === query.data.cancelDeadlineHours}>
                저장
              </Button>
            </Flex>
          </Form>
        )}
      </Card>
    </>
  )
}

/** 19:00 수업 기준 취소 마감 시각 예시 */
function deadlineExample(hours: number) {
  const start = dayjs('2000-01-10 19:00')
  const deadline = start.subtract(hours, 'hour')
  const days = start.startOf('day').diff(deadline.startOf('day'), 'day')
  return `${days === 0 ? '' : days === 1 ? '전날 ' : `${days}일 전 `}${deadline.format('HH:mm')}`
}
