import { PlusOutlined } from '@ant-design/icons'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Alert,
  App,
  Button,
  Card,
  Checkbox,
  Descriptions,
  Drawer,
  Empty,
  Flex,
  Form,
  Input,
  Modal,
  Radio,
  Select,
  Space,
  Table,
  Tag,
  Tooltip,
  Typography,
} from 'antd'
import type { TableColumnsType } from 'antd'
import dayjs from 'dayjs'
import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { memberApi } from '../../api/memberApi'
import { reservationApi } from '../../api/reservationApi'
import { settingApi } from '../../api/settingApi'
import type { RosterReservation, SessionRoster } from '../../api/types'
import { useMe } from '../../auth/AuthContext'
import { PageHeader } from '../../components/PageHeader'
import { ErrorState, LoadingState } from '../../components/QueryStates'
import {
  CANCEL_REASON_LABEL,
  CLASS_TYPE_LABEL,
  formatDate,
  formatDateTime,
  RESERVATION_STATUS_COLOR,
  RESERVATION_STATUS_LABEL,
} from '../../lib/format'
import { usePageCrumb } from '../../layout/crumb'
import { paths } from '../../routes/paths'

const WEEKDAY = ['일', '월', '화', '수', '목', '금', '토']
const SESSION_STATUS_LABEL = { scheduled: '예정', canceled: '취소됨', finished: '종료' } as const

