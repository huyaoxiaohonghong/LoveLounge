import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import NProgress from 'nprogress'
import 'nprogress/nprogress.css'
import { message } from 'ant-design-vue'
import { useUserStore } from '@/stores/user'

const constantRoutes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/login/index.vue'),
    meta: { title: '登录管理台', public: true, hidden: true }
  },
  {
    path: '/404',
    name: 'NotFound',
    component: () => import('@/views/error/404.vue'),
    meta: { title: '404', public: true, hidden: true }
  }
]

export const asyncRoutes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'Layout',
    component: () => import('@/layouts/BasicLayout.vue'),
    redirect: '/dashboard',
    children: [
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('@/views/dashboard/LoveGalaxy.vue'),
        meta: { title: '恋与酒歌', icon: 'GlobalOutlined' }
      },
      {
        path: 'love-card',
        name: 'LoveCard',
        component: () => import('@/views/love-card/index.vue'),
        meta: { title: '恋爱卡片', icon: 'HeartOutlined', permission: 'love:card:list' }
      },
      {
        path: 'cocktail',
        name: 'Cocktail',
        component: () => import('@/views/cocktail/index.vue'),
        meta: { title: '酒馆管理', icon: 'CoffeeOutlined', permission: 'cocktail:creation:list' }
      },
      {
        path: 'user',
        name: 'User',
        redirect: '/user/list',
        meta: { title: '用户管理', icon: 'UserOutlined' },
        children: [
          {
            path: 'list',
            name: 'UserList',
            component: () => import('@/views/user/user/index.vue'),
            meta: { title: '用户列表', icon: 'TeamOutlined', permission: 'system:user:list' }
          },
          {
            path: 'role',
            name: 'RoleList',
            component: () => import('@/views/user/role/index.vue'),
            meta: { title: '角色管理', icon: 'SafetyCertificateOutlined', permission: 'system:role:list' }
          },
          {
            path: 'menu',
            name: 'MenuList',
            component: () => import('@/views/user/menu/index.vue'),
            meta: { title: '菜单管理', icon: 'MenuOutlined', permission: 'system:menu:list' }
          }
        ]
      },
      {
        path: 'system',
        name: 'System',
        redirect: '/system/config',
        meta: { title: '系统设置', icon: 'SettingOutlined' },
        children: [
          {
            path: 'config',
            name: 'ConfigList',
            component: () => import('@/views/system/config/index.vue'),
            meta: { title: '系统配置', icon: 'ToolOutlined', permission: 'system:config:query' }
          },
          {
            path: 'ai-config',
            name: 'AIConfig',
            component: () => import('@/views/system/ai-config/index.vue'),
            meta: { title: 'AI API配置', icon: 'RobotOutlined', permission: 'system:config:query' }
          },
          {
            path: 'file',
            name: 'FileList',
            component: () => import('@/views/content/file/index.vue'),
            meta: { title: '文件管理', icon: 'FileImageOutlined', permission: 'content:file:list' }
          },
          {
            path: 'dict',
            name: 'DictList',
            component: () => import('@/views/system/dict/index.vue'),
            meta: { title: '数据字典', icon: 'BookOutlined', permission: 'system:dict:list' }
          },
          {
            path: 'log',
            name: 'LogList',
            component: () => import('@/views/system/log/index.vue'),
            meta: { title: '操作日志', icon: 'FileSearchOutlined', permission: 'system:log:list' }
          }
        ]
      },
      {
        path: 'profile',
        name: 'Profile',
        component: () => import('@/views/profile/index.vue'),
        meta: { title: '个人中心', icon: 'UserOutlined', hidden: true }
      },
      {
        path: 'settings',
        name: 'Settings',
        component: () => import('@/views/settings/index.vue'),
        meta: { title: '账号设置', icon: 'SettingOutlined', hidden: true }
      }
    ]
  },
  { path: '/:pathMatch(.*)*', redirect: '/404', meta: { hidden: true } }
]

const router = createRouter({
  history: createWebHistory(),
  routes: [...constantRoutes, ...asyncRoutes],
  scrollBehavior: () => ({ top: 0 })
})

const whiteList = ['/login', '/404']

router.beforeEach(async (to, _from, next) => {
  NProgress.start()
  const userStore = useUserStore()
  const hasSession = userStore.isLogin
  const isPublic = Boolean(to.meta?.public || whiteList.includes(to.path))

  if (isPublic) {
    if (hasSession && to.path === '/login') {
      next('/dashboard')
    } else {
      next()
    }
    return
  }

  if (hasSession) {
    if (!userStore.userInfo) {
      try {
        await userStore.getUserInfo()
      } catch {
        userStore.resetState()
        next({ path: '/login', query: { redirect: to.fullPath } })
        return
      }
    }
    const requiredPerm = to.meta?.permission as string | undefined
    if (requiredPerm && !userStore.hasPermission(requiredPerm)) {
      message.warning('当前账号无权访问该页面')
      next('/dashboard')
      return
    }
    next()
  } else {
    next({ path: '/login', query: { redirect: to.fullPath } })
  }
})

router.afterEach((to) => {
  NProgress.done()
  document.title = `${to.meta.title || '管理控制台'} - LoveLounge Admin`
})

export default router
