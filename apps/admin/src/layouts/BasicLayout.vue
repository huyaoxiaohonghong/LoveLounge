<template>
  <a-layout class="basic-layout">
    <!-- Subtle Atelier Ambient Backdrop -->
    <div class="atelier-ambient" aria-hidden="true">
      <div class="orb orb-rose"></div>
      <div class="orb orb-champagne"></div>
    </div>

    <!-- Desktop Sidebar -->
    <a-layout-sider
      v-model:collapsed="appStore.collapsed"
      :width="248"
      :collapsed-width="78"
      :trigger="null"
      collapsible
      class="layout-sider desktop-sider"
    >
      <div class="logo" :class="{ collapsed: appStore.collapsed }">
        <div class="logo-icon">
          <img src="@/assets/logo.svg" alt="logo" />
        </div>
        <transition name="fade">
          <div v-show="!appStore.collapsed" class="logo-text">
            <h1>LoveLounge</h1>
            <span>STARLIT ATELIER</span>
          </div>
        </transition>
      </div>

      <div class="sider-nav-wrap">
        <a-menu
          v-model:selectedKeys="selectedKeys"
          v-model:openKeys="openKeys"
          mode="inline"
          theme="dark"
          @click="handleMenuClick"
        >
          <template v-for="menu in menuList" :key="menu.fullPath">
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
            <a-menu-item v-else :key="menu.fullPath">
              <span class="menu-item-content">
                <component :is="getIcon(menu.meta?.icon)" class="menu-icon" />
                <span class="menu-text">{{ menu.meta?.title }}</span>
              </span>
            </a-menu-item>
          </template>
        </a-menu>
      </div>

      <div v-show="!appStore.collapsed" class="sider-footer">
        <div class="edge-pill">
          <span class="edge-dot"></span>
          <span>Cloudflare Edge Live</span>
        </div>
      </div>
    </a-layout-sider>

    <!-- Mobile Navigation Drawer -->
    <a-drawer
      v-model:open="mobileDrawerOpen"
      placement="left"
      :width="248"
      :closable="false"
      :body-style="{ padding: 0, background: '#0e0c17' }"
      class="mobile-sider-drawer"
    >
      <div class="logo">
        <div class="logo-icon">
          <img src="@/assets/logo.svg" alt="logo" />
        </div>
        <div class="logo-text">
          <h1>LoveLounge</h1>
          <span>STARLIT ATELIER</span>
        </div>
      </div>
      <a-menu
        v-model:selectedKeys="selectedKeys"
        v-model:openKeys="openKeys"
        mode="inline"
        theme="dark"
        @click="handleMobileMenuClick"
      >
        <template v-for="menu in menuList" :key="menu.fullPath">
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
          <a-menu-item v-else :key="menu.fullPath">
            <span class="menu-item-content">
              <component :is="getIcon(menu.meta?.icon)" class="menu-icon" />
              <span class="menu-text">{{ menu.meta?.title }}</span>
            </span>
          </a-menu-item>
        </template>
      </a-menu>
    </a-drawer>

    <a-layout class="main-layout" :class="{ collapsed: appStore.collapsed }">
      <!-- Sticky Top Header -->
      <a-layout-header class="layout-header">
        <div class="header-left">
          <button type="button" class="trigger desktop-trigger" @click="appStore.toggleCollapsed">
            <MenuUnfoldOutlined v-if="appStore.collapsed" />
            <MenuFoldOutlined v-else />
          </button>
          <button type="button" class="trigger mobile-trigger" @click="mobileDrawerOpen = true">
            <MenuOutlined />
          </button>

          <a-breadcrumb class="breadcrumb">
            <a-breadcrumb-item>策展工坊</a-breadcrumb-item>
            <a-breadcrumb-item v-for="item in breadcrumbs" :key="item.path">
              {{ item.title }}
            </a-breadcrumb-item>
          </a-breadcrumb>
        </div>

        <div class="header-right">
          <!-- Open Standalone Client Portal -->
          <a-tooltip title="在新标签页预览客户端门户">
            <button type="button" class="portal-shortcut" @click="openClientPortal">
              <GlobalOutlined />
              <span>客户端预览</span>
              <span class="ext-arrow">↗</span>
            </button>
          </a-tooltip>

          <!-- User Profile Dropdown -->
          <a-dropdown placement="bottomRight">
            <div class="user-info">
              <a-avatar :src="resolveAssetUrl(userStore.avatar)" :size="34" class="user-avatar">
                {{ userStore.nickname?.charAt(0) }}
              </a-avatar>
              <div class="user-meta">
                <span class="username">{{ userStore.nickname || userStore.username }}</span>
                <span class="user-role">{{ roleDisplayLabel }}</span>
              </div>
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

      <!-- Clean Frameless Content Stage (no double box-in-box!) -->
      <a-layout-content class="layout-content">
        <div class="page-view">
          <router-view v-slot="{ Component }">
            <transition name="page" mode="out-in">
              <component :is="Component" />
            </transition>
          </router-view>
        </div>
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
const mobileDrawerOpen = ref(false)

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