/** 수업 예약 명단 (bo-session-roster) — 관리자: 대리 예약·취소·출석 보정, 강사: 자기 수업 명단·출석 보정 */
export function SessionRosterPage() {
  const sessionId = Number(useParams().sessionId)
  const me = useMe()
  const isAdmin = me.role === 'admin'
  const query = useQuery({ queryKey: ['roster', sessionId], queryFn: () => reservationApi.roster(sessionId) })
  const [reserveOpen, setReserveOpen] = useState(false)
  const [canceling, setCanceling] = useState<RosterReservation | null>(null)
  const [correcting, setCorrecting] = useState<RosterReservation | null>(null)
  const [showCanceled, setShowCanceled] = useState(false)
  usePageCrumb(query.data?.session.title)

  if (query.isPending) return <Card><LoadingState rows={8} /></Card>
  if (query.isError) return <Card><ErrorState error={query.error} onRetry={() => query.refetch()} /></Card>

  const { session: s, reservations } = query.data
  const start = dayjs(s.startedOn)
  const active = reservations.filter((r) => r.status !== 'canceled')
  const canceled = reservations.filter((r) => r.status === 'canceled')
  const attended = reservations.filter((r) => r.status === 'attended').length
  const finished = s.status === 'finished'

  const columns: TableColumnsType<RosterReservation> = [
    {
      title: '회원',
      render: (_, r) => (
        <Flex vertical>
          {isAdmin ? <Link to={paths.memberDetail(r.member.id)}>{r.member.name}</Link> : <span>{r.member.name}</span>}
          {r.member.phoneNumberMasked && (
            <Typography.Text type="secondary" style={{ fontSize: 12, fontVariantNumeric: 'tabular-nums' }}>
              {r.member.phoneNumberMasked}
            </Typography.Text>
          )}
        </Flex>
      ),
    },
    {
      title: '상태',
      render: (_, r) => (
        <Flex gap={4} wrap align="center">
          <Tag color={RESERVATION_STATUS_COLOR[r.status]}>{RESERVATION_STATUS_LABEL[r.status]}</Tag>
          {r.corrections.length > 0 && (
            <Tooltip
              title={r.corrections.map((c) => (
                <div key={c.id}>
                  {formatDateTime(c.createdAt)} {c.correctedBy.name}: {RESERVATION_STATUS_LABEL[c.fromStatus]} →{' '}
                  {RESERVATION_STATUS_LABEL[c.toStatus]}
                  {c.reason ? ` (${c.reason})` : ''}
                </div>
              ))}
            >
              <Tag variant="filled">보정됨</Tag>
            </Tooltip>
          )}
          {r.status === 'canceled' && r.cancelReason && (
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {CANCEL_REASON_LABEL[r.cancelReason]} · 횟수 {r.countRestored ? '복구' : '차감 유지'}
            </Typography.Text>
          )}
        </Flex>
      ),
    },
    {
      title: '체크인',
      responsive: ['md'],
      render: (_, r) => (r.checkedInOn ? dayjs(r.checkedInOn).format('HH:mm') : <Typography.Text type="secondary">-</Typography.Text>),
    },
    {
      title: '회원권 (잔여)',
      responsive: ['md'],
      render: (_, r) => (r.membership ? `${r.membership.productName} · ${r.membership.remainingCount}/${r.membership.totalCount}회` : '-'),
    },
    {
      title: '예약',
      responsive: ['lg'],
      render: (_, r) => (
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          {formatDateTime(r.createdAt)} · {r.reservedBy ? `${r.reservedBy.name} 대리` : '고객 웹'}
        </Typography.Text>
      ),
    },
    {
      title: '',
      key: 'actions',
      align: 'right',
      render: (_, r) => (
        <Space size={4}>
          {r.status !== 'canceled' && (r.status !== 'reserved' || finished) && (
            <Button size="small" onClick={() => setCorrecting(r)}>
              출석 보정
            </Button>
          )}
          {isAdmin && r.status === 'reserved' && s.status === 'scheduled' && (
            <Button size="small" danger onClick={() => setCanceling(r)}>
              예약 취소
            </Button>
          )}
        </Space>
      ),
    },
  ]

  return (
    <>
      <PageHeader
        back={{ to: `${paths.schedule}?week=${start.format('YYYY-MM-DD')}`, label: isAdmin ? '시간표' : '내 수업 일정' }}
        title={s.title}
        description={`${start.format('YYYY-MM-DD')}(${WEEKDAY[start.day()]}) ${start.format('HH:mm')}–${dayjs(s.endedOn).format('HH:mm')} · ${s.instructor.name}`}
        extra={
          isAdmin &&
          s.status === 'scheduled' && (
            <Button type="primary" icon={<PlusOutlined />} onClick={() => setReserveOpen(true)} disabled={s.bookedCount >= s.capacity}>
              대리 예약
            </Button>
          )
        }
      />
      <Flex vertical gap={16}>
        <Card size="small">
          <Descriptions
            size="small"
            column={{ xs: 1, sm: 2, lg: 4 }}
            items={[
              {
                key: 'status',
                label: '상태',
                children: (
                  <Tag color={s.status === 'scheduled' ? 'processing' : 'default'}>{SESSION_STATUS_LABEL[s.status]}</Tag>
                ),
              },
              { key: 'type', label: '수업 종류', children: CLASS_TYPE_LABEL[s.classType] },
              {
                key: 'cap',
                label: '정원',
                children: (
                  <span>
                    <b>{s.bookedCount}</b> / {s.capacity}명 <Typography.Text type="secondary">(체험 배정 포함)</Typography.Text>
                  </span>
                ),
              },
              { key: 'att', label: '출석', children: `${attended} / ${active.length}명` },
            ]}
          />
          {s.status === 'canceled' && (
            <Alert type="warning" showIcon style={{ marginTop: 8 }} title={`취소된 수업입니다${s.canceledReason ? ` — ${s.canceledReason}` : ''}`} />
          )}
          {finished && (
            <Typography.Paragraph type="secondary" style={{ margin: '8px 0 0' }}>
              종료된 수업에서 체크인하지 않은 예약은 자동으로 결석 처리됩니다(횟수는 돌아가지 않음). 실제와 다르면 출석 보정하세요.
            </Typography.Paragraph>
          )}
        </Card>
        <Card
          title={`예약 명단 ${active.length}명`}
          extra={
            canceled.length > 0 && (
              <Checkbox checked={showCanceled} onChange={(e) => setShowCanceled(e.target.checked)}>
                취소한 예약 {canceled.length}건 보기
              </Checkbox>
            )
          }
        >
          <Table<RosterReservation>
            rowKey="id"
            size="middle"
            pagination={false}
            columns={columns}
            dataSource={showCanceled ? reservations : active}
            scroll={{ x: 'max-content' }}
            locale={{
              emptyText: (
                <Empty
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                  description={isAdmin && s.status === 'scheduled' ? '아직 예약이 없습니다. 데스크에서 대리 예약할 수 있습니다.' : '예약이 없습니다.'}
                />
              ),
            }}
          />
        </Card>
      </Flex>
      {isAdmin && <ReserveDrawer open={reserveOpen} onClose={() => setReserveOpen(false)} roster={query.data} />}
      <CancelModal reservation={canceling} roster={query.data} onClose={() => setCanceling(null)} />
      <CorrectModal reservation={correcting} sessionId={sessionId} onClose={() => setCorrecting(null)} />
    </>
  )
}

function useRefreshRoster(sessionId: number) {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ['roster', sessionId] }),
      queryClient.invalidateQueries({ queryKey: ['class-sessions'] }),
      queryClient.invalidateQueries({ queryKey: ['members'] }),
    ])
}

