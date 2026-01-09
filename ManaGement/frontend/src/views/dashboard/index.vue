<template>
  <div class="dashboard">
    <!-- 欢迎横幅 -->
    <div class="welcome-banner">
      <div class="banner-content">
        <div class="greeting">
          <h2>{{ greeting }}，{{ userStore.nickname }} 👋</h2>
          <p>今天是 {{ currentDate }}，祝你工作顺利！</p>
        </div>
        <div class="banner-stats">
          <div class="mini-stat">
            <span class="value">{{ stats[0].value }}</span>
            <span class="label">用户</span>
          </div>
          <div class="mini-stat">
            <span class="value">{{ stats[1].value }}</span>
            <span class="label">文章</span>
          </div>
          <div class="mini-stat">
            <span class="value">{{ stats[2].value }}</span>
            <span class="label">今日访问</span>
          </div>
        </div>
      </div>
      <div class="banner-glow"></div>
    </div>

    <!-- 统计卡片 -->
    <div class="stats-grid">
      <div v-for="(stat, index) in stats" :key="stat.title" class="stat-card" :class="`stat-${index}`">
        <div class="stat-icon">
          <component :is="stat.icon" />
        </div>
        <div class="stat-info">
          <div class="stat-value">{{ stat.value }}</div>
          <div class="stat-label">{{ stat.title }}</div>
        </div>
        <div class="stat-trend" :class="stat.trend > 0 ? 'up' : 'down'">
          <ArrowUpOutlined v-if="stat.trend > 0" />
          <ArrowDownOutlined v-else />
          <span>{{ Math.abs(stat.trend) }}%</span>
        </div>
        <div class="stat-glow"></div>
      </div>
    </div>

    <!-- 中间区域 -->
    <div class="main-grid">
      <!-- 快捷入口 -->
      <a-card title="快捷入口" class="quick-card">
        <template #extra>
          <a href="#">更多</a>
        </template>
        <div class="quick-grid">
          <div
            v-for="(item, idx) in quickActions"
            :key="item.title"
            class="quick-item"
            :class="`quick-${idx}`"
            @click="$router.push(item.path)"
          >
            <div class="quick-icon">
              <component :is="item.icon" />
            </div>
            <span>{{ item.title }}</span>
          </div>
        </div>
      </a-card>

      <!-- 最近文章 -->
      <a-card title="最近文章" class="articles-card">
        <template #extra>
          <a href="#" @click.prevent="$router.push('/content/article')">查看全部</a>
        </template>
        <a-list :data-source="recentArticles" :split="false">
          <template #renderItem="{ item }">
            <a-list-item class="article-item">
              <a-list-item-meta>
                <template #avatar>
                  <div class="article-cover">
                    <img :src="item.cover" :alt="item.title" />
                  </div>
                </template>
                <template #title>
                  <span class="article-title">{{ item.title }}</span>
                </template>
                <template #description>
                  <div class="article-meta">
                    <span><EyeOutlined /> {{ item.views }}</span>
                    <span><ClockCircleOutlined /> {{ item.date }}</span>
                  </div>
                </template>
              </a-list-item-meta>
            </a-list-item>
          </template>
        </a-list>
      </a-card>
    </div>

    <!-- 底部区域 -->
    <div class="bottom-grid">
      <!-- 系统信息 -->
      <a-card title="系统信息" class="system-card">
        <a-descriptions :column="2" size="small">
          <a-descriptions-item label="系统版本">v1.0.0</a-descriptions-item>
          <a-descriptions-item label="后端版本">Spring Boot 4.0</a-descriptions-item>
          <a-descriptions-item label="前端框架">Vue 3.5</a-descriptions-item>
          <a-descriptions-item label="UI 组件">Ant Design Vue 4.x</a-descriptions-item>
          <a-descriptions-item label="数据库">MySQL 8.x</a-descriptions-item>
          <a-descriptions-item label="缓存">Redis 7.x</a-descriptions-item>
          <a-descriptions-item label="JDK 版本">Java 25</a-descriptions-item>
          <a-descriptions-item label="设计风格">Dark OLED + Glass</a-descriptions-item>
        </a-descriptions>
      </a-card>

      <!-- 待办事项 -->
      <a-card title="待办事项" class="todo-card">
        <template #extra>
          <a-button type="link" size="small">
            <PlusOutlined /> 添加
          </a-button>
        </template>
        <div class="todo-list">
          <div v-for="todo in todos" :key="todo.id" class="todo-item">
            <a-checkbox v-model:checked="todo.done" />
            <span :class="{ done: todo.done }">{{ todo.text }}</span>
          </div>
        </div>
      </a-card>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import {
  UserOutlined,
  FileTextOutlined,
  EyeOutlined,
  MessageOutlined,
  ReadOutlined,
  AppstoreOutlined,
  TagsOutlined,
  SettingOutlined,
  ArrowUpOutlined,
  ArrowDownOutlined,
  ClockCircleOutlined,
  PlusOutlined
} from '@ant-design/icons-vue'
import { useUserStore } from '@/stores/user'
import dayjs from 'dayjs'

