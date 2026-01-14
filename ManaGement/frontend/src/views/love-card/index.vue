<template>
  <div class="love-card-manage">
    <!-- 页面标题 -->
    <div class="page-header">
      <div class="header-content">
        <h1 class="page-title">💌 恋爱卡片管理</h1>
        <p class="page-desc">管理用户发送的恋爱留言卡片</p>
      </div>
      <a-button type="primary" @click="showCreateModal">
        <PlusOutlined /> 创建卡片
      </a-button>
    </div>

    <!-- 搜索栏 -->
    <div class="search-bar">
      <a-input-search
        v-model:value="searchContent"
        placeholder="搜索卡片内容..."
        style="width: 300px"
        @search="handleSearch"
      />
      <a-select
        v-model:value="searchStatus"
        placeholder="状态"
        style="width: 120px"
        allowClear
        @change="handleSearch"
      >
        <a-select-option :value="1">显示</a-select-option>
        <a-select-option :value="0">隐藏</a-select-option>
      </a-select>
    </div>

    <!-- 卡片列表 -->
    <div class="card-grid">
      <div 
        v-for="card in cards" 
        :key="card.id" 
        class="love-card-item"
        :style="{ '--card-bg': card.backgroundColor }"
        @click="previewCard(card)"
      >
        <div class="card-content">
          <p class="card-message">{{ card.content }}</p>
          <div class="card-footer">
            <span class="recipient">{{ card.recipientName || '匿名' }}</span>
            <div class="card-stats">
              <span><EyeOutlined /> {{ card.viewCount }}</span>
              <span><HeartOutlined /> {{ card.likeCount }}</span>
            </div>
          </div>
        </div>
        <div class="card-actions">
          <a-button size="small" type="text" @click.stop="editCard(card)">
            <EditOutlined />
          </a-button>
          <a-popconfirm title="确定删除此卡片?" @confirm="deleteCard(card.id)">
            <a-button size="small" type="text" danger @click.stop>
              <DeleteOutlined />
            </a-button>
          </a-popconfirm>
        </div>
        <div class="card-badge" :class="{ hidden: card.status === 0 }">
          {{ card.status === 1 ? '显示' : '隐藏' }}
        </div>
      </div>
    </div>

    <!-- 分页 -->
    <div class="pagination-wrap">
      <a-pagination
        v-model:current="pagination.current"
        :total="pagination.total"
        :pageSize="pagination.size"
        show-size-changer
        @change="handlePageChange"
      />
    </div>

    <!-- 创建/编辑弹窗 -->
    <a-modal
      v-model:open="modalVisible"
      :title="isEdit ? '编辑卡片' : '创建卡片'"
      @ok="handleSubmit"
      :confirmLoading="submitting"
    >
      <a-form :model="formData" layout="vertical">
        <a-form-item label="接收者名称">
          <a-input v-model:value="formData.recipientName" placeholder="留空则为匿名" />
        </a-form-item>
        <a-form-item label="留言内容" required>
          <a-textarea 
            v-model:value="formData.content" 
            :rows="4" 
            placeholder="写下你的心意..."
          />
        </a-form-item>
        <a-form-item label="卡片样式">
          <a-radio-group v-model:value="formData.cardStyle">
            <a-radio value="romantic">浪漫</a-radio>
            <a-radio value="cute">可爱</a-radio>
            <a-radio value="elegant">优雅</a-radio>
            <a-radio value="simple">简约</a-radio>
          </a-radio-group>
        </a-form-item>
        <a-form-item label="背景色">
          <div class="color-picker">
            <div 
              v-for="color in presetColors" 
              :key="color"
              class="color-option"
              :style="{ backgroundColor: color }"
              :class="{ active: formData.backgroundColor === color }"
              @click="formData.backgroundColor = color"
            />
          </div>
        </a-form-item>
        <a-form-item label="匿名发送">
          <a-switch v-model:checked="formData.isAnonymous" :checked-value="1" :un-checked-value="0" />
        </a-form-item>
      </a-form>
    </a-modal>

    <!-- 预览弹窗 -->
    <a-modal v-model:open="previewVisible" :footer="null" width="400px" centered>
      <div class="card-preview" :style="{ '--card-bg': previewData?.backgroundColor }">
        <p class="preview-content">{{ previewData?.content }}</p>
        <div class="preview-footer">
          —— {{ previewData?.isAnonymous ? '匿名' : previewData?.recipientName }}
        </div>
      </div>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { message } from 'ant-design-vue'
import { 
  PlusOutlined, EditOutlined, DeleteOutlined, 
  EyeOutlined, HeartOutlined 
} from '@ant-design/icons-vue'
import { 
  getLoveCardList, createLoveCard, updateLoveCard, deleteLoveCard,
  type LoveCard 
} from '@/api/loveCard'

