import {
  DownOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuOutlined,
  MenuUnfoldOutlined,
  UserOutlined,
} from '@ant-design/icons'
import { App, Avatar, Breadcrumb, Button, Drawer, Dropdown, Flex, Grid, Layout, Menu, Typography } from 'antd'
import type { MenuProps } from 'antd'
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Link, Outlet, useLocation, useMatches, useNavigate } from 'react-router-dom'
import { onAuthEvent } from '../api/http'
import { useMe, useAuth } from '../auth/AuthContext'
import { ForbiddenView } from '../components/ForbiddenView'
import { FullPageSpin } from '../components/FullPageSpin'
import { ROLE_LABEL } from '../lib/format'
import { resolveRoles, type Crumb, type RouteHandle } from '../routes/handle'
import { paths } from '../routes/paths'
import { tokens } from '../theme/tokens'
import { CrumbContext } from './crumb'
import { buildMenuItems, findComingSoon, selectedMenuKey } from './menu'

const { Sider, Header, Content } = Layout

export function AppLayout() {
  const me = useMe()
  const { logout } = useAuth()
  const { modal, message } = App.useApp()
  const navigate = useNavigate()
  const location = useLocation()
  const matches = useMatches()
  const screens = Grid.useBreakpoint()

  // 모바일(<768px): Sider를 숨기고 햄버거 버튼으로 여는 Drawer 메뉴를 쓴다
  // 태블릿(<992px): Sider를 아이콘만 보이게 접는다
  const isMobile = screens.md === false
  const [collapsedByUser, setCollapsedByUser] = useState<boolean | null>(null)
  const collapsed = collapsedByUser ?? !screens.lg
  const [drawerOpen, setDrawerOpen] = useState(false)

  // ── 권한 ───────────────────────────────────────────
  const handles = matches.map((m) => m.handle as RouteHandle | undefined)
  const allowedRoles = resolveRoles(handles)
  const routeForbidden = !allowedRoles.includes(me.role)

  // API가 403(FORBIDDEN)을 돌려주면 지금 경로에서 같은 403 화면을 보여 준다
  const [apiForbiddenPath, setApiForbiddenPath] = useState<string | null>(null)
  const pathnameRef = useRef(location.pathname)
  useEffect(() => {
    pathnameRef.current = location.pathname
  }, [location.pathname])
  useEffect(() => onAuthEvent('forbidden', () => setApiForbiddenPath(pathnameRef.current)), [])
  const forbidden = routeForbidden || apiForbiddenPath === location.pathname

  // ── 브레드크럼 ──────────────────────────────────────
  const [pageCrumb, setPageCrumb] = useState<string | null>(null)
  const crumbs: Crumb[] = [{ title: '홈', path: paths.home }]
  if (forbidden) crumbs.push({ title: '접근 권한 없음' })
  else {
    handles.forEach((h) => h?.crumbs?.forEach((c) => crumbs.push(c)))
    if (pageCrumb) crumbs.push({ title: pageCrumb })
  }

  // ── 메뉴 ───────────────────────────────────────────
  const menuCollapsed = collapsed && !isMobile
  const menuItems = useMemo(() => buildMenuItems(me.role, menuCollapsed), [me.role, menuCollapsed])
  const onMenuClick: MenuProps['onClick'] = ({ key }) => {
    const soon = findComingSoon(key)
    if (soon) {
      message.info(`${soon.label}은(는) ${soon.release}에서 열립니다.`)
      return
    }
    // 모바일 Drawer 메뉴는 화면을 옮기면 닫는다
    setDrawerOpen(false)
    navigate(key)
  }

  const confirmLogout = () => {
    modal.confirm({
      title: '로그아웃할까요?',
      content: '다시 들어오려면 이메일·비밀번호로 로그인해야 합니다.',
      okText: '로그아웃',
      cancelText: '취소',
      onOk: () => logout(),
    })
  }

  const userMenu: MenuProps = {
    items: [
      {
        key: 'profile',
        disabled: true,
        style: { cursor: 'default' },
        label: (
          <div style={{ padding: '4px 0' }}>
            <Typography.Text strong>{me.name}</Typography.Text>
            <br />
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {me.email} · {ROLE_LABEL[me.role]}
            </Typography.Text>
          </div>
        ),
      },
      { type: 'divider' },
      { key: 'my-info', icon: <UserOutlined />, label: '내 정보' },
      { key: 'logout', icon: <LogoutOutlined />, label: '로그아웃' },
    ],
    onClick: ({ key }) => {
      if (key === 'my-info') navigate(paths.myInfo)
      if (key === 'logout') confirmLogout()
    },
  }

  const menu = (
    <Menu
      mode="inline"
      inlineCollapsed={menuCollapsed}
      selectedKeys={[selectedMenuKey(location.pathname)]}
      items={menuItems}
      onClick={onMenuClick}
      style={{ borderInlineEnd: 'none' }}
    />
  )

  // 모바일 헤더는 좁아서 브레드크럼 대신 현재 화면 이름만 보여 준다
  const visibleCrumbs = isMobile ? crumbs.slice(-1) : crumbs

  return (
    <Layout style={{ minHeight: '100vh' }}>
      {isMobile ? (
        <Drawer
          placement="left"
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          size={tokens.layout.siderWidth}
          closable={false}
          styles={{ body: { padding: 0 } }}
        >
          <Link to={paths.home} className="bo-logo" aria-label="홈으로" onClick={() => setDrawerOpen(false)}>
            <span className="bo-logo-mark">P</span>
            <span className="bo-logo-text">필라테스 플래너</span>
          </Link>
          {menu}
        </Drawer>
      ) : (
      <Sider
        width={tokens.layout.siderWidth}
        collapsedWidth={tokens.layout.siderCollapsedWidth}
        collapsed={collapsed}
        trigger={null}
        style={{
          position: 'sticky',
          top: 0,
          height: '100vh',
          overflow: 'auto',
          borderRight: `1px solid ${tokens.neutral.border}`,
        }}
      >
        <Link to={paths.home} className="bo-logo" aria-label="홈으로">
          <span className="bo-logo-mark">P</span>
          {!collapsed && <span className="bo-logo-text">필라테스 플래너</span>}
        </Link>
        {menu}
      </Sider>
      )}
      <Layout style={{ minWidth: 0 }}>
        <Header
          style={{
            position: 'sticky',
            top: 0,
            zIndex: 10,
            display: 'flex',
            alignItems: 'center',
            gap: isMobile ? 8 : 12,
            paddingInline: isMobile ? 8 : undefined,
            borderBottom: `1px solid ${tokens.neutral.border}`,
          }}
        >
          {isMobile ? (
            <Button type="text" aria-label="메뉴 열기" icon={<MenuOutlined />} onClick={() => setDrawerOpen(true)} />
          ) : (
            <Button
              type="text"
              aria-label={collapsed ? '메뉴 펼치기' : '메뉴 접기'}
              icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
              onClick={() => setCollapsedByUser(!collapsed)}
            />
          )}
          <Breadcrumb
            className="bo-header-crumb"
            style={{ flex: 1, minWidth: 0 }}
            items={visibleCrumbs.map((c, i) => ({
              key: `${i}-${c.title}`,
              title: c.path && i < visibleCrumbs.length - 1 ? <Link to={c.path}>{c.title}</Link> : c.title,
            }))}
          />
          <Dropdown menu={userMenu} trigger={['click']} placement="bottomRight">
            <Button type="text" style={{ paddingInline: 8 }}>
              <Flex align="center" gap={8}>
                <Avatar size="small" style={{ background: tokens.brand.main }}>
                  {me.name.slice(0, 1)}
                </Avatar>
                {screens.md && (
                  <span>
                    {me.name} · {ROLE_LABEL[me.role]}
                  </span>
                )}
                <DownOutlined style={{ fontSize: 10 }} />
              </Flex>
            </Button>
          </Dropdown>
        </Header>
        <Content style={{ padding: screens.md ? '20px 24px 32px' : '16px 12px 24px', minWidth: 0 }}>
          <CrumbContext.Provider value={setPageCrumb}>
            <Suspense fallback={<FullPageSpin />}>
              {forbidden ? <ForbiddenView onLeave={() => setApiForbiddenPath(null)} /> : <Outlet />}
            </Suspense>
          </CrumbContext.Provider>
        </Content>
      </Layout>
    </Layout>
  )
}