/** 대리 예약 — 회원 검색 → 회원권 선택(기본: 만료 가까운 쓸 수 있는 회원권) */
function ReserveDrawer({ open, onClose, roster }: { open: boolean; onClose: () => void; roster: SessionRoster }) {
  const { message } = App.useApp()
  const sessionId = roster.session.id
  const refresh = useRefreshRoster(sessionId)
  const [keyword, setKeyword] = useState('')
  const [memberId, setMemberId] = useState<number | null>(null)
  const [membershipId, setMembershipId] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const reservedIds = useMemo(() => new Set(roster.reservations.filter((r) => r.status !== 'canceled').map((r) => r.member.id)), [roster])

  const members = useQuery({
    queryKey: ['members', 'list', 'reserve', keyword],
    queryFn: () => memberApi.list({ page: 1, pageSize: 20, q: keyword || undefined, status: 'all', sortField: 'name', sortOrder: 'asc' }),
    enabled: open,
  })
  const available = useQuery({
    queryKey: ['available-memberships', memberId, sessionId],
    queryFn: () => reservationApi.availableMemberships(memberId!, sessionId),
    enabled: open && memberId !== null,
  })
  const usable = available.data?.filter((m) => m.usable) ?? []
  const selectedMembershipId = membershipId ?? usable[0]?.id ?? null

  const reserve = useMutation({
    mutationFn: () => reservationApi.reserve(sessionId, { memberId: memberId!, membershipId: selectedMembershipId ?? undefined }),
    meta: { handlesError: true },
    onSuccess: (res) => {
      message.success(`예약했습니다. 남은 횟수 ${res.remainingCount}회`)
      void refresh()
      close()
    },
    onError: (e) => setError(e.message),
  })
  const close = () => {
    setMemberId(null)
    setMembershipId(null)
    setKeyword('')
    setError(null)
    onClose()
  }
  const start = dayjs(roster.session.startedOn)

  return (
    <Drawer
      title="대리 예약"
      open={open}
      onClose={close}
      size={480}
      destroyOnHidden
      footer={
        <Flex justify="flex-end" gap={8}>
          <Button onClick={close}>닫기</Button>
          <Button type="primary" disabled={!memberId || !selectedMembershipId} loading={reserve.isPending} onClick={() => reserve.mutate()}>
            예약하고 1회 차감
          </Button>
        </Flex>
      }
    >
      <Flex vertical gap={16}>
        <Typography.Text type="secondary">
          {roster.session.title} · {start.format('M월 D일 HH:mm')} · {CLASS_TYPE_LABEL[roster.session.classType]} · 남은 자리{' '}
          {Math.max(0, roster.session.capacity - roster.session.bookedCount)}명
        </Typography.Text>
        {error && <Alert type="error" showIcon title="예약하지 못했습니다" description={error} closable onClose={() => setError(null)} />}
        <div>
          <Typography.Text strong>회원</Typography.Text>
          <Select
            showSearch={{ filterOption: false, onSearch: setKeyword }}
            style={{ width: '100%', marginTop: 6 }}
            placeholder="이름 또는 휴대폰 번호 뒷자리로 검색"
            loading={members.isFetching}
            value={memberId ?? undefined}
            onChange={(v: number) => {
              setMemberId(v)
              setMembershipId(null)
              setError(null)
            }}
            notFoundContent={members.isFetching ? '검색 중…' : '회원이 없습니다'}
            options={(members.data?.items ?? []).map((m) => ({
              value: m.id,
              disabled: reservedIds.has(m.id),
              label: `${m.name} ${m.phoneNumberMasked ?? ''}${reservedIds.has(m.id) ? ' (이미 예약)' : ''}`,
            }))}
          />
        </div>
        {memberId !== null && (
          <div>
            <Typography.Text strong>차감할 회원권</Typography.Text>
            {available.isPending ? (
              <LoadingState rows={2} />
            ) : available.isError ? (
              <Alert type="error" showIcon title={available.error.message} style={{ marginTop: 6 }} />
            ) : available.data.length === 0 ? (
              <Alert type="warning" showIcon title="이 회원은 회원권이 없습니다." style={{ marginTop: 6 }} />
            ) : (
              <Radio.Group
                style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 6 }}
                value={selectedMembershipId}
                onChange={(e) => setMembershipId(e.target.value as number)}
              >
                {available.data.map((m) => (
                  <Radio key={m.id} value={m.id} disabled={!m.usable}>
                    <Flex vertical>
                      <span>
                        {m.productName} · 잔여 {m.remainingCount}/{m.totalCount}회 · ~{formatDate(m.expiredOn)}
                      </span>
                      {!m.usable && (
                        <Typography.Text type="danger" style={{ fontSize: 12 }}>
                          {m.unusableReason}
                        </Typography.Text>
                      )}
                    </Flex>
                  </Radio>
                ))}
              </Radio.Group>
            )}
            {available.data && available.data.length > 0 && usable.length === 0 && (
              <Alert type="warning" showIcon title="이 수업에 쓸 수 있는 회원권이 없습니다." style={{ marginTop: 8 }} />
            )}
          </div>
        )}
      </Flex>
    </Drawer>
  )
}

