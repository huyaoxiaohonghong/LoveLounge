<template>
  <a-config-provider 
    :locale="zhCN"
    :theme="{
      algorithm: theme.darkAlgorithm,
      token: {
        colorPrimary: '#6366F1',
        colorBgContainer: 'rgba(255, 255, 255, 0.05)',
        colorBorder: 'rgba(255, 255, 255, 0.1)'
      }
    }"
  >
    <router-view />
  </a-config-provider>
</template>

<script setup lang="ts">
import zhCN from 'ant-design-vue/es/locale/zh_CN'
import dayjs from 'dayjs'
import 'dayjs/locale/zh-cn'
import { theme } from 'ant-design-vue'

dayjs.locale('zh-cn')
</script>

<style>
#app {
  width: 100%;
  height: 100%;
}
</style>
