<template>
  <a-config-provider :locale="zhCN" :theme="antdTheme">
    <router-view />
  </a-config-provider>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import zhCN from 'ant-design-vue/es/locale/zh_CN'
import dayjs from 'dayjs'
import 'dayjs/locale/zh-cn'
import { theme } from 'ant-design-vue'
import { useAppStore } from '@/stores/app'

dayjs.locale('zh-cn')

const appStore = useAppStore()

const antdTheme = computed(() => ({
  algorithm: appStore.compactMode ? [theme.darkAlgorithm, theme.compactAlgorithm] : theme.darkAlgorithm,
  token: {
    colorPrimary: appStore.primaryColor || '#E86A92',
    colorInfo: '#E6B87D',
    colorSuccess: '#34D399',
    colorWarning: '#F5B971',
    colorError: '#F87171',
    colorBgBase: '#09080F',
    colorBgLayout: '#09080F',
    colorBgContainer: '#13111E',
    colorBgElevated: '#1A1728',
    colorBorder: 'rgba(230, 184, 125, 0.16)',
    colorBorderSecondary: 'rgba(230, 184, 125, 0.1)',
    colorText: '#F5EFE6',
    colorTextSecondary: '#A69EB5',
    colorTextTertiary: '#736B84',
    borderRadius: 10,
    fontFamily: `'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Microsoft YaHei', sans-serif`
  },
  components: {
    Card: {
      colorBgContainer: '#13111E',
      colorBorderSecondary: 'rgba(230, 184, 125, 0.14)'
    },
    Table: {
      colorBgContainer: 'transparent',
      headerBg: 'rgba(230, 184, 125, 0.05)',
      headerColor: '#E6B87D',
      rowHoverBg: 'rgba(232, 106, 146, 0.06)',
      borderColor: 'rgba(230, 184, 125, 0.1)'
    },
    Modal: {
      contentBg: '#161322',
      headerBg: '#161322'
    },
    Menu: {
      darkItemBg: 'transparent',
      darkSubMenuItemBg: 'transparent',
      darkItemSelectedBg: 'rgba(232, 106, 146, 0.14)',
      darkItemSelectedColor: '#F5EFE6',
      darkItemColor: '#A69EB5',
      darkItemHoverColor: '#F5EFE6',
      darkItemHoverBg: 'rgba(230, 184, 125, 0.07)'
    }
  }
}))
</script>

<style>
#app {
  width: 100%;
  min-height: 100%;
}

.reduced-motion *,
.reduced-motion *::before,
.reduced-motion *::after {
  animation-duration: 0.01ms !important;
  animation-iteration-count: 1 !important;
  transition-duration: 0.01ms !important;
}
</style>