const roleDisplayLabel = computed(() => {
  if (userStore.hasRole('admin')) return '超级管理员 · Admin'
  if (userStore.roles.length > 0) return userStore.roles.join(' / ')
  return '馆内策展成员'
})

const menuList = computed(() => {
  const layoutRoute = asyncRoutes.find((r) => r.name === 'Layout')
  const routes = layoutRoute?.children?.filter((r) => !r.meta?.hidden) || []

  const processRoutes = (items: any[], parentPath = ''): any[] => {
    const out: any[] = []
    for (const item of items) {
      const fullPath = parentPath ? `${parentPath}/${item.path}` : `/${item.path}`
      if (item.children && item.children.length > 0) {
        const visibleChildren = processRoutes(
          item.children.filter((c: any) => !c.meta?.hidden),
          fullPath
        )
        if (visibleChildren.length > 0) {
          out.push({ ...item, fullPath, children: visibleChildren })
        }
      } else {
        const perm = item.meta?.permission as string | undefined
        if (!perm || userStore.hasPermission(perm)) {
          out.push({ ...item, fullPath, children: undefined })
        }
      }
    }
    return out
  }

  return processRoutes(routes)
})

const selectedKeys = ref<string[]>([])
const openKeys = ref<string[]>([])

const breadcrumbs = computed(() => {
  const matched = route.matched.filter((r) => r.meta?.title)
  return matched.map((r) => ({
    path: r.path,
    title: r.meta?.title as string
  }))
})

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

function handleMenuClick({ key }: { key: string }) {
  router.push(key)
}

function handleMobileMenuClick({ key }: { key: string }) {
  mobileDrawerOpen.value = false
  router.push(key)
}

function openClientPortal() {
  const url = import.meta.env.VITE_PORTAL_URL || 'https://lovelounge-web.pages.dev'
  window.open(url, '_blank', 'noopener,noreferrer')
}

