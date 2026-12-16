<template>
  <div class="love-card-manage">
    <!-- 页面标题 -->
    <div class="page-header">
      <div class="header-content">
        <h1 class="page-title">
          <AtelierIcon name="love-card" :size="32" />
          <span>恋爱卡片管理</span>
        </h1>
        <p class="page-desc">用 AI 优化你的恋爱留言，让心意更动人</p>
      </div>
      <a-button type="primary" size="large" class="create-btn" @click="showCreateModal">
        <MicroIcon name="plus" :size="16" />
        创建卡片
      </a-button>
    </div>

    <!-- 搜索与审核筛选栏 -->
    <div class="search-bar">
      <a-input-search
        v-model:value="searchContent"
        placeholder="搜索情话内容、收件人或游客署名..."
        style="width: 100%; max-width: 300px"
        allow-clear
        @search="handleSearch"
      />
      <a-select
        v-model:value="searchStatus"
        placeholder="公开状态"
        style="width: 130px"
        allowClear
        @change="handleSearch"
      >
        <a-select-option :value="1">已公开</a-select-option>
        <a-select-option :value="2">待审核</a-select-option>
        <a-select-option :value="0">已隐藏</a-select-option>
      </a-select>
      <a-select
        v-model:value="searchSource"
        placeholder="内容来源"
        style="width: 130px"
        allowClear
        @change="handleSearch"
      >
        <a-select-option value="public">游客投递</a-select-option>
        <a-select-option value="admin">馆内创作</a-select-option>
      </a-select>
      <a-button @click="handleResetFilters">重置</a-button>
    </div>

    <!-- 卡片列表 - Bento Grid -->
    <a-spin :spinning="loading">
      <div v-if="cards.length > 0" class="card-grid">
        <div
          v-for="card in cards"
          :key="card.id"
          class="love-card-item"
          :class="[`style-${card.cardStyle}`]"
          role="button"
          tabindex="0"
          :style="{ '--card-accent': card.backgroundColor }"
          @click="previewCard(card)"
          @keydown.self.enter.prevent="previewCard(card)"
          @keydown.self.space.prevent="previewCard(card)"
        >
          <div class="card-glow"></div>
          <div class="card-inner">
            <div class="card-header">
              <div class="card-badges">
                <span class="card-style-badge">{{ getStyleLabel(card.cardStyle) }}</span>
                <span v-if="card.source === 'public'" class="source-badge">游客投递</span>
                <span
                  class="card-status"
                  :class="{ hidden: card.status === 0, pending: card.status === 2 }"
                >
                  {{ card.status === 1 ? '已公开' : card.status === 2 ? '待审核' : '已隐藏' }}
                </span>
              </div>
              <div class="card-actions">
                <a-tooltip :title="card.status === 1 ? '隐藏卡片' : '通过并公开'">
                  <button
                    type="button"
                    class="action-btn"
                    :class="{ approve: card.status !== 1 }"
                    :aria-label="card.status === 1 ? '隐藏卡片' : '通过并公开'"
                    @click.stop="toggleCardStatus(card)"
                  >
                    {{ card.status === 1 ? '隐' : '过' }}
                  </button>
                </a-tooltip>
                <button type="button" class="action-btn" title="编辑" aria-label="编辑卡片" @click.stop="editCard(card)">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
                    <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
                  </svg>
                </button>
                <a-popconfirm title="确定删除此卡片?" @confirm="deleteCard(card.id)">
                  <button type="button" class="action-btn danger" title="删除" aria-label="删除卡片" @click.stop>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                      <path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/>
                    </svg>
                  </button>
                </a-popconfirm>
              </div>
            </div>

            <div class="card-recipient-line">DEAR · {{ card.recipientName || '远方的你' }}</div>
            <p class="card-message">{{ card.content }}</p>

          <div class="card-footer">
              <span class="recipient">— {{ getSenderLabel(card) }}</span>
              <div class="card-stats">
                <span class="stat">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                    <circle cx="12" cy="12" r="3"/>
                  </svg>
                  {{ card.viewCount }}
                </span>
                <span class="stat">
                  <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/>
                  </svg>
                  {{ card.likeCount }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div v-else-if="!loading" class="empty-wrap">
        <a-empty description="暂无匹配的恋爱卡片" />
      </div>
    </a-spin>

    <!-- 分页 -->
    <div v-if="pagination.total > 0" class="pagination-wrap">
      <a-pagination
        v-model:current="pagination.current"
        v-model:pageSize="pagination.size"
        :total="pagination.total"
        show-size-changer
        @change="handlePageChange"
      />
    </div>

    <!-- 创建/编辑弹窗 -->
    <a-modal
      v-model:open="modalVisible"
      :title="isEdit ? '编辑卡片' : '创建恋爱卡片'"
      width="680px"
      class="love-card-modal"
      @ok="handleSubmit"
      :confirmLoading="submitting"
    >
      <a-form :model="formData" layout="vertical" class="love-card-form">
        <a-form-item label="接收者名称">
          <a-input 
            v-model:value="formData.recipientName" 
            placeholder="留空则为匿名"
            class="form-input" 
          />
        </a-form-item>
        
        <a-form-item label="留言内容" required>
          <div class="message-input-wrapper">
            <a-textarea 
              v-model:value="formData.content" 
              :rows="4" 
              placeholder="写下你的心意..."
              class="message-textarea"
            />
            <div class="ai-optimize-panel">
              <div class="optimize-header">
                <svg class="ai-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M12 2a2 2 0 012 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 017 7h1a2 2 0 010 4h-1.17A7 7 0 0113 21.95V22a2 2 0 11-2 0v-.05A7 7 0 014.17 18H3a2 2 0 010-4h1a7 7 0 017-7h1V5.73A2 2 0 0112 2"/>
                </svg>
                <span>AI 风格优化</span>
              </div>
              <div class="optimize-controls">
                <a-select 
                  v-model:value="selectedStyle" 
                  placeholder="选择风格"
                  class="style-select"
                >
                  <a-select-option value="ancient">古风</a-select-option>
                  <a-select-option value="romantic">浪漫</a-select-option>
                  <a-select-option value="sweet">甜蜜</a-select-option>
                  <a-select-option value="literary">文艺</a-select-option>
                  <a-select-option value="humorous">幽默</a-select-option>
                  <a-select-option value="poetic">诗意</a-select-option>
                </a-select>
                <a-button 
                  type="primary" 
                  :loading="optimizing"
                  @click="handleOptimize"
                  :disabled="!formData.content"
                  class="optimize-btn"
                >
                  优化留言
                </a-button>
              </div>
            </div>
          </div>
        </a-form-item>

        <a-form-item label="卡片样式">
          <div class="style-picker">
            <div 
              v-for="styleItem in cardStyles" 
              :key="styleItem.value"
              class="style-option"
              :class="{ active: formData.cardStyle === styleItem.value }"
              @click="formData.cardStyle = styleItem.value"
            >
              <div class="style-preview" :style="{ background: styleItem.preview }"></div>
              <span class="style-label">{{ styleItem.label }}</span>
            </div>
          </div>
        </a-form-item>

        <a-form-item label="主题色">
          <div class="color-picker">
            <button 
              v-for="color in presetColors" 
              :key="color.value"
              type="button"
              class="color-option"
              :style="{ '--color': color.value, '--gradient': color.gradient }"
              :class="{ active: formData.backgroundColor === color.value }"
              @click="formData.backgroundColor = color.value"
            >
              <svg v-if="formData.backgroundColor === color.value" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
            </button>
          </div>
        </a-form-item>

        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="匿名发送">
              <a-switch v-model:checked="formData.isAnonymous" :checked-value="1" :un-checked-value="0" />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="公开状态">
              <a-radio-group v-model:value="formData.status">
                <a-radio :value="1">公开展示</a-radio>
                <a-radio :value="2">待审核</a-radio>
                <a-radio :value="0">隐藏</a-radio>
              </a-radio-group>
            </a-form-item>
          </a-col>
        </a-row>
      </a-form>
    </a-modal>

    <!-- 预览弹窗 -->
    <a-modal 
      v-model:open="previewVisible" 
      :footer="null" 
      width="480px" 
      centered
      class="preview-modal"
    >
      <div 
        class="card-preview" 
        :class="[`style-${previewData?.cardStyle}`]"
        :style="{ '--card-accent': previewData?.backgroundColor }"
      >
        <div class="preview-glow"></div>
        <div class="preview-inner">
          <div class="preview-badge">
            DEAR · {{ previewData?.recipientName || '远方的你' }} · {{ getStyleLabel(previewData?.cardStyle) }}
          </div>
          <p class="preview-content">“{{ previewData?.content }}”</p>
          <div class="preview-signature">
            —— {{ previewData ? getSenderLabel(previewData) : '匿名旅人' }}
          </div>
        </div>
      </div>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { message } from 'ant-design-vue'
import AtelierIcon from '@/components/AtelierIcon.vue'
import MicroIcon from '@/components/MicroIcon.vue'
import { 
  getLoveCardList, createLoveCard, updateLoveCard, updateLoveCardStatus, deleteLoveCard,
  optimizeLoveMessage,
  type LoveCard 
} from '@/api/loveCard'

// 卡片样式选项
const cardStyles: Array<{ value: LoveCard['cardStyle']; label: string; preview: string }> = [
  { value: 'romantic', label: '浪漫', preview: 'linear-gradient(135deg, #FF6B9D 0%, #C44569 100%)' },
  { value: 'cute', label: '可爱', preview: 'linear-gradient(135deg, #FFB6C1 0%, #FF69B4 100%)' },
  { value: 'elegant', label: '优雅', preview: 'linear-gradient(135deg, #C084FC 0%, #8B5CF6 100%)' },
  { value: 'simple', label: '简约', preview: 'linear-gradient(135deg, #64748B 0%, #475569 100%)' }
]

// 预设颜色
const presetColors = [
  { value: '#FF6B9D', gradient: 'linear-gradient(135deg, #FF6B9D, #C44569)' },
  { value: '#C084FC', gradient: 'linear-gradient(135deg, #C084FC, #8B5CF6)' },
  { value: '#FFB6C1', gradient: 'linear-gradient(135deg, #FFB6C1, #FF69B4)' },
  { value: '#F97316', gradient: 'linear-gradient(135deg, #F97316, #EA580C)' },
  { value: '#4ECDC4', gradient: 'linear-gradient(135deg, #4ECDC4, #26D0CE)' },
  { value: '#A29BFE', gradient: 'linear-gradient(135deg, #A29BFE, #6C5CE7)' },
  { value: '#FBBF24', gradient: 'linear-gradient(135deg, #FBBF24, #F59E0B)' },
  { value: '#10B981', gradient: 'linear-gradient(135deg, #10B981, #059669)' }
]

// 数据
const loading = ref(false)
const cards = ref<LoveCard[]>([])
const searchContent = ref('')
const searchStatus = ref<number>()
const searchSource = ref<'public' | 'admin'>()
const pagination = reactive({ current: 1, size: 12, total: 0 })
const modalVisible = ref(false)
const previewVisible = ref(false)
const isEdit = ref(false)
const submitting = ref(false)
const optimizing = ref(false)
const previewData = ref<LoveCard>()
const selectedStyle = ref('romantic')

const formData = reactive({
  id: undefined as number | undefined,
  recipientName: '',
  content: '',
  cardStyle: 'romantic' as LoveCard['cardStyle'],
  backgroundColor: '#FF6B9D',
  isAnonymous: 0,
  status: 1
})

const getSenderLabel = (card: LoveCard) => {
  if (card.isAnonymous === 1) return '匿名旅人'
  return card.senderNickname || card.guestName || '浪漫旅人'
}

// 获取样式标签
const getStyleLabel = (style?: string) => {
  const labels: Record<string, string> = {
    romantic: '浪漫',
    cute: '可爱',
    elegant: '优雅',
    simple: '简约'
  }
  return labels[style || 'romantic'] || '浪漫'
}

// 获取列表
const fetchCards = async () => {
  loading.value = true
  try {
    const res = await getLoveCardList({
      current: pagination.current,
      size: pagination.size,
      content: searchContent.value || undefined,
      status: searchStatus.value,
      source: searchSource.value
    })
    const data = (res as any).data || res
    cards.value = data.records || []
    pagination.total = data.total || 0
  } catch (e) {
    console.error(e)
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  pagination.current = 1
  fetchCards()
}

const handleResetFilters = () => {
  searchContent.value = ''
  searchStatus.value = undefined
  searchSource.value = undefined
  handleSearch()
}

const handlePageChange = (page: number, pageSize?: number) => {
  pagination.current = page
  if (pageSize) pagination.size = pageSize
  fetchCards()
}

const toggleCardStatus = async (card: LoveCard) => {
  const nextStatus = card.status === 1 ? 0 : 1
  try {
    await updateLoveCardStatus(card.id, nextStatus)
    card.status = nextStatus
    message.success(nextStatus === 1 ? '已通过并公开至客户端门户' : '已隐藏该卡片')
  } catch (e) {
    console.error(e)
  }
}

const showCreateModal = () => {
  isEdit.value = false
  Object.assign(formData, {
    id: undefined,
    recipientName: '',
    content: '',
    cardStyle: 'romantic',
    backgroundColor: '#FF6B9D',
    isAnonymous: 0,
    status: 1
  })
  selectedStyle.value = 'romantic'
  modalVisible.value = true
}

const editCard = (card: LoveCard) => {
  isEdit.value = true
  Object.assign(formData, {
    id: card.id,
    recipientName: card.recipientName,
    content: card.content,
    cardStyle: card.cardStyle,
    backgroundColor: card.backgroundColor,
    isAnonymous: card.isAnonymous,
    status: card.status
  })
  modalVisible.value = true
}

const previewCard = (card: LoveCard) => {
  previewData.value = card
  previewVisible.value = true
}

// AI 优化留言
const handleOptimize = async () => {
  if (!formData.content.trim()) {
    message.warning('请先输入留言内容')
    return
  }
  
  optimizing.value = true
  try {
    const res = await optimizeLoveMessage(formData.content, selectedStyle.value)
    const data = (res as any).data || res
    if (data.optimizedMessage) {
      formData.content = data.optimizedMessage
      message.success('留言已优化！')
    }
  } catch (e) {
    console.error(e)
    message.error('优化失败，请稍后重试')
  } finally {
    optimizing.value = false
  }
}

const handleSubmit = async () => {
  const trimmedContent = formData.content.trim()
  if (!trimmedContent) {
    message.warning('请填写留言内容')
    return
  }
  const payload = {
    ...formData,
    recipientName: formData.recipientName.trim(),
    content: trimmedContent
  }
  submitting.value = true
  try {
    if (isEdit.value && formData.id) {
      await updateLoveCard(formData.id, payload)
      message.success('更新成功')
    } else {
      await createLoveCard(payload)
      message.success('创建成功')
    }
    modalVisible.value = false
    fetchCards()
  } catch (e) {
    console.error(e)
  } finally {
    submitting.value = false
  }
}

const deleteCard = async (id: number) => {
  try {
    await deleteLoveCard(id)
    message.success('删除成功')
    fetchCards()
  } catch (e) {
    console.error(e)
  }
}

onMounted(() => {
  fetchCards()
})
</script>

<style lang="scss" scoped>
// Starlit Atelier Palette
$primary: #e86a92;
$primary-dark: #c94e76;
$secondary: #e6b87d;
$cta: #e6b87d;
$bg-dark: #09080f;
$bg-card: linear-gradient(160deg, rgba(24, 20, 36, 0.94), rgba(15, 13, 24, 0.96));
$text-primary: #f5efe6;
$text-secondary: #a69eb5;
$border: rgba(230, 184, 125, 0.16);

.love-card-manage {
  padding: 0;
  font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Segoe UI', system-ui, sans-serif;
}

// Page Header
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 16px;
  margin-bottom: 24px;
  padding: 28px 34px;
  background: linear-gradient(135deg, rgba($primary, 0.14) 0%, rgba($secondary, 0.08) 60%, rgba(19, 17, 30, 0.92) 100%);
  border-radius: 20px;
  border: 1px solid $border;

  .page-title {
    display: inline-flex;
    align-items: center;
    gap: 12px;
    font-family: 'Songti SC', 'STSong', 'Baskerville', 'Palatino Linotype', 'Palatino', Georgia, 'Noto Serif CJK SC', 'Source Han Serif SC', serif;
    font-size: 30px;
    font-weight: 700;
    color: $text-primary;
    margin: 0;
  }

  .page-desc {
    color: $text-secondary;
    margin: 8px 0 0;
    font-size: 14.5px;
    font-weight: 400;
  }

  .create-btn {
    display: flex;
    align-items: center;
    gap: 8px;
    height: 48px;
    padding: 0 24px;
    font-weight: 500;
    border-radius: 12px;
    cursor: pointer;

    .icon {
      width: 20px;
      height: 20px;
    }
  }
}

// Search Bar
.search-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px 16px;
  margin-bottom: 32px;
}

