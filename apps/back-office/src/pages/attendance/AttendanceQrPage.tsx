import { FullscreenOutlined, ReloadOutlined } from '@ant-design/icons'
import { useQuery } from '@tanstack/react-query'
import { Button, Card, Flex, QRCode, Typography } from 'antd'
import dayjs from 'dayjs'
import { useEffect, useRef } from 'react'
import { settingApi } from '../../api/settingApi'
import { PageHeader } from '../../components/PageHeader'
import { ErrorState, LoadingState } from '../../components/QueryStates'

/** 고객 웹 주소 — 고객이 QR을 찍으면 열린다 (체크인 처리는 고객 웹 MVP2) */
const CUSTOMER_WEB_URL = import.meta.env.VITE_CUSTOMER_WEB_URL ?? 'http://localhost:8000'

/** 출석 QR (관리자, bo-attendance-qr) — 센터 태블릿에 띄워 둔다. 날짜가 바뀌면 QR도 바뀐다 */
export function AttendanceQrPage() {
  const query = useQuery({ queryKey: ['attendance-qr'], queryFn: settingApi.attendanceQr, refetchInterval: 10 * 60 * 1000 })
  const boxRef = useRef<HTMLDivElement>(null)

  // 자정을 넘기면 새 날짜의 QR로 바꾼다
  const { refetch } = query
  useEffect(() => {
    const ms = dayjs().add(1, 'day').startOf('day').diff(dayjs()) + 1000
    const timer = setTimeout(() => void refetch(), ms)
    return () => clearTimeout(timer)
  }, [refetch, query.data?.date])

  const url = query.data ? `${CUSTOMER_WEB_URL}${query.data.checkInPath}` : ''

  return (
    <>
      <PageHeader
        title="출석 QR"
        description="센터 입구 태블릿에 띄워 두세요. 회원이 고객 웹으로 찍으면 수업 시작 1시간 전부터 종료까지 체크인됩니다."
        extra={
          <Flex gap={8}>
            <Button icon={<ReloadOutlined />} onClick={() => void query.refetch()} loading={query.isFetching}>
              새로고침
            </Button>
            <Button icon={<FullscreenOutlined />} onClick={() => void boxRef.current?.requestFullscreen?.()} disabled={!query.data}>
              전체 화면
            </Button>
          </Flex>
        }
      />
      <Card>
        {query.isPending ? (
          <LoadingState rows={6} />
        ) : query.isError ? (
          <ErrorState error={query.error} onRetry={() => query.refetch()} />
        ) : (
          <div ref={boxRef} style={{ background: '#fff', padding: 24 }}>
            <Flex vertical align="center" gap={16}>
              <Typography.Title level={3} style={{ margin: 0, color: '#1f1f1f' }}>
                {dayjs(query.data.date).format('M월 D일')} 출석 체크
              </Typography.Title>
              <QRCode value={url} size={320} bordered={false} color="#1f1f1f" bgColor="#ffffff" />
              <Typography.Text type="secondary">휴대폰 카메라로 찍으면 고객 웹 체크인 화면이 열립니다. 오늘만 쓸 수 있습니다.</Typography.Text>
            </Flex>
          </div>
        )}
      </Card>
    </>
  )
}
