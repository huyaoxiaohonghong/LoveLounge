<template>
  <a-config-provider :locale="zhCN" :theme="antdTheme">
    <TurnstileGate @verified="gatePassed = true" />
    <router-view v-if="gatePassed" />
  </a-config-provider>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import zhCN from 'ant-design-vue/es/locale/zh_CN'
import dayjs from 'dayjs'
import 'dayjs/locale/zh-cn'
import { theme } from 'ant-design-vue'
import { useAppStore } from '@/stores/app'
import TurnstileGate from '@/components/TurnstileGate.vue'

dayjs.locale('zh-cn')

const appStore = useAppStore()
const gatePassed = ref(false)

const antdTheme = computed(() => ({
  algorithm: appStore.compactMode ? [theme.darkAlgorithm, theme.compactAlgorithm] : theme.darkAlgorithm,
  token: {
    colorPrimary: appStore.primaryColor || '#D8B27C',
    colorInfo: '#6AA6C8',
    colorSuccess: '#34D399',
    colorWarning: '#E88A58',
    colorError: '#CF6666',
    colorBgBase: '#0C0B0A',
    colorBgLayout: '#0C0B0A',
    colorBgContainer: '#141210',
    colorBgElevated: '#1C1916',
    colorBorder: '#27231E',
    colorBorderSecondary: '#211D19',
    colorText: '#F4EDE3',
    colorTextSecondary: '#B3A89A',
    colorTextTertiary: '#7A7066',
    borderRadius: 10,
    fontFamily: `-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Segoe UI', system-ui, sans-serif`
  },
  components: {
    Card: {
      colorBgContainer: '#141210',
      colorBorderSecondary: '#27231E'
    },
    Table: {
      colorBgContainer: 'transparent',
      headerBg: '#1C1916',
      headerColor: '#D8B27C',
      rowHoverBg: 'rgba(216, 178, 124, 0.06)',
      borderColor: '#27231E'
    },
    Modal: {
      contentBg: '#141210',
      headerBg: '#141210'
    },
    Menu: {
      darkItemBg: 'transparent',
      darkSubMenuItemBg: 'transparent',
      darkItemSelectedBg: '#1C1916',
      darkItemSelectedColor: '#D8B27C',
      darkItemColor: '#B3A89A',
      darkItemHoverColor: '#F4EDE3',
      darkItemHoverBg: 'rgba(28, 25, 22, 0.65)'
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
