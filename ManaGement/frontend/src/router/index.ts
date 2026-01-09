import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import NProgress from 'nprogress'
import 'nprogress/nprogress.css'
import { useUserStore } from '@/stores/user'

// 静态路由
const constantRoutes: RouteRecordRaw[] = [
    {
        path: '/login',
        name: 'Login',
        component: () => import('@/views/login/index.vue'),
        meta: { title: '登录', hidden: true }
    },
    {
        path: '/404',
        name: 'NotFound',
        component: () => import('@/views/error/404.vue'),
        meta: { title: '404', hidden: true }
    }
]

// 动态路由（需要权限）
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
                component: () => import('@/views/dashboard/index.vue'),
                meta: { title: '仪表盘', icon: 'DashboardOutlined' }
            },
            // 用户管理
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
                        meta: { title: '用户列表', icon: 'TeamOutlined' }
                    },
                    {
                        path: 'role',
                        name: 'RoleList',
                        component: () => import('@/views/user/role/index.vue'),
                        meta: { title: '角色管理', icon: 'SafetyCertificateOutlined' }
                    },
                    {
                        path: 'menu',
                        name: 'MenuList',
                        component: () => import('@/views/user/menu/index.vue'),
                        meta: { title: '菜单管理', icon: 'MenuOutlined' }
                    }
                ]
            },
            // 内容管理
            {
                path: 'content',
                name: 'Content',
                redirect: '/content/article',
                meta: { title: '内容管理', icon: 'FileTextOutlined' },
                children: [
                    {
                        path: 'article',
                        name: 'ArticleList',
                        component: () => import('@/views/content/article/index.vue'),
                        meta: { title: '文章管理', icon: 'ReadOutlined' }
                    },
                    {
                        path: 'category',
                        name: 'CategoryList',
                        component: () => import('@/views/content/category/index.vue'),
                        meta: { title: '分类管理', icon: 'AppstoreOutlined' }
                    },
                    {
                        path: 'tag',
                        name: 'TagList',
                        component: () => import('@/views/content/tag/index.vue'),
                        meta: { title: '标签管理', icon: 'TagsOutlined' }
                    },
                    {
                        path: 'file',
                        name: 'FileList',
                        component: () => import('@/views/content/file/index.vue'),
                        meta: { title: '文件管理', icon: 'FolderOutlined' }
                    }
                ]
            },
            // 系统设置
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
                        meta: { title: '系统配置', icon: 'ToolOutlined' }
                    },
                    {
                        path: 'dict',
                        name: 'DictList',
                        component: () => import('@/views/system/dict/index.vue'),
                        meta: { title: '数据字典', icon: 'BookOutlined' }
                    },
                    {
                        path: 'log',
                        name: 'LogList',
                        component: () => import('@/views/system/log/index.vue'),
                        meta: { title: '操作日志', icon: 'FileSearchOutlined' }
                    }
                ]
            },
            // 个人中心
            {
                path: 'profile',
                name: 'Profile',
                component: () => import('@/views/profile/index.vue'),
                meta: { title: '个人中心', icon: 'UserOutlined', hidden: true }
            },
            // 账号设置
            {
                path: 'settings',
                name: 'Settings',
                component: () => import('@/views/settings/index.vue'),
                meta: { title: '账号设置', icon: 'SettingOutlined', hidden: true }
            }
        ]
    },
    // 404 兜底
    { path: '/:pathMatch(.*)*', redirect: '/404', meta: { hidden: true } }
]

const router = createRouter({
    history: createWebHistory(),
    routes: [...constantRoutes, ...asyncRoutes],
    scrollBehavior: () => ({ top: 0 })
})

// 白名单
const whiteList = ['/login', '/404']

// 路由守卫
router.beforeEach(async (to, _from, next) => {
    NProgress.start()

    const userStore = useUserStore()
    const hasToken = userStore.token

    if (hasToken) {
        if (to.path === '/login') {
            next('/')
        } else {
            // 如果没有用户信息，获取用户信息
            if (!userStore.userInfo) {
                try {
                    await userStore.getUserInfo()
                    next({ ...to, replace: true })
                } catch {
                    userStore.logout()
                    next('/login')
                }
            } else {
                next()
            }
        }
    } else {
        if (whiteList.includes(to.path)) {
            next()
        } else {
            next('/login')
        }
    }
})

router.afterEach((to) => {
    NProgress.done()
    document.title = `${to.meta.title || ''} - LoveLonge Admin`
})

export default router