const userStore = useUserStore()

// 问候语
const greeting = computed(() => {
  const hour = new Date().getHours()
  if (hour < 6) return '夜深了'
  if (hour < 12) return '上午好'
  if (hour < 14) return '中午好'
  if (hour < 18) return '下午好'
  return '晚上好'
})

// 当前日期
const currentDate = dayjs().format('YYYY年MM月DD日 dddd')

// 统计数据
const stats = [
  { title: '用户总数', value: '2,856', icon: UserOutlined, trend: 12.5 },
  { title: '文章数量', value: '1,234', icon: FileTextOutlined, trend: 8.2 },
  { title: '今日访问', value: '8,567', icon: EyeOutlined, trend: -2.4 },
  { title: '新消息', value: '128', icon: MessageOutlined, trend: 15.3 }
]

// 快捷入口
const quickActions = [
  { title: '写文章', path: '/content/article', icon: ReadOutlined },
  { title: '分类管理', path: '/content/category', icon: AppstoreOutlined },
  { title: '标签管理', path: '/content/tag', icon: TagsOutlined },
  { title: '系统设置', path: '/system/config', icon: SettingOutlined }
]

// 最近文章
const recentArticles = [
  { id: 1, title: 'Vue 3.5 新特性详解', cover: 'https://picsum.photos/80/60?random=1', views: 1256, date: '2小时前' },
  { id: 2, title: 'Dark Mode OLED 设计趋势', cover: 'https://picsum.photos/80/60?random=2', views: 892, date: '5小时前' },
  { id: 3, title: 'Spring Boot 4.0 升级指南', cover: 'https://picsum.photos/80/60?random=3', views: 654, date: '1天前' },
  { id: 4, title: 'Glassmorphism 实战技巧', cover: 'https://picsum.photos/80/60?random=4', views: 423, date: '2天前' }
]

// 待办事项
const todos = ref([
  { id: 1, text: '完成首页 UI 设计', done: true },
  { id: 2, text: '优化后端 API 性能', done: false },
  { id: 3, text: '编写单元测试', done: false },
  { id: 4, text: '更新项目文档', done: false }
])
</script>

<style lang="scss" scoped>
@use '@/styles/variables' as *;

.dashboard {
  animation: fadeIn 0.5s ease-out;
}

// 欢迎横幅
.welcome-banner {
  position: relative;
  margin-bottom: 24px;
  padding: 32px 40px;
  background: linear-gradient(135deg, rgba($primary-color, 0.2) 0%, rgba($secondary-color, 0.15) 100%);
  border: 1px solid rgba($primary-color, 0.2);
  border-radius: $border-radius-lg;
  overflow: hidden;

  .banner-content {
    position: relative;
    z-index: 2;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .greeting {
    h2 {
      font-size: 28px;
      font-weight: 700;
      color: $text-primary;
      margin: 0 0 8px;
      text-shadow: $text-glow;
    }

    p {
      font-size: 16px;
      color: $text-secondary;
      margin: 0;
    }
  }

  .banner-stats {
    display: flex;
    gap: 40px;
  }

  .mini-stat {
    text-align: center;

    .value {
      display: block;
      font-size: 24px;
      font-weight: 700;
      font-family: $font-heading;
      color: $accent-color;
      text-shadow: 0 0 10px rgba($accent-color, 0.5);
    }

    .label {
      font-size: 12px;
      color: $text-muted;
    }
  }

  .banner-glow {
    position: absolute;
    top: -50%;
    right: -100px;
    width: 400px;
    height: 400px;
    background: radial-gradient(circle, rgba($primary-color, 0.3) 0%, transparent 70%);
    filter: blur(60px);
    pointer-events: none;
  }
}

// 统计卡片网格
.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 20px;
  margin-bottom: 24px;

  @media (max-width: 1200px) {
    grid-template-columns: repeat(2, 1fr);
  }

  @media (max-width: 576px) {
    grid-template-columns: 1fr;
  }
}

