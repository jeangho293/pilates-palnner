import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Alert, Button, Card, Table, Tag, Typography } from 'antd'
import type { TableColumnsType } from 'antd'
import { Link } from 'react-router-dom'
import { memberApi } from '../../api/memberApi'
import type { MemberListItem, MemberSortField, MemberStatusFilter, MembershipSummary } from '../../api/types'
import { ListToolbar } from '../../components/ListToolbar'
import { PageHeader } from '../../components/PageHeader'
import { EmptyState } from '../../components/QueryStates'
import { formatDate, MEMBERSHIP_STATUS_COLOR, MEMBERSHIP_STATUS_LABEL } from '../../lib/format'
import { useListState } from '../../lib/useListState'
import { paths } from '../../routes/paths'

const STATUS_OPTIONS: { label: string; value: MemberStatusFilter }[] = [
  { label: '전체', value: 'all' },
  { label: '사용 중', value: 'active' },
  { label: '홀딩', value: 'holding' },
  { label: '소진', value: 'exhausted' },
  { label: '만료', value: 'expired' },
  { label: '환불', value: 'refunded' },
]

/** 회원 목록 (관리자, bo-member-list) */
export function MemberListPage() {
  const list = useListState<MemberSortField, MemberStatusFilter>({ sortField: 'registeredOn', sortOrder: 'desc', filter: 'all' })
  const params = {
    page: list.page,
    pageSize: list.pageSize,
    sortField: list.sortField,
    sortOrder: list.sortOrder,
    q: list.q || undefined,
    status: list.filter,
  }
  const query = useQuery({ queryKey: ['members', 'list', params], queryFn: () => memberApi.list(params), placeholderData: keepPreviousData })

  const columns: TableColumnsType<MemberListItem> = [
    { title: '이름', dataIndex: 'name', ...list.sortProps('name'), render: (v: string, r) => <Link to={paths.memberDetail(r.id)}>{v}</Link> },
    {
      title: '휴대폰 번호',
      dataIndex: 'phoneNumberMasked',
      render: (v: string | null) => (v ? <span style={{ fontVariantNumeric: 'tabular-nums' }}>{v}</span> : '-'),
    },
    {
      title: '현재 회원권',
      dataIndex: 'currentMembership',
      responsive: ['md'],
      render: (m: MembershipSummary | null) => m?.productName ?? <Typography.Text type="secondary">없음</Typography.Text>,
    },
    {
      title: '잔여/전체',
      ...list.sortProps('remainingCount'),
      align: 'right',
      render: (_, r) => (r.currentMembership ? `${r.currentMembership.remainingCount} / ${r.currentMembership.totalCount}회` : '-'),
    },
    {
      title: '만료일',
      ...list.sortProps('expiredOn'),
      responsive: ['sm'],
      render: (_, r) => formatDate(r.currentMembership?.expiredOn),
    },
    {
      title: '상태',
      key: 'status',
      render: (_, r) =>
        r.currentMembership ? (
          <Tag color={MEMBERSHIP_STATUS_COLOR[r.currentMembership.status]}>{MEMBERSHIP_STATUS_LABEL[r.currentMembership.status]}</Tag>
        ) : (
          '-'
        ),
    },
    { title: '등록일', dataIndex: 'registeredOn', ...list.sortProps('registeredOn'), responsive: ['md'], render: (v: string) => formatDate(v) },
  ]

  const filtered = Boolean(list.q) || list.filter !== 'all'
  return (
    <>
      <PageHeader
        title="회원·회원권"
        description="회원은 상담 CRM에서 '등록 완료'로 옮길 때 만들어집니다. 잔여 횟수·만료일을 확인하고 조정하세요."
      />
      <Card>
        <ListToolbar
          q={list.q}
          onSearch={list.setQ}
          placeholder="이름 또는 휴대폰 번호 뒷자리"
          filter={list.filter}
          filterOptions={STATUS_OPTIONS}
          onFilterChange={list.setFilter}
          summary={filtered ? `검색 결과 ${query.data?.total ?? 0}명` : `총 회원 ${query.data?.total ?? 0}명`}
        />
        {query.isError && (
          <Alert
            type="error"
            showIcon
            title="회원 목록을 불러오지 못했습니다."
            description={query.error.message}
            action={<Button onClick={() => query.refetch()}>다시 시도</Button>}
            style={{ marginBottom: 12 }}
          />
        )}
        <Table<MemberListItem>
          rowKey="id"
          columns={columns}
          dataSource={query.data?.items}
          loading={query.isFetching}
          onChange={list.onTableChange}
          scroll={{ x: 'max-content' }}
          pagination={{ current: list.page, pageSize: list.pageSize, total: query.data?.total ?? 0, showSizeChanger: true }}
          locale={{
            emptyText: query.isPending ? ' ' : (
              <EmptyState description={filtered ? '조건에 맞는 회원이 없습니다.' : '아직 등록한 회원이 없습니다. 상담 CRM에서 등록 완료로 옮기면 회원이 생깁니다.'} />
            ),
          }}
        />
      </Card>
    </>
  )
}
