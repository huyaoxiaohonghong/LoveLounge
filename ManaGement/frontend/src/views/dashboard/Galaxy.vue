<template>
  <div class="dashboard-galaxy">
    <!-- Header Section -->
    <div class="galaxy-header">
      <div class="header-content">
        <div class="title-section">
          <h1 class="main-title">
            <span class="title-icon">💕</span>
            恋与酒歌
          </h1>
          <p class="subtitle">探索 {{ articles.length }} 个浪漫故事组成的爱情宇宙</p>
        </div>
        <div class="header-stats">
          <div class="header-stat">
            <span class="value">{{ totalViews.toLocaleString() }}</span>
            <span class="label">总浏览量</span>
          </div>
          <div class="header-stat">
            <span class="value">{{ totalLikes.toLocaleString() }}</span>
            <span class="label">总点赞</span>
          </div>
          <div class="header-stat">
            <span class="value">{{ categories.length }}</span>
            <span class="label">分类数</span>
          </div>
        </div>
      </div>
      <div class="header-glow"></div>
    </div>

    <!-- 3D Galaxy View -->
    <div class="galaxy-container">
      <ArticleGalaxy 
        :articles="articles" 
        @select="handleArticleSelect"
      />
    </div>

    <!-- Category Legend -->
    <div class="legend-section">
      <h3 class="legend-title">分类图例</h3>
      <div class="legend-items">
        <div 
          v-for="cat in categories" 
          :key="cat.id" 
          class="legend-item"
          @click="filterByCategory(cat.id)"
        >
          <span class="legend-color" :style="{ background: getCategoryColor(cat.id) }"></span>
          <span class="legend-name">{{ cat.name }}</span>
          <span class="legend-count">{{ getCategoryCount(cat.id) }}</span>
        </div>
      </div>
    </div>

    <!-- Article Detail Modal -->
    <a-modal
      v-model:open="modalVisible"
      :title="selectedArticle?.title"
      width="600px"
      :footer="null"
      class="article-modal"
    >
      <div v-if="selectedArticle" class="modal-content">
        <div class="modal-meta">
          <a-tag :color="selectedArticle.color">{{ selectedArticle.categoryName }}</a-tag>
          <span class="meta-item"><EyeOutlined /> {{ selectedArticle.views }} 次浏览</span>
          <span class="meta-item"><LikeOutlined /> {{ selectedArticle.likes }} 次点赞</span>
        </div>
        <p class="modal-summary">{{ selectedArticle.summary || '暂无摘要' }}</p>
        <div class="modal-actions">
          <a-button type="primary" @click="goToArticle(selectedArticle.id)">
            查看详情
          </a-button>
          <a-button @click="goToEdit(selectedArticle.id)">
            编辑文章
          </a-button>
        </div>
      </div>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import { EyeOutlined, LikeOutlined } from '@ant-design/icons-vue'
import ArticleGalaxy from '@/components/galaxy/ArticleGalaxy.vue'
import { getArticleList } from '@/api/article'
import { getCategoryList } from '@/api/category'

interface Article {
  id: number
  title: string
  summary?: string
  categoryId: number
  categoryName: string
  views: number
  likes: number
  color?: string
}

interface Category {
  id: number
  name: string
}

const router = useRouter()

// Data
const articles = ref<Article[]>([])
const categories = ref<Category[]>([])
const selectedArticle = ref<Article | null>(null)
const modalVisible = ref(false)
const loading = ref(true)

// Computed
const totalViews = computed(() => articles.value.reduce((sum, a) => sum + (a.views || 0), 0))
const totalLikes = computed(() => articles.value.reduce((sum, a) => sum + (a.likes || 0), 0))

// Category colors
const categoryColors: Record<number, string> = {
  1: '#ff6b9d',
  2: '#4ecdc4',
  3: '#ffe66d',
  4: '#95e1d3',
  5: '#a29bfe',
  6: '#fd79a8',
  7: '#00cec9',
  8: '#fab1a0',
}

