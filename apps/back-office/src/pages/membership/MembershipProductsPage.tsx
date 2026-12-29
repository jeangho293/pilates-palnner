import { PlusOutlined } from '@ant-design/icons'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert, App, Button, Card, Drawer, Flex, Form, Grid, Input, InputNumber, Radio, Table, Tag } from 'antd'
import type { TableColumnsType } from 'antd'
import { useState } from 'react'
import { membershipProductApi } from '../../api/membershipProductApi'
import type {
  ClassType,
  MembershipProduct,
  MembershipProductCreateInput,
  MembershipProductSortField,
  MembershipProductStatusFilter,
} from '../../api/types'
import { ListToolbar } from '../../components/ListToolbar'
import { PageHeader } from '../../components/PageHeader'
import { EmptyState } from '../../components/QueryStates'
import { CLASS_TYPE_LABEL, formatDate, formatWon, MEMBERSHIP_PRODUCT_STATUS_LABEL } from '../../lib/format'
import { useListState } from '../../lib/useListState'

const STATUS_OPTIONS: { label: string; value: MembershipProductStatusFilter }[] = [
  { label: '전체', value: 'all' },
  { label: '판매 중', value: 'on_sale' },
  { label: '판매 중지', value: 'stopped' },
]

/** 회원권 상품 (관리자, bo-membership-products) */
export function MembershipProductsPage() {
  const { modal, message } = App.useApp()
  const queryClient = useQueryClient()
  const [createOpen, setCreateOpen] = useState(false)
  const list = useListState<MembershipProductSortField, MembershipProductStatusFilter>({
    sortField: 'createdAt',
    sortOrder: 'desc',
    filter: 'all',
  })
  const params = {
    page: list.page,
    pageSize: list.pageSize,
    sortField: list.sortField,
    sortOrder: list.sortOrder,
    status: list.filter,
  }
  const query = useQuery({
    queryKey: ['membership-products', 'list', params],
    queryFn: () => membershipProductApi.list(params),
    placeholderData: keepPreviousData,
  })

  const toggleSale = useMutation({
    mutationFn: (p: MembershipProduct) =>
      p.status === 'on_sale' ? membershipProductApi.stopSale(p.id) : membershipProductApi.resumeSale(p.id),
    onSuccess: (_, p) => {
      message.success(p.status === 'on_sale' ? '판매를 중지했습니다.' : '판매를 다시 시작했습니다.')
      void queryClient.invalidateQueries({ queryKey: ['membership-products'] })
    },
  })

  const confirmStop = (p: MembershipProduct) =>
    modal.confirm({
      title: `'${p.name}' 판매를 중지할까요?`,
      content: '등록할 때 이 상품을 고를 수 없게 됩니다. 이미 등록한 회원권에는 영향이 없고, 언제든 다시 판매할 수 있습니다.',
      okText: '판매 중지',
      okButtonProps: { danger: true },
      cancelText: '취소',
      onOk: () => toggleSale.mutateAsync(p),
    })

  const columns: TableColumnsType<MembershipProduct> = [
    { title: '상품명', dataIndex: 'name', ...list.sortProps('name') },
    {
      title: '수업 종류',
      dataIndex: 'classType',
      ...list.sortProps('classType'),
      render: (v: ClassType) => CLASS_TYPE_LABEL[v],
    },
    { title: '횟수', dataIndex: 'totalCount', ...list.sortProps('totalCount'), align: 'right', render: (v: number) => `${v}회` },
    {
      title: '유효기간',
      dataIndex: 'validDays',
      ...list.sortProps('validDays'),
      align: 'right',
      responsive: ['sm'],
      render: (v: number) => `${v}일`,
    },
    { title: '가격', dataIndex: 'price', ...list.sortProps('price'), align: 'right', render: (v: number) => formatWon(v) },
    {
      title: '상태',
      dataIndex: 'status',
      render: (v: MembershipProduct['status']) => (
        <Tag color={v === 'on_sale' ? 'success' : 'default'}>{MEMBERSHIP_PRODUCT_STATUS_LABEL[v]}</Tag>
      ),
    },
    {
      title: '등록일',
      dataIndex: 'createdAt',
      ...list.sortProps('createdAt'),
      responsive: ['md'],
      render: (v: string) => formatDate(v),
    },
    {
      key: 'actions',
      align: 'right',
      render: (_, p) =>
        p.status === 'on_sale' ? (
          <Button size="small" onClick={() => confirmStop(p)}>
            판매 중지
          </Button>
        ) : (
          <Button size="small" onClick={() => toggleSale.mutate(p)} loading={toggleSale.isPending && toggleSale.variables?.id === p.id}>
            판매 재개
          </Button>
        ),
    },
  ]

  return (
    <>
      <PageHeader
        title="회원권 상품"
        description="등록할 때 고르는 상품입니다. 판매를 중지해도 이미 등록한 회원권은 그대로 쓸 수 있습니다."
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>
            상품 만들기
          </Button>
        }
      />
      <Card>
        <ListToolbar
          q=""
          onSearch={() => undefined}
          placeholder=""
          filter={list.filter}
          filterOptions={STATUS_OPTIONS}
          onFilterChange={list.setFilter}
          summary={`상품 ${query.data?.total ?? 0}개`}
          hideSearch
        />
        {query.isError && (
          <Alert
            type="error"
            showIcon
            title="회원권 상품을 불러오지 못했습니다."
            description={query.error.message}
            action={<Button onClick={() => query.refetch()}>다시 시도</Button>}
            style={{ marginBottom: 12 }}
          />
        )}
        <Table<MembershipProduct>
          rowKey="id"
          columns={columns}
          dataSource={query.data?.items}
          loading={query.isFetching}
          onChange={list.onTableChange}
          scroll={{ x: 'max-content' }}
          pagination={{ current: list.page, pageSize: list.pageSize, total: query.data?.total ?? 0, showSizeChanger: true }}
          locale={{
            emptyText: query.isPending ? ' ' : (
              <EmptyState
                description={list.filter === 'all' ? '아직 회원권 상품이 없습니다. 첫 상품을 만들어 보세요.' : '조건에 맞는 상품이 없습니다.'}
              />
            ),
          }}
        />
      </Card>
      <ProductCreateDrawer
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={() => list.setSort('createdAt', 'desc')}
      />
    </>
  )
}