// 预设颜色
const presetColors = [
  '#FF6B9D', '#C084FC', '#FFB6C1', '#F97316',
  '#4ECDC4', '#A29BFE', '#FFE66D', '#95E1D3'
]

// 数据
const cards = ref<LoveCard[]>([])
const searchContent = ref('')
const searchStatus = ref<number>()
const pagination = reactive({ current: 1, size: 12, total: 0 })
const modalVisible = ref(false)
const previewVisible = ref(false)
const isEdit = ref(false)
const submitting = ref(false)
const previewData = ref<LoveCard>()

const formData = reactive({
  id: undefined as number | undefined,
  recipientName: '',
  content: '',
  cardStyle: 'romantic' as const,
  backgroundColor: '#FF6B9D',
  isAnonymous: 0
})

// 获取列表
const fetchCards = async () => {
  try {
    const res = await getLoveCardList({
      current: pagination.current,
      size: pagination.size,
      content: searchContent.value || undefined,
      status: searchStatus.value
    })
    const data = (res as any).data || res
    cards.value = data.records || []
    pagination.total = data.total || 0
  } catch (e) {
    console.error(e)
  }
}

const handleSearch = () => {
  pagination.current = 1
  fetchCards()
}

const handlePageChange = (page: number) => {
  pagination.current = page
  fetchCards()
}

const showCreateModal = () => {
  isEdit.value = false
  Object.assign(formData, {
    id: undefined,
    recipientName: '',
    content: '',
    cardStyle: 'romantic',
    backgroundColor: '#FF6B9D',
    isAnonymous: 0
  })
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
    isAnonymous: card.isAnonymous
  })
  modalVisible.value = true
}

const previewCard = (card: LoveCard) => {
  previewData.value = card
  previewVisible.value = true
}

const handleSubmit = async () => {
  if (!formData.content) {
    message.warning('请填写留言内容')
    return
  }
  submitting.value = true
  try {
    if (isEdit.value && formData.id) {
      await updateLoveCard(formData.id, formData)
      message.success('更新成功')
    } else {
      await createLoveCard(formData)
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
@use '@/styles/variables' as *;

.love-card-manage {
  padding: 24px;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;

  .page-title {
    font-size: 28px;
    font-weight: 700;
    color: $primary-color;
    margin: 0;
  }

  .page-desc {
    color: rgba(255, 255, 255, 0.6);
    margin: 8px 0 0;
  }
}

.search-bar {
  display: flex;
  gap: 16px;
  margin-bottom: 24px;
}

.card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 20px;
  margin-bottom: 24px;
}

.love-card-item {
  position: relative;
  padding: 24px;
  background: linear-gradient(135deg, var(--card-bg), rgba(255, 255, 255, 0.1));
  border-radius: 16px;
  border: 1px solid rgba(255, 255, 255, 0.15);
  cursor: pointer;
  transition: all 0.3s;

  &:hover {
    transform: translateY(-4px);
    box-shadow: 0 12px 40px rgba(0, 0, 0, 0.3);

    .card-actions {
      opacity: 1;
    }
  }

  .card-content {
    .card-message {
      font-size: 15px;
      line-height: 1.8;
      color: #fff;
      margin: 0 0 16px;
      min-height: 60px;
    }

    .card-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;

      .recipient {
        font-size: 13px;
        color: rgba(255, 255, 255, 0.7);
      }

      .card-stats {
        display: flex;
        gap: 12px;
        font-size: 12px;
        color: rgba(255, 255, 255, 0.6);
      }
    }
  }

  .card-actions {
    position: absolute;
    top: 12px;
    right: 12px;
    opacity: 0;
    transition: opacity 0.2s;
  }

  .card-badge {
    position: absolute;
    top: 12px;
    left: 12px;
    padding: 2px 8px;
    font-size: 11px;
    border-radius: 4px;
    background: rgba(0, 255, 0, 0.2);
    color: #52c41a;

    &.hidden {
      background: rgba(255, 0, 0, 0.2);
      color: #ff4d4f;
    }
  }
}

.pagination-wrap {
  display: flex;
  justify-content: center;
}

.color-picker {
  display: flex;
  gap: 8px;

  .color-option {
    width: 32px;
    height: 32px;
    border-radius: 8px;
    cursor: pointer;
    border: 2px solid transparent;
    transition: all 0.2s;

    &:hover {
      transform: scale(1.1);
    }

    &.active {
      border-color: #fff;
      box-shadow: 0 0 0 2px var(--card-bg);
    }
  }
}

.card-preview {
  padding: 40px;
  background: linear-gradient(135deg, var(--card-bg), rgba(255, 255, 255, 0.15));
  border-radius: 16px;
  text-align: center;

  .preview-content {
    font-size: 18px;
    line-height: 2;
    color: #fff;
    margin: 0 0 24px;
  }

  .preview-footer {
    font-size: 14px;
    color: rgba(255, 255, 255, 0.7);
    font-style: italic;
  }
}
</style>