.stat-card {
  position: relative;
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 24px;
  background: $glass-bg;
  backdrop-filter: blur(20px);
  border: 1px solid $glass-border;
  border-radius: $border-radius-lg;
  overflow: hidden;
  transition: all $transition-normal;
  cursor: pointer;

  &:hover {
    background: $glass-bg-hover;
    transform: translateY(-4px);
  }

  &.stat-0 {
    --accent: #{$primary-color};
    &:hover { box-shadow: 0 0 30px rgba($primary-color, 0.3); }
  }
  &.stat-1 {
    --accent: #{$secondary-color};
    &:hover { box-shadow: 0 0 30px rgba($secondary-color, 0.3); }
  }
  &.stat-2 {
    --accent: #{$accent-color};
    &:hover { box-shadow: 0 0 30px rgba($accent-color, 0.3); }
  }
  &.stat-3 {
    --accent: #{$success-color};
    &:hover { box-shadow: 0 0 30px rgba($success-color, 0.3); }
  }

  .stat-icon {
    width: 56px;
    height: 56px;
    border-radius: 16px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--accent);
    font-size: 26px;
    background: rgba(255, 255, 255, 0.05);
    border: 1px solid rgba(255, 255, 255, 0.1);
    flex-shrink: 0;
  }

  .stat-info {
    flex: 1;

    .stat-value {
      font-size: 28px;
      font-weight: 700;
      font-family: $font-heading;
      color: $text-primary;
      line-height: 1.2;
    }

    .stat-label {
      font-size: 14px;
      color: $text-secondary;
      margin-top: 4px;
    }
  }

  .stat-trend {
    display: flex;
    align-items: center;
    gap: 4px;
    font-size: 14px;
    font-weight: 500;
    padding: 4px 10px;
    border-radius: 20px;

    &.up {
      color: $success-color;
      background: rgba($success-color, 0.15);
    }

    &.down {
      color: $error-color;
      background: rgba($error-color, 0.15);
    }
  }

  .stat-glow {
    position: absolute;
    top: -50%;
    right: -50px;
    width: 150px;
    height: 150px;
    background: radial-gradient(circle, var(--accent) 0%, transparent 70%);
    opacity: 0.15;
    filter: blur(40px);
    pointer-events: none;
  }
}

// 中间网格
.main-grid {
  display: grid;
  grid-template-columns: 400px 1fr;
  gap: 24px;
  margin-bottom: 24px;

  @media (max-width: 992px) {
    grid-template-columns: 1fr;
  }
}

// 快捷入口
.quick-card {
  .quick-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 16px;
  }

  .quick-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 20px;
    background: rgba(255, 255, 255, 0.03);
    border: 1px solid $glass-border;
    border-radius: 16px;
    cursor: pointer;
    transition: all $transition-normal;

    &.quick-0 { --accent: #{$primary-color}; }
    &.quick-1 { --accent: #{$secondary-color}; }
    &.quick-2 { --accent: #{$accent-color}; }
    &.quick-3 { --accent: #{$success-color}; }

    &:hover {
      background: rgba(255, 255, 255, 0.06);
      border-color: var(--accent);
      transform: translateY(-2px);
      box-shadow: 0 0 20px rgba(255, 255, 255, 0.05), $glow-primary;
    }

    .quick-icon {
      width: 52px;
      height: 52px;
      border-radius: 14px;
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--accent);
      font-size: 24px;
      background: rgba(255, 255, 255, 0.05);
      margin-bottom: 12px;
    }

    span {
      font-size: 14px;
      font-weight: 500;
      color: $text-primary;
    }
  }
}

// 文章列表
.articles-card {
  .article-item {
    padding: 12px 0;
    border-bottom: 1px solid rgba(255, 255, 255, 0.05);

    &:last-child {
      border-bottom: none;
    }
  }

  .article-cover {
    width: 72px;
    height: 54px;
    border-radius: 8px;
    overflow: hidden;
    border: 1px solid $glass-border;

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  }

  .article-title {
    font-weight: 500;
    color: $text-primary;
  }

  .article-meta {
    display: flex;
    gap: 16px;
    font-size: 12px;
    color: $text-muted;

    span {
      display: flex;
      align-items: center;
      gap: 4px;
    }
  }
}

// 底部网格
.bottom-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px;

  @media (max-width: 768px) {
    grid-template-columns: 1fr;
  }
}

// 待办事项
.todo-card {
  .todo-list {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .todo-item {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 16px;
    background: rgba(255, 255, 255, 0.03);
    border: 1px solid rgba(255, 255, 255, 0.05);
    border-radius: 10px;
    transition: all $transition-fast;

    &:hover {
      background: rgba(255, 255, 255, 0.05);
      border-color: rgba(255, 255, 255, 0.1);
    }

    span {
      flex: 1;
      font-size: 14px;
      color: $text-primary;
      transition: all $transition-fast;

      &.done {
        text-decoration: line-through;
        color: $text-muted;
      }
    }
  }
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>
