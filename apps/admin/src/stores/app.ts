import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useAppStore = defineStore('app', () => {
    // 侧边栏折叠状态
    const collapsed = ref(false)

    // 切换侧边栏
    function toggleCollapsed() {
        collapsed.value = !collapsed.value
    }

    // 设置侧边栏状态
    function setCollapsed(value: boolean) {
        collapsed.value = value
    }

    return {
        collapsed,
        toggleCollapsed,
        setCollapsed
    }
})