const getCategoryColor = (categoryId: number): string => {
  return categoryColors[categoryId % 8 + 1] || '#ffffff'
}

const getCategoryCount = (categoryId: number): number => {
  return articles.value.filter(a => a.categoryId === categoryId).length
}

// Fetch data
const fetchArticles = async () => {
  try {
    loading.value = true
    const res = await getArticleList({ current: 1, size: 100 })
    // 处理返回数据 - res 是 ApiResponse<PageResult<CmsArticle>>，需要通过 .data 访问
    const pageResult = (res as any).data || res
    const records = pageResult?.records || []
    articles.value = records.map((article: any) => ({
      id: article.id,
      title: article.title,
      summary: article.summary || '',
      categoryId: article.categoryId || 0,
      categoryName: article.categoryName || '未分类',
      views: article.viewCount || article.views || 0,
      likes: article.likes || 0
    }))
    
    if (articles.value.length === 0) {
      message.info('暂无文章数据，请先创建文章')
    }
  } catch (err: any) {
    console.error('Failed to fetch articles', err)
    message.error('获取文章数据失败: ' + (err.message || '未知错误'))
    articles.value = []
  } finally {
    loading.value = false
  }
}

const fetchCategories = async () => {
  try {
    const res = await getCategoryList()
    // 处理返回数据 - res 是 ApiResponse<CmsCategory[]>，需要通过 .data 访问
    const data = (res as any).data || res
    
    // 扁平化分类树
    const flattenCategories = (items: any[]): Category[] => {
      const result: Category[] = []
      const traverse = (list: any[]) => {
        for (const item of list) {
          result.push({ id: item.id, name: item.name })
          if (item.children && item.children.length > 0) {
            traverse(item.children)
          }
        }
      }
      traverse(items)
      return result
    }
    
    if (Array.isArray(data)) {
      categories.value = flattenCategories(data)
    } else {
      categories.value = []
    }
  } catch (err: any) {
    console.error('Failed to fetch categories', err)
    categories.value = []
  }
}

// Handlers
const handleArticleSelect = (article: Article) => {
  selectedArticle.value = article
  modalVisible.value = true
}

const filterByCategory = (categoryId: number) => {
  message.info(`筛选分类: ${categories.value.find(c => c.id === categoryId)?.name}`)
  // TODO: Implement category filter
}

const goToArticle = (id: number) => {
  modalVisible.value = false
  router.push(`/content/article/detail/${id}`)
}

const goToEdit = (id: number) => {
  modalVisible.value = false
  router.push(`/content/article/edit/${id}`)
}

// Lifecycle
onMounted(() => {
  fetchArticles()
  fetchCategories()
})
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

  .header-stats {
    display: flex;
    gap: 48px;
  }

  .header-stat {
    text-align: center;

    .value {
      display: block;
      font-size: 28px;
      font-weight: 700;
      color: $accent-color;
      text-shadow: 0 0 15px rgba($accent-color, 0.5);
    }

    .label {
      font-size: 13px;
      color: rgba(255, 255, 255, 0.5);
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

// Legend
.legend-section {
  padding: 24px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 16px;

  .legend-title {
    font-size: 16px;
    font-weight: 600;
    color: rgba(255, 255, 255, 0.8);
    margin: 0 0 16px;
  }

  .legend-items {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
  }

  .legend-item {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 16px;
    background: rgba(255, 255, 255, 0.05);
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 20px;
    cursor: pointer;
    transition: all 0.2s;

    &:hover {
      background: rgba(255, 255, 255, 0.1);
      transform: translateY(-2px);
    }

    .legend-color {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      box-shadow: 0 0 8px currentColor;
    }

    .legend-name {
      font-size: 13px;
      color: rgba(255, 255, 255, 0.8);
    }

    .legend-count {
      font-size: 12px;
      color: rgba(255, 255, 255, 0.4);
      background: rgba(255, 255, 255, 0.1);
      padding: 2px 8px;
      border-radius: 10px;
    }
  }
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

  .modal-actions {
    display: flex;
    gap: 12px;
    justify-content: flex-end;
  }
}
</style>