// Card Grid (Bento Style)
.card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(300px, 100%), 1fr));
  gap: 24px;
  margin-bottom: 40px;
}

// Love Card Item
.love-card-item {
  position: relative;
  border-radius: 20px;
  background: $bg-card;
  border: 1px solid $border;
  cursor: pointer;
  transition: transform 0.3s ease-out, box-shadow 0.3s ease-out;
  overflow: hidden;

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }

  &:hover {
    transform: translateY(-6px);
    box-shadow: 
      0 20px 40px -12px rgba(0, 0, 0, 0.4),
      0 0 0 1px rgba(255, 255, 255, 0.1);

    .card-glow {
      opacity: 0.6;
    }

    .card-actions {
      opacity: 1;
    }
  }

  .card-glow {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 120px;
    background: linear-gradient(180deg, var(--card-accent) 0%, transparent 100%);
    opacity: 0.3;
    transition: opacity 0.3s ease-out;
    pointer-events: none;
  }

  .card-inner {
    position: relative;
    padding: 24px;
    z-index: 1;
  }

  .card-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 16px;
  }

  .card-style-badge {
    display: inline-flex;
    padding: 6px 12px;
    font-size: 12px;
    font-weight: 500;
    color: $text-primary;
    background: rgba(255, 255, 255, 0.1);
    border-radius: 6px;
    backdrop-filter: blur(4px);
  }

  .card-badges {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }

  .source-badge {
    padding: 4px 10px;
    font-size: 11px;
    font-weight: 500;
    border-radius: 6px;
    background: rgba($secondary, 0.16);
    border: 1px solid rgba($secondary, 0.35);
    color: $secondary;
  }

  .card-recipient-line {
    font-size: 11px;
    letter-spacing: 1.4px;
    color: rgba($secondary, 0.82);
    margin-bottom: 8px;
  }

  .card-actions {
    display: flex;
    gap: 4px;
    opacity: 0.78;
    transition: opacity 0.2s ease-out;
  }

  .action-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    padding: 0;
    background: rgba(255, 255, 255, 0.1);
    border: none;
    border-radius: 8px;
    color: $text-secondary;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.2s ease-out;

    svg {
      width: 16px;
      height: 16px;
    }

    &:hover {
      background: rgba(255, 255, 255, 0.2);
      color: $text-primary;
    }

    &.approve {
      background: rgba(52, 211, 153, 0.2);
      color: #34d399;
    }

    &.danger:hover {
      background: rgba(239, 68, 68, 0.2);
      color: #EF4444;
    }
  }

  .card-message {
    font-size: 15px;
    line-height: 1.8;
    color: $text-primary;
    margin: 0 0 20px;
    min-height: 72px;
    display: -webkit-box;
    -webkit-line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  .card-footer {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding-top: 16px;
    border-top: 1px solid $border;
  }

  .recipient {
    font-size: 13px;
    font-style: italic;
    color: $text-secondary;
  }

  .card-stats {
    display: flex;
    gap: 16px;
  }

  .stat {
    display: flex;
    align-items: center;
    gap: 4px;
    font-size: 13px;
    color: $text-secondary;

    svg {
      width: 14px;
      height: 14px;
    }
  }

  .card-status {
    padding: 4px 10px;
    font-size: 11px;
    font-weight: 500;
    border-radius: 6px;
    background: rgba(34, 197, 94, 0.2);
    color: #22C55E;

    &.pending {
      background: rgba(245, 185, 113, 0.22);
      color: #F5B971;
    }

    &.hidden {
      background: rgba(239, 68, 68, 0.2);
      color: #EF4444;
    }
  }
}