function ProductCreateDrawer({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: () => void }) {
  const screens = Grid.useBreakpoint()
  const [form] = Form.useForm<MembershipProductCreateInput>()
  const { message } = App.useApp()
  const queryClient = useQueryClient()
  const create = useMutation({
    mutationFn: membershipProductApi.create,
    onSuccess: async (p) => {
      message.success(`'${p.name}' 상품을 만들었습니다.`)
      await queryClient.invalidateQueries({ queryKey: ['membership-products'] })
      onCreated()
      onClose()
    },
  })

  return (
    <Drawer
      title="상품 만들기"
      open={open}
      onClose={onClose}
      size={screens.sm ? 480 : '100%'}
      destroyOnHidden
      footer={
        <Flex justify="flex-end" gap={8}>
          <Button onClick={onClose}>취소</Button>
          <Button type="primary" loading={create.isPending} onClick={() => form.submit()}>
            만들기
          </Button>
        </Flex>
      }
    >
      <Form<MembershipProductCreateInput>
        form={form}
        layout="vertical"
        initialValues={{ classType: 'group' }}
        onFinish={(v) => create.mutate({ ...v, name: v.name.trim() })}
        preserve={false}
        disabled={create.isPending}
      >
        <Form.Item label="상품명" name="name" rules={[{ required: true, whitespace: true, message: '상품명을 입력하세요' }]}>
          <Input maxLength={50} placeholder="예: 그룹 10회 / 3개월" />
        </Form.Item>
        <Form.Item label="수업 종류" name="classType" extra="회원권은 이 수업 종류에만 쓸 수 있습니다.">
          <Radio.Group
            optionType="button"
            options={[
              { label: '그룹 수업', value: 'group' },
              { label: '개인 수업', value: 'private' },
            ]}
          />
        </Form.Item>
        <Form.Item label="횟수" name="totalCount" rules={[{ required: true, message: '횟수를 입력하세요' }]}>
          <InputNumber min={1} max={1000} precision={0} suffix="회" style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item label="유효기간" name="validDays" rules={[{ required: true, message: '유효기간을 입력하세요' }]}>
          <InputNumber min={1} max={3650} precision={0} suffix="일" style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item label="가격" name="price" rules={[{ required: true, message: '가격을 입력하세요' }]}>
          <InputNumber
            min={0}
            max={100000000}
            precision={0}
            step={10000}
            suffix="원"
            style={{ width: '100%' }}
            formatter={(v) => (v === undefined || v === null ? '' : Number(v).toLocaleString('ko-KR'))}
            parser={(v) => Number((v ?? '').replace(/[^\d]/g, '')) as 0}
          />
        </Form.Item>
      </Form>
    </Drawer>
  )
}
