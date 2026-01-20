<template>
  <div class="dashboard-galaxy">
    <!-- Header Section -->
    <div class="galaxy-header">
        <div class="title-section">
          <h1 class="main-title">
            <span class="title-icon">💕</span>
            恋与酒歌
          </h1>
          <p class="subtitle">欢迎来到 LoveLonge 管理系统</p>
        </div>
      <div class="header-glow"></div>
    </div>

    <!-- 3D Galaxy View -->
    <div class="galaxy-container">
      <ArticleGalaxy 
        :articles="galaxyItems" 
        @select="handleItemSelect"
      />
    </div>



    <!-- Item Detail Modal -->
    <a-modal
      v-model:open="modalVisible"
      :title="selectedItem?.title"
      width="600px"
      :footer="null"
      class="item-modal"
    >
      <div v-if="selectedItem" class="modal-content">
        <div class="modal-meta">
          <a-tag :color="selectedItem.color">{{ selectedItem.categoryName }}</a-tag>
          <span class="meta-item"><EyeOutlined /> {{ selectedItem.views }} 次浏览</span>
        </div>
        <p class="modal-summary">{{ selectedItem.summary || '欢迎探索 LoveLonge 管理系统' }}</p>
      </div>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { EyeOutlined } from '@ant-design/icons-vue'
import ArticleGalaxy from '@/components/galaxy/ArticleGalaxy.vue'

interface GalaxyItem {
  id: number
  title: string
  summary?: string
  categoryId: number
  categoryName: string
  views: number
  likes: number
  color?: string
}

// Data
const galaxyItems = ref<GalaxyItem[]>([
  { id: 1, title: '文件管理', summary: '管理存储在云端的文件', categoryId: 1, categoryName: '系统', views: 100, likes: 50, color: '#1890ff' },
  { id: 2, title: '恋爱卡片', summary: '创建浪漫的恋爱卡片', categoryId: 2, categoryName: '内容', views: 200, likes: 100, color: '#ff6b9d' },
  { id: 3, title: '酒馆管理', summary: '管理鸡尾酒配方', categoryId: 3, categoryName: '业务', views: 150, likes: 80, color: '#52c41a' },
  { id: 4, title: 'AI 配置', summary: '配置 AI 接口', categoryId: 1, categoryName: '系统', views: 80, likes: 40, color: '#722ed1' },
])

const selectedItem = ref<GalaxyItem | null>(null)
const modalVisible = ref(false)

// Handlers
const handleItemSelect = (item: GalaxyItem) => {
  selectedItem.value = item
  modalVisible.value = true
}
</script>

<style lang="scss" scoped>
@use '@/styles/variables' as *;

.dashboard-galaxy {
  min-height: 100vh;
  padding-bottom: 40px;
}

// Header
.galaxy-header {
  position: relative;
  padding: 32px 40px;
  margin-bottom: 24px;
  background: linear-gradient(135deg, rgba($primary-color, 0.15) 0%, rgba($secondary-color, 0.1) 100%);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 16px;
  overflow: hidden;

  .header-content {
    position: relative;
    z-index: 2;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .title-section {
    .main-title {
      display: flex;
      align-items: center;
      gap: 12px;
      font-size: 32px;
      font-weight: 700;
      color: #fff;
      margin: 0 0 8px;
      text-shadow: 0 0 20px rgba($primary-color, 0.5);

      .title-icon {
        font-size: 36px;
      }
    }

    .subtitle {
      font-size: 16px;
      color: rgba(255, 255, 255, 0.6);
      margin: 0;
    }
  }



  .header-glow {
    position: absolute;
    top: -50%;
    right: -100px;
    width: 400px;
    height: 400px;
    background: radial-gradient(circle, rgba($secondary-color, 0.3) 0%, transparent 70%);
    filter: blur(80px);
    pointer-events: none;
  }
}

// Galaxy container
.galaxy-container {
  margin-bottom: 24px;
  border-radius: 16px;
  overflow: hidden;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.4);
}



// Modal
.modal-content {
  .modal-meta {
    display: flex;
    align-items: center;
    gap: 16px;
    margin-bottom: 16px;

    .meta-item {
      display: flex;
      align-items: center;
      gap: 4px;
      font-size: 13px;
      color: rgba(255, 255, 255, 0.6);
    }
  }

  .modal-summary {
    font-size: 14px;
    line-height: 1.8;
    color: rgba(255, 255, 255, 0.8);
    margin-bottom: 24px;
  }
}
</style>