.empty-wrap {
  padding: 56px 0;
}

// Pagination
.pagination-wrap {
  display: flex;
  justify-content: center;
}

// Form Styles
.message-input-wrapper {
  border-radius: 12px;
  overflow: hidden;
  border: 1px solid $border;

  .message-textarea {
    border: none !important;
    border-radius: 12px 12px 0 0 !important;
    resize: none;

    &:focus {
      box-shadow: none !important;
    }
  }

  .ai-optimize-panel {
    padding: 16px;
    background: rgba(255, 255, 255, 0.03);
    border-top: 1px solid $border;
  }

  .optimize-header {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 12px;
    font-size: 13px;
    font-weight: 500;
    color: $text-secondary;

    .ai-icon {
      width: 18px;
      height: 18px;
      color: $secondary;
    }
  }

  .optimize-controls {
    display: flex;
    gap: 12px;

    .style-select {
      flex: 1;
    }

    .optimize-btn {
      flex-shrink: 0;
    }
  }
}

// Style Picker
.style-picker {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;

  .style-option {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    padding: 16px 20px;
    border-radius: 12px;
    background: rgba(255, 255, 255, 0.03);
    border: 2px solid transparent;
    cursor: pointer;
    transition: all 0.2s ease-out;

    &:hover {
      background: rgba(255, 255, 255, 0.06);
    }

    &.active {
      border-color: $primary;
      background: rgba($primary, 0.1);
    }

    .style-preview {
      width: 48px;
      height: 32px;
      border-radius: 8px;
    }

    .style-label {
      font-size: 13px;
      font-weight: 500;
      color: $text-secondary;
    }
  }
}