function handleLogout() {
  Modal.confirm({
    title: '退出登录',
    content: '确定要退出当前策展工作台会话吗？',
    okText: '确定退出',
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
  position: relative;
  min-height: 100vh;
  background: $bg-pure-black;
}

.atelier-ambient {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 0;
  overflow: hidden;

  .orb {
    position: absolute;
    border-radius: 50%;
    filter: blur(130px);
    opacity: 0.14;
  }

  .orb-rose {
    width: 560px;
    height: 560px;
    top: -180px;
    right: -120px;
    background: radial-gradient(circle, $primary-color 0%, transparent 70%);
  }

  .orb-champagne {
    width: 500px;
    height: 500px;
    bottom: -180px;
    left: 220px;
    background: radial-gradient(circle, $accent-color 0%, transparent 70%);
    opacity: 0.1;
  }
}

.layout-sider {
  position: fixed;
  left: 0;
  top: 0;
  bottom: 0;
  z-index: $z-fixed;
  display: flex;
  flex-direction: column;
  background: #0e0c17 !important;
  border-right: 1px solid rgba($accent-color, 0.14);

  :deep(.ant-layout-sider-children) {
    display: flex;
    flex-direction: column;
    height: 100%;
  }
}

.logo {
  display: flex;
  align-items: center;
  gap: 12px;
  height: 76px;
  padding: 0 20px;
  border-bottom: 1px solid rgba($accent-color, 0.12);

  &.collapsed {
    justify-content: center;
    padding: 0 12px;
  }

  .logo-icon {
    width: 38px;
    height: 38px;
    border-radius: 11px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: linear-gradient(135deg, rgba($primary-color, 0.2), rgba($accent-color, 0.16));
    border: 1px solid rgba($accent-color, 0.3);
    flex-shrink: 0;

    img {
      width: 22px;
      height: 22px;
    }
  }

  .logo-text {
    display: flex;
    flex-direction: column;
    line-height: 1.15;
    min-width: 0;

    h1 {
      font-family: $font-display-en;
      font-size: 21px;
      font-weight: 600;
      color: $text-primary;
      margin: 0;
      letter-spacing: 0.5px;
    }

    span {
      font-size: 10px;
      letter-spacing: 2px;
      color: rgba($accent-color, 0.8);
      margin-top: 2px;
    }
  }
}

.sider-nav-wrap {
  flex: 1;
  overflow-y: auto;
  padding: 14px 0;
}

.menu-item-content {
  display: flex;
  align-items: center;
  gap: 11px;

  .menu-icon {
    font-size: 16px;
  }

  .menu-text {
    font-size: 13.5px;
  }
}

.sider-footer {
  padding: 14px 18px 18px;
  border-top: 1px solid rgba($accent-color, 0.1);

  .edge-pill {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 12px;
    border-radius: 10px;
    background: rgba($accent-color, 0.06);
    border: 1px solid rgba($accent-color, 0.14);
    font-size: 11.5px;
    color: rgba($text-secondary, 0.92);

    .edge-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: $success-color;
      box-shadow: 0 0 8px $success-color;
    }
  }
}

.main-layout {
  position: relative;
  z-index: 1;
  margin-left: $sider-width;
  min-height: 100vh;
  transition: margin-left $transition-normal;

  &.collapsed {
    margin-left: $sider-collapsed-width;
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
  padding: 0 28px;
  background: rgba(14, 12, 23, 0.84) !important;
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border-bottom: 1px solid rgba($accent-color, 0.14);
}

.header-left {
  display: flex;
  align-items: center;
  gap: 14px;

  .trigger {
    width: 36px;
    height: 36px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 16px;
    cursor: pointer;
    border-radius: 10px;
    border: 1px solid rgba($accent-color, 0.16);
    background: rgba(255, 255, 255, 0.02);
    color: $text-secondary;
    transition: all $transition-fast;

    &:hover {
      border-color: rgba($accent-color, 0.45);
      color: $accent-color;
      background: rgba($accent-color, 0.08);
    }
  }

  .mobile-trigger {
    display: none;
  }
}

.header-right {
  display: flex;
  align-items: center;
  gap: 14px;

  .portal-shortcut {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    height: 36px;
    padding: 0 14px;
    border-radius: 999px;
    border: 1px solid rgba($accent-color, 0.28);
    background: rgba($accent-color, 0.08);
    color: $accent-color;
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
    transition: all $transition-fast;

    .ext-arrow {
      font-size: 12px;
      opacity: 0.85;
    }

    &:hover {
      background: rgba($accent-color, 0.16);
      border-color: rgba($accent-color, 0.58);
      color: $text-primary;
    }
  }

  .user-info {
    display: flex;
    align-items: center;
    gap: 10px;
    cursor: pointer;
    padding: 5px 12px 5px 6px;
    border-radius: 999px;
    border: 1px solid rgba($accent-color, 0.14);
    background: rgba(255, 255, 255, 0.025);
    transition: all $transition-fast;

    &:hover {
      border-color: rgba($accent-color, 0.36);
      background: rgba($accent-color, 0.07);
    }

    .user-avatar {
      font-weight: 600;
      border: 1px solid rgba($accent-color, 0.35);
    }

    .user-meta {
      display: flex;
      flex-direction: column;
      line-height: 1.2;

      .username {
        max-width: 110px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-size: 13px;
        font-weight: 600;
        color: $text-primary;
      }

      .user-role {
        font-size: 10.5px;
        color: $text-muted;
      }
    }

    .dropdown-arrow {
      font-size: 11px;
      color: $text-muted;
    }
  }
}

.layout-content {
  padding: 24px 28px 40px;
  min-height: calc(100vh - #{$header-height});
}

.page-view {
  max-width: 1440px;
  margin: 0 auto;
  animation: fadeIn 0.32s ease-out;
}

.page-enter-active,
.page-leave-active {
  transition: opacity 0.22s ease, transform 0.22s ease;
}

.page-enter-from {
  opacity: 0;
  transform: translateY(6px);
}

.page-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.18s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

@media (max-width: 992px) {
  .desktop-sider {
    display: none;
  }

  .main-layout,
  .main-layout.collapsed {
    margin-left: 0;
  }

  .header-left {
    .desktop-trigger {
      display: none;
    }
    .mobile-trigger {
      display: inline-flex;
    }
  }

  .layout-header {
    padding: 0 16px;
  }

  .layout-content {
    padding: 18px 16px 32px;
  }

  .header-right .user-meta {
    display: none;
  }
}
</style>
