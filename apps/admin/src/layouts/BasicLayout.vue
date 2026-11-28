<template>
  <a-layout class="basic-layout">
    <!-- 侧边栏 -->
    <a-layout-sider
      v-model:collapsed="appStore.collapsed"
      :width="260"
      :collapsed-width="80"
      :trigger="null"
      collapsible
      class="layout-sider"
    >
      <!-- Logo -->
      <div class="logo">
        <div class="logo-icon">
          <img src="@/assets/logo.svg" alt="logo" />
        </div>
        <transition name="fade">
          <h1 v-show="!appStore.collapsed">LoveLounge</h1>
        </transition>
      </div>

      <!-- 菜单 -->
      <a-menu
        v-model:selectedKeys="selectedKeys"
        v-model:openKeys="openKeys"
        mode="inline"
        theme="dark"
        @click="handleMenuClick"
      >
        <template v-for="menu in menuList" :key="menu.fullPath">
          <!-- 有子菜单 -->
          <a-sub-menu v-if="menu.children && menu.children.length" :key="menu.fullPath">
            <template #title>
              <span class="menu-item-content">
                <component :is="getIcon(menu.meta?.icon)" class="menu-icon" />
                <span class="menu-text">{{ menu.meta?.title }}</span>
              </span>
            </template>
            <a-menu-item v-for="child in menu.children" :key="child.fullPath">
              <span class="menu-item-content">
                <component :is="getIcon(child.meta?.icon)" class="menu-icon" />
                <span class="menu-text">{{ child.meta?.title }}</span>
              </span>
            </a-menu-item>
          </a-sub-menu>
          <!-- 无子菜单 -->
          <a-menu-item v-else :key="menu.fullPath">
            <span class="menu-item-content">
              <component :is="getIcon(menu.meta?.icon)" class="menu-icon" />
              <span class="menu-text">{{ menu.meta?.title }}</span>
            </span>
          </a-menu-item>
        </template>
      </a-menu>
    </a-layout-sider>

    <a-layout class="main-layout">
      <!-- 顶部栏 -->
      <a-layout-header class="layout-header">
        <div class="header-left">
          <div class="trigger" @click="appStore.toggleCollapsed">
            <MenuUnfoldOutlined v-if="appStore.collapsed" />
            <MenuFoldOutlined v-else />
          </div>
          <a-breadcrumb class="breadcrumb">
            <a-breadcrumb-item v-for="item in breadcrumbs" :key="item.path">
              {{ item.title }}
            </a-breadcrumb-item>
          </a-breadcrumb>
        </div>

        <div class="header-right">
          <!-- 打开独立客户端门户 -->
          <a-tooltip title="在新标签页访问客户端门户">
            <a-button type="text" class="portal-shortcut" @click="openClientPortal">
              <GlobalOutlined />
              <span>客户端门户</span>
            </a-button>
          </a-tooltip>

          <!-- 通知 -->
          <a-badge :count="5" class="header-action">
            <BellOutlined />
          </a-badge>

          <!-- 用户信息 -->
          <a-dropdown>
            <div class="user-info">
              <a-avatar :src="resolveAssetUrl(userStore.avatar)" :size="36" class="user-avatar">
                {{ userStore.nickname?.charAt(0) }}
              </a-avatar>
              <span class="username">{{ userStore.nickname }}</span>
              <DownOutlined class="dropdown-arrow" />
            </div>
            <template #overlay>
              <a-menu class="user-dropdown">
                <a-menu-item key="profile" @click="router.push('/profile')">
                  <UserOutlined />
                  <span>个人中心</span>
                </a-menu-item>
                <a-menu-item key="settings" @click="router.push('/settings')">
                  <SettingOutlined />
                  <span>账号设置</span>
                </a-menu-item>
                <a-menu-divider />
                <a-menu-item key="logout" @click="handleLogout">
                  <LogoutOutlined />
                  <span>退出登录</span>
                </a-menu-item>
              </a-menu>
            </template>
          </a-dropdown>
        </div>
      </a-layout-header>

      <!-- 内容区 -->
      <a-layout-content class="layout-content">
        <router-view v-slot="{ Component }">
          <transition name="page" mode="out-in">
            <component :is="Component" class="page-view" />
          </transition>
        </router-view>
      </a-layout-content>
    </a-layout>
  </a-layout>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import {
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  UserOutlined,
  SettingOutlined,
  LogoutOutlined,
  BellOutlined,
  DownOutlined,
  DashboardOutlined,
  TeamOutlined,
  SafetyCertificateOutlined,
  MenuOutlined,
  FileTextOutlined,
  ReadOutlined,
  AppstoreOutlined,
  TagsOutlined,
  FolderOutlined,
  SettingFilled,
  ToolOutlined,
  BookOutlined,
  FileSearchOutlined,
  HeartOutlined,
  CoffeeOutlined,
  GlobalOutlined,
  FileImageOutlined,
  RobotOutlined
} from '@ant-design/icons-vue'
import { Modal } from 'ant-design-vue'
import { useUserStore, useAppStore } from '@/stores'
import { asyncRoutes } from '@/router'
import { resolveAssetUrl } from '@/utils/request'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()
const appStore = useAppStore()