// Color Picker
.color-picker {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;

  .color-option {
    width: 44px;
    height: 44px;
    border-radius: 12px;
    background: var(--gradient);
    border: 3px solid transparent;
    cursor: pointer;
    transition: all 0.2s ease-out;
    display: flex;
    align-items: center;
    justify-content: center;
    color: white;

    svg {
      width: 18px;
      height: 18px;
      opacity: 0;
      transition: opacity 0.2s ease-out;
    }

    &:hover {
      transform: scale(1.1);
    }

    &.active {
      border-color: white;
      box-shadow: 0 0 0 3px rgba(255, 255, 255, 0.2);

      svg {
        opacity: 1;
      }
    }
  }
}

// Card Preview
.card-preview {
  position: relative;
  padding: 48px 40px;
  border-radius: 24px;
  background: $bg-card;
  border: 1px solid $border;
  text-align: center;
  overflow: hidden;

  .preview-glow {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 180px;
    background: linear-gradient(180deg, var(--card-accent) 0%, transparent 100%);
    opacity: 0.4;
    pointer-events: none;
  }

  .preview-inner {
    position: relative;
    z-index: 1;
  }

  .preview-badge {
    display: inline-flex;
    padding: 8px 16px;
    font-size: 13px;
    font-weight: 500;
    color: $text-primary;
    background: rgba(255, 255, 255, 0.1);
    border-radius: 8px;
    margin-bottom: 24px;
  }

  .preview-content {
    font-family: 'Didot', 'Bodoni 72', 'Baskerville', 'Palatino Linotype', Georgia, serif;
    font-size: 22px;
    line-height: 1.9;
    color: $text-primary;
    margin: 0 0 32px;
  }

  .preview-signature {
    font-size: 15px;
    font-style: italic;
    color: $text-secondary;
  }
}
</style>
