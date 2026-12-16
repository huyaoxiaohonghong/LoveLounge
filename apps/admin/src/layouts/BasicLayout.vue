<template>
  <a-layout class="basic-layout">
    <!-- Subtle Atelier Ambient Backdrop -->
    <div class="atelier-ambient" aria-hidden="true">
      <div class="orb orb-rose"></div>
      <div class="orb orb-champagne"></div>
    </div>

    <!-- Desktop Sidebar (Synced from Stitch Admin Atelier) -->
    <a-layout-sider
      v-model:collapsed="appStore.collapsed"
      :width="256"
      :collapsed-width="78"
      :trigger="null"
      collapsible
      class="layout-sider desktop-sider"
    >
      <div class="logo" :class="{ collapsed: appStore.collapsed }">
        <div class="logo-icon">
          <img src="@/assets/logo.png" alt="logo" />
        </div>
        <transition name="fade">
          <div v-show="!appStore.collapsed" class="logo-text">
            <h1>LoveLounge</h1>
            <span>STARLIT ATELIER</span>
          </div>
        </transition>
        <span v-show="!appStore.collapsed" class="version-pill">v2.4</span>
      </div>

      <div class="sider-nav-wrap">
        <div v-show="!appStore.collapsed" class="sider-section-label">策展管理后台</div>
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
                  <AtelierIcon :name="menu.meta?.icon" :size="24" class="menu-icon" />
                  <span class="menu-text">{{ menu.meta?.title }}</span>
                </span>
              </template>
              <a-menu-item v-for="child in menu.children" :key="child.fullPath">
                <span class="menu-item-content">
                  <AtelierIcon :name="child.meta?.icon" :size="22" class="menu-icon" />
                  <span class="menu-text">{{ child.meta?.title }}</span>
                </span>
              </a-menu-item>
            </a-sub-menu>
            <a-menu-item v-else :key="menu.fullPath">
              <span class="menu-item-content">
                <AtelierIcon :name="menu.meta?.icon" :size="24" class="menu-icon" />
                <span class="menu-text">{{ menu.meta?.title }}</span>
              </span>
            </a-menu-item>
          </template>
        </a-menu>
      </div>

      <div v-show="!appStore.collapsed" class="sider-footer">
        <div class="edge-pill">
          <div class="edge-row">
            <span class="edge-left">
              <span class="edge-dot"></span>
              <span>LoveLounge Atelier</span>
            </span>
            <span class="edge-live">Online</span>
          </div>
          <span class="edge-sub">星河策展 · 实时同步</span>
        </div>
      </div>
    </a-layout-sider>

    <!-- Mobile Navigation Drawer -->
    <a-drawer
      v-model:open="mobileDrawerOpen"
      placement="left"
      :width="256"
      :closable="false"
      :body-style="{ padding: 0, background: '#141210' }"
      class="mobile-sider-drawer"
    >
      <div class="logo">
        <div class="logo-icon">
          <img src="@/assets/logo.png" alt="logo" />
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
                <AtelierIcon :name="menu.meta?.icon" :size="24" class="menu-icon" />
                <span class="menu-text">{{ menu.meta?.title }}</span>
              </span>
            </template>
            <a-menu-item v-for="child in menu.children" :key="child.fullPath">
              <span class="menu-item-content">
                <AtelierIcon :name="child.meta?.icon" :size="22" class="menu-icon" />
                <span class="menu-text">{{ child.meta?.title }}</span>
              </span>
            </a-menu-item>
          </a-sub-menu>
          <a-menu-item v-else :key="menu.fullPath">
            <span class="menu-item-content">
              <AtelierIcon :name="menu.meta?.icon" :size="24" class="menu-icon" />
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
            <MicroIcon v-if="appStore.collapsed" name="menu-unfold" :size="16" />
            <MicroIcon v-else name="menu-fold" :size="16" />
          </button>
          <button type="button" class="trigger mobile-trigger" @click="mobileDrawerOpen = true">
            <MicroIcon name="menu" :size="16" />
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
              <AtelierIcon name="galaxy" :size="18" />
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
              <MicroIcon name="chevron-down" :size="13" class="dropdown-arrow" />
            </div>
            <template #overlay>
              <a-menu class="user-dropdown">
                <a-menu-item key="profile" @click="router.push('/profile')">
                  <span style="display: inline-flex; align-items: center; gap: 8px">
                    <AtelierIcon name="user" :size="18" />
                    <span>个人中心</span>
                  </span>
                </a-menu-item>
                <a-menu-item key="settings" @click="router.push('/settings')">
                  <span style="display: inline-flex; align-items: center; gap: 8px">
                    <AtelierIcon name="settings" :size="18" />
                    <span>账号设置</span>
                  </span>
                </a-menu-item>
                <a-menu-divider />
                <a-menu-item key="logout" @click="handleLogout">
                  <span style="display: inline-flex; align-items: center; gap: 8px">
                    <MicroIcon name="logout" :size="15" />
                    <span>退出登录</span>
                  </span>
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
import { Modal } from 'ant-design-vue'
import { useUserStore, useAppStore } from '@/stores'
import { asyncRoutes } from '@/router'
import { resolveAssetUrl } from '@/utils/request'
import AtelierIcon from '@/components/AtelierIcon.vue'
import MicroIcon from '@/components/MicroIcon.vue'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()
const appStore = useAppStore()
const mobileDrawerOpen = ref(false)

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
  const url = import.meta.env.VITE_PORTAL_URL || 'https://chengduxiaotiantian.cyou'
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
    filter: blur(140px);
    opacity: 0.08;
  }

  .orb-rose {
    width: 520px;
    height: 520px;
    top: -180px;
    right: -120px;
    background: radial-gradient(circle, $primary-color 0%, transparent 72%);
  }

  .orb-champagne {
    width: 460px;
    height: 460px;
    bottom: -180px;
    left: 240px;
    background: radial-gradient(circle, $secondary-color 0%, transparent 72%);
    opacity: 0.05;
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
  background: $bg-dark-2 !important;
  border-right: 1px solid $border-color;

  :deep(.ant-layout-sider-children) {
    display: flex;
    flex-direction: column;
    height: 100%;
  }
}