// 图标映射
const iconMap: Record<string, any> = {
  DashboardOutlined,
  UserOutlined,
  TeamOutlined,
  SafetyCertificateOutlined,
  MenuOutlined,
  FileTextOutlined,
  ReadOutlined,
  AppstoreOutlined,
  TagsOutlined,
  FolderOutlined,
  SettingOutlined: SettingFilled,
  ToolOutlined,
  BookOutlined,
  FileSearchOutlined,
  HeartOutlined,
  CoffeeOutlined,
  GlobalOutlined,
  FileImageOutlined,
  RobotOutlined
}

function getIcon(iconName?: string) {
  if (!iconName) return null
  return iconMap[iconName] || null
}

// 菜单列表 - 生成完整路径
const menuList = computed(() => {
  const layoutRoute = asyncRoutes.find(r => r.name === 'Layout')
  const routes = layoutRoute?.children?.filter(r => !r.meta?.hidden) || []
  
  // 递归处理子菜单，生成完整路径
  const processRoutes = (items: any[], parentPath = ''): any[] => {
    return items.map(item => {
      const fullPath = parentPath ? `${parentPath}/${item.path}` : `/${item.path}`
      return {
        ...item,
        fullPath,
        children: item.children?.filter((c: any) => !c.meta?.hidden)
          ? processRoutes(item.children.filter((c: any) => !c.meta?.hidden), fullPath)
          : undefined
      }
    })
  }
  
  return processRoutes(routes)
})

// 选中的菜单
const selectedKeys = ref<string[]>([])
const openKeys = ref<string[]>([])

// 面包屑
const breadcrumbs = computed(() => {
  const matched = route.matched.filter(r => r.meta?.title)
  return matched.map(r => ({
    path: r.path,
    title: r.meta?.title as string
  }))
})

// 监听路由变化
watch(
  () => route.path,
  (path) => {
    selectedKeys.value = [path]
    const parentPath = path.split('/').slice(0, -1).join('/')
    if (parentPath && parentPath !== '/') {
      openKeys.value = [parentPath]
    }
  },
  { immediate: true }
)

// 菜单点击
function handleMenuClick({ key }: { key: string }) {
  router.push(key)
}

function openClientPortal() {
  const url = import.meta.env.VITE_PORTAL_URL || 'https://lovelounge-web.pages.dev'
  window.open(url, '_blank', 'noopener,noreferrer')
}

// 退出登录
function handleLogout() {
  Modal.confirm({
    title: '退出登录',
    content: '确定要退出登录吗？',
    okText: '确定',
    cancelText: '取消',
    centered: true,
    onOk: async () => {
      await userStore.logout()
      router.push('/login')
    }
  })
}
</script>

<style lang="scss" scoped>
@use '@/styles/variables' as *;

.basic-layout {
  min-height: 100vh;
  background: $bg-pure-black;
}

