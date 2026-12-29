import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Alert, Button, Card, Table, Tag, Typography } from 'antd'
import type { TableColumnsType } from 'antd'
import { Link } from 'react-router-dom'
import { paymentApi } from '../../api/paymentApi'
import type { PaymentListItem, PaymentSortField, PaymentStatusFilter } from '../../api/types'
import { ListToolbar } from '../../components/ListToolbar'
import { PageHeader } from '../../components/PageHeader'
import { EmptyState } from '../../components/QueryStates'
import { formatDateTime, formatWon, PAYMENT_METHOD_LABEL, PAYMENT_STATUS_COLOR, PAYMENT_STATUS_LABEL } from '../../lib/format'
import { useListState } from '../../lib/useListState'
import { paths } from '../../routes/paths'

const STATUS_OPTIONS: { label: string; value: PaymentStatusFilter }[] = [
  { label: '전체', value: 'all' },
  { label: '완료', value: 'paid' },
  { label: '환불', value: 'refunded' },
  { label: '실패', value: 'failed' },
]

/** 결제 내역 (관리자, bo-payment-list) */
export function PaymentListPage() {
  const list = useListState<PaymentSortField, PaymentStatusFilter>({ sortField: 'paidOn', sortOrder: 'desc', filter: 'all' })
  const params = {
    page: list.page,
    pageSize: list.pageSize,
    sortField: list.sortField,
    sortOrder: list.sortOrder,
    q: list.q || undefined,
    status: list.filter,
  }
  const query = useQuery({ queryKey: ['payments', 'list', params], queryFn: () => paymentApi.list(params), placeholderData: keepPreviousData })

  const columns: TableColumnsType<PaymentListItem> = [
    {
      title: '결제 시각',
      dataIndex: 'paidOn',
      ...list.sortProps('paidOn'),
      render: (v: string | null, r) => <Link to={paths.paymentDetail(r.id)}>{v ? formatDateTime(v) : '-'}</Link>,
    },
    { title: '회원', render: (_, r) => <Link to={paths.memberDetail(r.member.id)}>{r.member.name}</Link> },
    { title: '상품', dataIndex: 'productName', responsive: ['md'] },
    { title: '결제 수단', dataIndex: 'method', responsive: ['sm'], render: (v: PaymentListItem['method']) => PAYMENT_METHOD_LABEL[v] },
    {
      title: '금액',
      dataIndex: 'amount',
      align: 'right',
      ...list.sortProps('amount'),
      render: (v: number, r) => (
        <span style={{ fontVariantNumeric: 'tabular-nums' }}>
          {formatWon(v)}
          {r.refundedAmount !== null && (
            <Typography.Text type="secondary" style={{ display: 'block', fontSize: 12 }}>
              환불 {formatWon(r.refundedAmount)}
            </Typography.Text>
          )}
        </span>
      ),
    },
    {
      title: '상태',
      dataIndex: 'status',
      render: (v: PaymentListItem['status']) => <Tag color={PAYMENT_STATUS_COLOR[v]}>{PAYMENT_STATUS_LABEL[v]}</Tag>,
    },
    {
      title: '주문 번호',
      dataIndex: 'orderId',
      responsive: ['lg'],
      render: (v: string) => (
        <Typography.Text type="secondary" style={{ fontSize: 12 }} copyable={{ text: v }}>
          {v.length > 16 ? `${v.slice(0, 16)}…` : v}
        </Typography.Text>
      ),
    },
  ]

  const filtered = Boolean(list.q) || list.filter !== 'all'
  return (
    <>
      <PageHeader title="결제 내역" description="회원권 결제(데스크 현장 결제·고객 웹 테스트 결제)와 환불을 확인합니다." />
      <Card>
        <ListToolbar
          q={list.q}
          onSearch={list.setQ}
          placeholder="회원 이름 또는 주문 번호"
          filter={list.filter}
          filterOptions={STATUS_OPTIONS}
          onFilterChange={list.setFilter}
          summary={filtered ? `검색 결과 ${query.data?.total ?? 0}건` : `총 ${query.data?.total ?? 0}건`}
        />
        {query.isError && (
          <Alert
            type="error"
            showIcon
            title="결제 내역을 불러오지 못했습니다."
            description={query.error.message}
            action={<Button onClick={() => query.refetch()}>다시 시도</Button>}
            style={{ marginBottom: 12 }}
          />
        )}
        <Table<PaymentListItem>
          rowKey="id"
          columns={columns}
          dataSource={query.data?.items}
          loading={query.isFetching}
          onChange={list.onTableChange}
          scroll={{ x: 'max-content' }}
          pagination={{ current: list.page, pageSize: list.pageSize, total: query.data?.total ?? 0, showSizeChanger: true }}
          locale={{
            emptyText: query.isPending ? ' ' : (
              <EmptyState description={filtered ? '조건에 맞는 결제가 없습니다.' : '아직 결제 내역이 없습니다. 상담 CRM에서 등록 완료하면 현장 결제가 기록됩니다.'} />
            ),
          }}
        />
      </Card>
    </>
  )
}