.logo {
  display: flex;
  align-items: center;
  gap: 11px;
  height: 64px;
  padding: 0 18px;
  border-bottom: 1px solid $border-color;

  &.collapsed {
    justify-content: center;
    padding: 0 12px;
  }

  .logo-icon {
    width: 34px;
    height: 34px;
    border-radius: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: $bg-dark-3;
    border: 1px solid rgba($primary-color, 0.28);
    flex-shrink: 0;
    overflow: hidden;

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
  }

  .logo-text {
    display: flex;
    flex-direction: column;
    line-height: 1.15;
    min-width: 0;
    flex: 1;

    h1 {
      font-family: $font-display-en;
      font-size: 16px;
      font-weight: 600;
      color: $text-primary;
      margin: 0;
      letter-spacing: 0.5px;
    }

    span {
      font-family: $font-mono;
      font-size: 9px;
      letter-spacing: 0.22em;
      color: $primary-color;
      margin-top: 2px;
    }
  }

  .version-pill {
    font-family: $font-mono;
    font-size: 10px;
    color: $text-muted;
    padding: 2px 6px;
    border-radius: 4px;
    background: $bg-dark-3;
    border: 1px solid $border-color;
  }
}

.sider-nav-wrap {
  flex: 1;
  overflow-y: auto;
  padding: 18px 0 14px;

  :deep(.ant-menu-inline-collapsed) {
    .menu-item-content {
      justify-content: center;
      gap: 0;
    }

    .menu-text {
      display: none;
    }

    > .ant-menu-item,
    > .ant-menu-submenu > .ant-menu-submenu-title {
      padding-inline: 0 !important;
      display: flex;
      align-items: center;
      justify-content: center;
    }
  }
}

.sider-section-label {
  padding: 0 20px 10px;
  font-family: $font-mono;
  font-size: 10px;
  letter-spacing: 0.16em;
  color: $text-muted;
}

.menu-item-content {
  display: flex;
  align-items: center;
  gap: 11px;

  .menu-icon {
    font-size: 15px;
  }

  .menu-text {
    font-size: 13px;
  }
}

.sider-footer {
  padding: 12px 14px 16px;
  border-top: 1px solid $border-color;

  .edge-pill {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 11px 13px;
    border-radius: 8px;
    background: rgba(28, 25, 22, 0.72);
    border: 1px solid $border-color;

    .edge-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-family: $font-mono;
      font-size: 11px;
    }

    .edge-left {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      color: $text-secondary;
    }

    .edge-live {
      font-size: 10px;
      color: $primary-color;
    }

    .edge-sub {
      font-family: $font-mono;
      font-size: 10px;
      color: $text-muted;
    }

    .edge-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: $success-color;
      box-shadow: 0 0 8px rgba($success-color, 0.7);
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
  background: rgba(12, 11, 10, 0.86) !important;
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
  border-bottom: 1px solid $border-color;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 14px;

  .trigger {
    width: 34px;
    height: 34px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 15px;
    cursor: pointer;
    border-radius: 6px;
    border: 1px solid $border-color;
    background: transparent;
    color: $text-muted;
    transition: all $transition-fast;

    &:hover {
      border-color: rgba($primary-color, 0.45);
      color: $text-primary;
      background: $bg-dark-3;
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
    height: 34px;
    padding: 0 13px;
    border-radius: 6px;
    border: 1px solid $border-color;
    background: $bg-dark-3;
    color: $primary-color;
    font-family: $font-mono;
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;
    transition: all $transition-fast;

    .ext-arrow {
      font-size: 11px;
      opacity: 0.85;
    }

    &:hover {
      background: $bg-dark-4;
      border-color: rgba($primary-color, 0.5);
      color: $text-primary;
    }
  }

  .user-info {
    display: flex;
    align-items: center;
    gap: 10px;
    cursor: pointer;
    padding: 4px 10px 4px 6px;
    border-radius: 8px;
    border: 1px solid transparent;
    background: transparent;
    transition: all $transition-fast;

    &:hover {
      border-color: $border-color;
      background: $bg-dark-3;
    }

    .user-avatar {
      font-weight: 600;
      background: $primary-color;
      color: $on-primary;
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
        font-size: 12.5px;
        font-weight: 600;
        color: $text-primary;
      }

      .user-role {
        font-family: $font-mono;
        font-size: 10px;
        color: $primary-color;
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