.layout-sider {
  position: fixed;
  left: 0;
  top: 0;
  bottom: 0;
  z-index: $z-fixed;
  overflow: auto;
  background: $glass-bg !important;
  backdrop-filter: $glass-blur;
  -webkit-backdrop-filter: $glass-blur;
  border-right: 1px solid $glass-border;

  .logo {
    height: 72px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12px;
    margin: 16px;
    padding: 12px;
    background: rgba($primary-color, 0.1);
    border-radius: $border-radius-md;
    border: 1px solid rgba($primary-color, 0.2);

    .logo-icon {
      width: 40px;
      height: 40px;
      display: flex;
      align-items: center;
      justify-content: center;
      filter: drop-shadow(0 0 8px rgba($primary-color, 0.5));
      
      img {
        width: 100%;
        height: 100%;
      }
    }

    h1 {
      color: $text-primary;
      font-size: $font-size-xl;
      font-weight: 700;
      font-family: $font-heading;
      margin: 0;
      white-space: nowrap;
      text-shadow: $text-glow;
    }
  }

  .menu-item-content {
    display: flex;
    align-items: center;
    gap: 12px;
    
    .menu-icon {
      font-size: 18px;
    }
    
    .menu-text {
      font-size: $font-size-sm;
    }
  }
}

.main-layout {
  margin-left: 260px;
  transition: margin-left $transition-normal;
  background: transparent;
  
  .ant-layout-sider-collapsed + & {
    margin-left: 80px;
  }
}

.layout-header {
  position: sticky;
  top: 0;
  z-index: $z-sticky;
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: $header-height;
  padding: 0 24px;
  background: $glass-bg !important;
  backdrop-filter: $glass-blur;
  -webkit-backdrop-filter: $glass-blur;
  border-bottom: 1px solid $glass-border;

  .header-left {
    display: flex;
    align-items: center;
    gap: 16px;

    .trigger {
      width: 40px;
      height: 40px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 18px;
      cursor: pointer;
      border-radius: $border-radius-sm;
      transition: all $transition-fast;
      color: $text-primary;

      &:hover {
        background: rgba($primary-color, 0.15);
        color: $primary-light;
        box-shadow: $glow-primary;
      }
    }
  }

  .header-right {
    display: flex;
    align-items: center;
    gap: 20px;

    .portal-shortcut {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      color: $text-secondary;
      border-radius: 999px;
      padding: 4px 12px;
      border: 1px solid $glass-border;

      &:hover {
        color: $accent-color;
        border-color: rgba($accent-color, 0.45);
        background: rgba($accent-color, 0.08);
      }
    }

    .header-action {
      font-size: 20px;
      cursor: pointer;
      color: $text-secondary;
      transition: all $transition-fast;
      
      &:hover {
        color: $accent-color;
        filter: drop-shadow(0 0 8px $accent-color);
      }
    }

    .user-info {
      display: flex;
      align-items: center;
      gap: 10px;
      cursor: pointer;
      padding: 6px 12px;
      border-radius: $border-radius-lg;
      transition: all $transition-fast;

      &:hover {
        background: rgba($primary-color, 0.1);
      }

      .user-avatar {
        background: linear-gradient(135deg, $primary-color 0%, $secondary-color 100%);
        font-weight: 600;
        box-shadow: 0 0 15px rgba($primary-color, 0.4);
      }

      .username {
        max-width: 100px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-weight: 500;
        color: $text-primary;
      }

      .dropdown-arrow {
        font-size: 12px;
        color: $text-muted;
      }
    }
  }
}

.layout-content {
  margin: 24px;
  min-height: calc(100vh - #{$header-height} - 48px);
}

.page-view {
  background: $glass-bg;
  backdrop-filter: blur(24px);
  -webkit-backdrop-filter: blur(24px);
  border-radius: $border-radius-lg;
  border: 1px solid $glass-border;
  box-shadow: $glass-shadow;
  padding: 24px;
  animation: fadeIn 0.4s ease-out;
}

// 页面过渡动画
.page-enter-active,
.page-leave-active {
  transition: all 0.3s ease-out;
}

.page-enter-from {
  opacity: 0;
  transform: translateY(10px);
}

.page-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

// 响应式
@media (max-width: 768px) {
  .main-layout {
    margin-left: 0;
  }
}
</style>