/** 예약 취소 — 취소 마감 전이면 횟수가 돌아오고, 이후면 돌려줄지 고른다 */
function CancelModal({ reservation, roster, onClose }: { reservation: RosterReservation | null; roster: SessionRoster; onClose: () => void }) {
  const { message } = App.useApp()
  const refresh = useRefreshRoster(roster.session.id)
  const [restore, setRestore] = useState(false)
  const setting = useQuery({ queryKey: ['settings'], queryFn: settingApi.get, enabled: !!reservation })
  const hours = setting.data?.cancelDeadlineHours
  const deadline = hours === undefined ? null : dayjs(roster.session.startedOn).subtract(hours, 'hour')
  const beforeDeadline = deadline ? !dayjs().isAfter(deadline) : true

  const cancel = useMutation({
    mutationFn: () => reservationApi.cancel(reservation!.id, beforeDeadline ? undefined : restore),
    onSuccess: (res) => {
      message.success(res.countRestored ? '예약을 취소하고 횟수를 돌려줬습니다.' : '예약을 취소했습니다. 횟수는 차감된 채로 둡니다.')
      void refresh()
      setRestore(false)
      onClose()
    },
  })

  return (
    <Modal
      title="예약을 취소할까요?"
      open={!!reservation}
      onCancel={() => {
        setRestore(false)
        onClose()
      }}
      okText="예약 취소"
      cancelText="닫기"
      okButtonProps={{ danger: true, loading: cancel.isPending, disabled: setting.isPending }}
      onOk={() => cancel.mutate()}
      destroyOnHidden
    >
      {reservation && (
        <Flex vertical gap={12}>
          <span>
            <b>{reservation.member.name}</b> 회원의 예약을 취소합니다. 되돌릴 수 없습니다.
          </span>
          {setting.isPending ? (
            <LoadingState rows={1} />
          ) : beforeDeadline ? (
            <Alert
              type="info"
              showIcon
              title={`취소 마감(수업 ${hours}시간 전) 전이라 횟수 1회가 돌아갑니다.`}
            />
          ) : (
            <Alert
              type="warning"
              showIcon
              title={`취소 마감(수업 ${hours}시간 전, ${deadline?.format('M월 D일 HH:mm')})이 지났습니다.`}
              description={
                <Checkbox checked={restore} onChange={(e) => setRestore(e.target.checked)} style={{ marginTop: 4 }}>
                  그래도 횟수 1회를 돌려준다 (예: 센터 사정)
                </Checkbox>
              }
            />
          )}
        </Flex>
      )}
    </Modal>
  )
}

/** 출석 보정 — 출석 ↔ 결석. 보정 이력이 남는다 */
function CorrectModal({ reservation, sessionId, onClose }: { reservation: RosterReservation | null; sessionId: number; onClose: () => void }) {
  const { message } = App.useApp()
  const refresh = useRefreshRoster(sessionId)
  const [form] = Form.useForm<{ status: 'attended' | 'absent'; reason?: string }>()
  const correct = useMutation({
    mutationFn: (v: { status: 'attended' | 'absent'; reason?: string }) =>
      reservationApi.correctAttendance(reservation!.id, { status: v.status, reason: v.reason?.trim() || undefined }),
    onSuccess: (_, v) => {
      message.success(`${RESERVATION_STATUS_LABEL[v.status]}(으)로 보정했습니다.`)
      void refresh()
      onClose()
    },
  })
  const target = reservation?.status === 'attended' ? 'absent' : 'attended'

  return (
    <Modal
      title="출석 보정"
      open={!!reservation}
      onCancel={onClose}
      okText="보정"
      cancelText="닫기"
      okButtonProps={{ loading: correct.isPending }}
      onOk={() => form.submit()}
      destroyOnHidden
    >
      {reservation && (
        <Form form={form} layout="vertical" preserve={false} initialValues={{ status: target }} onFinish={(v) => correct.mutate(v)}>
          <Typography.Paragraph type="secondary">
            {reservation.member.name} · 현재 <b>{RESERVATION_STATUS_LABEL[reservation.status]}</b>. 보정 내역은 누가·언제 바꿨는지 남습니다.
            출석·결석을 바꿔도 회원권 횟수는 변하지 않습니다.
          </Typography.Paragraph>
          <Form.Item label="바꿀 상태" name="status" rules={[{ required: true }]}>
            <Radio.Group
              options={[
                { value: 'attended', label: '출석', disabled: reservation.status === 'attended' },
                { value: 'absent', label: '결석', disabled: reservation.status === 'absent' },
              ]}
            />
          </Form.Item>
          <Form.Item label="메모 (선택)" name="reason">
            <Input maxLength={200} placeholder="예: QR을 못 찍고 수업 들음" />
          </Form.Item>
        </Form>
      )}
    </Modal>
  )
}
