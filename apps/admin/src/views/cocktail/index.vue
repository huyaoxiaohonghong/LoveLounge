<template>
  <div class="cocktail-manage">
    <!-- 页面标题 -->
    <div class="page-header">
      <div class="header-content">
        <h1 class="page-title">
          <AtelierIcon name="cocktail" :size="32" />
          <span class="title-gradient">酒馆策展管理</span>
        </h1>
        <p class="page-desc">统一管理原创特调酒单、馆藏基酒图鉴与风味配料库</p>
      </div>
      <a-button v-if="activeTab === 'creations'" type="primary" @click="showMixerModal">
        <MicroIcon name="plus" /> 调配鸡尾酒
      </a-button>
    </div>

    <a-tabs v-model:activeKey="activeTab" class="bar-tabs">
      <a-tab-pane key="creations" tab="特调酒单" />
      <a-tab-pane key="bases" tab="基酒图鉴库" />
      <a-tab-pane key="ingredients" tab="风味配料库" />
    </a-tabs>

    <template v-if="activeTab === 'creations'">
    <!-- 搜索栏 -->
    <div class="search-bar">
      <a-input-search
        v-model:value="searchName"
        placeholder="搜索鸡尾酒名称或风味故事..."
        style="width: 100%; max-width: 300px"
        allow-clear
        @search="handleSearch"
      />
      <a-select
        v-model:value="searchBaseId"
        placeholder="选择基酒"
        style="width: 150px"
        allowClear
        @change="handleSearch"
      >
        <a-select-option v-for="base in bases" :key="base.id" :value="base.id">
          {{ base.name }}
        </a-select-option>
      </a-select>
      <a-select
        v-model:value="searchStatus"
        placeholder="上架状态"
        style="width: 130px"
        allowClear
        @change="handleSearch"
      >
        <a-select-option :value="1">已上架</a-select-option>
        <a-select-option :value="0">已下架</a-select-option>
      </a-select>
    </div>

    <!-- 鸡尾酒列表 -->
    <a-spin :spinning="loading">
      <div v-if="creations.length > 0" class="cocktail-grid">
        <div
          v-for="cocktail in creations"
          :key="cocktail.id"
          class="cocktail-item"
          :class="{ offline: cocktail.status === 0 }"
          @click="viewDetail(cocktail)"
        >
          <div class="cocktail-image">
            <img
              v-if="cocktail.imageUrl"
              :src="resolveAssetUrl(cocktail.imageUrl)"
              :alt="cocktail.name"
            />
            <div v-else class="cocktail-svg-fallback">
              <svg viewBox="0 0 120 120" class="fallback-glass-svg" aria-hidden="true">
                <path
                  d="M24 28 L96 28 L63 65 L63 95 L82 95 L82 99 L38 99 L38 95 L57 95 L57 65 Z"
                  fill="none"
                  stroke="#E6B87D"
                  stroke-width="2.1"
                  stroke-linejoin="round"
                />
                <path d="M35 38 L85 38 L60 62 Z" fill="#E86A92" opacity="0.65" />
                <circle cx="71" cy="31" r="4.6" fill="#E6B87D" />
              </svg>
              <span>{{ cocktail.baseName || 'Signature' }}</span>
            </div>
            <div class="cocktail-overlay">
              <span>查看配方详情</span>
            </div>
            <span class="status-pill" :class="{ hidden: cocktail.status === 0 }">
              {{ cocktail.status === 1 ? '已上架' : '已下架' }}
            </span>
          </div>
          <div class="cocktail-info">
            <h3 class="cocktail-name">{{ cocktail.name }}</h3>
            <p class="cocktail-base">基酒: {{ cocktail.baseName || '未指定' }}</p>
            <div class="cocktail-stats">
              <span><MicroIcon name="eye" :size="13" /> {{ cocktail.viewCount }}</span>
              <span><MicroIcon name="heart" :size="13" /> {{ cocktail.likeCount }}</span>
            </div>
          </div>
          <div class="cocktail-actions">
            <a-tooltip :title="cocktail.status === 1 ? '下架隐藏' : '重新上架'">
              <a-button size="small" type="text" @click.stop="toggleStatus(cocktail)">
                {{ cocktail.status === 1 ? '下架' : '上架' }}
              </a-button>
            </a-tooltip>
            <a-button size="small" type="text" @click.stop="editCocktail(cocktail)">
              <MicroIcon name="edit" />
            </a-button>
            <a-popconfirm title="确定删除?" @confirm="deleteCocktail(cocktail.id)">
              <a-button size="small" type="text" danger @click.stop>
                <MicroIcon name="delete" />
              </a-button>
            </a-popconfirm>
          </div>
        </div>
      </div>
      <div v-else-if="!loading" class="empty-wrap">
        <a-empty description="暂无匹配的鸡尾酒创作" />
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
    </template>

    <CocktailCatalogManager
      v-else-if="activeTab === 'bases'"
      mode="base"
      @changed="fetchBaseData"
    />

    <CocktailCatalogManager
      v-else
      mode="ingredient"
      @changed="fetchBaseData"
    />

    <!-- 调酒弹窗 -->
    <a-modal
      v-model:open="mixerVisible"
      :title="isEdit ? '编辑鸡尾酒' : '调配鸡尾酒'"
      width="700px"
      @ok="handleSubmit"
      :confirmLoading="submitting"
    >
      <div class="mixer-container">
        <!-- 步骤1: 选择基酒 -->
        <div class="mixer-section">
          <h4>1. 选择基酒</h4>
          <div class="base-grid">
            <div 
              v-for="base in bases" 
              :key="base.id"
              class="base-item"
              :class="{ active: formData.baseId === base.id }"
              :style="{ '--base-color': base.color }"
              @click="formData.baseId = base.id"
            >
              <div class="base-icon"><AtelierIcon name="cocktail" :size="24" /></div>
              <span class="base-name">{{ base.name }}</span>
            </div>
          </div>
        </div>

        <!-- 步骤2: 添加配料 -->
        <div class="mixer-section">
          <h4>2. 添加配料</h4>
          <div class="ingredient-list">
            <div 
              v-for="ingredient in ingredients" 
              :key="ingredient.id"
              class="ingredient-item"
              :class="{ selected: isIngredientSelected(ingredient.id) }"
              @click="toggleIngredient(ingredient)"
            >
              <span class="ing-color" :style="{ backgroundColor: ingredient.color }"></span>
              <span class="ing-name">{{ ingredient.name }}</span>
            </div>
          </div>
          <!-- 已选配料 -->
          <div class="selected-ingredients" v-if="formData.ingredients.length">
            <div v-for="(item, index) in formData.ingredients" :key="item.id" class="selected-item">
              <span>{{ getIngredientName(item.id) }}</span>
              <a-input-number v-model:value="item.amount" :min="1" :max="100" size="small" />
              <a-select v-model:value="item.unit" size="small" style="width: 60px">
                <a-select-option value="ml">ml</a-select-option>
                <a-select-option value="片">片</a-select-option>
                <a-select-option value="个">个</a-select-option>
              </a-select>
              <a-button size="small" type="text" @click="removeIngredient(index)">
                <MicroIcon name="close" />
              </a-button>
            </div>
          </div>
        </div>

        <!-- 步骤3: 命名和故事 -->
        <div class="mixer-section">
          <h4>3. 命名你的创作</h4>
          <a-input v-model:value="formData.name" placeholder="给你的鸡尾酒起个名字..." />
          <a-textarea 
            v-model:value="formData.description" 
            placeholder="写下这杯酒背后的故事..." 
            :rows="3"
            style="margin-top: 12px"
          />
        </div>

        <!-- 步骤4: 选择或 AI 生成图片 -->
        <div class="mixer-section">
          <h4>4. 鸡尾酒图片</h4>
          <div class="image-generator">
            <div class="preview-area">
              <img v-if="formData.imageUrl" :src="resolveAssetUrl(formData.imageUrl)" alt="preview" />
              <div v-else class="placeholder">
                <AtelierIcon name="file" :size="36" />
                <p>从媒体库选择或 AI 一键生成</p>
              </div>
            </div>
            <a-space direction="vertical">
              <a-button type="primary" :loading="generatingImage" @click="handleGenerateAIImage">
                <MicroIcon name="sparkles" /> AI 生成图片
              </a-button>
              <a-button @click="showImagePicker">
                <MicroIcon name="image" /> 从文件管理选择
              </a-button>
            </a-space>
          </div>
        </div>
        <!-- 步骤5: 关联专属情书与公开状态 -->
        <div class="mixer-section">
          <h4>5. 关联专属恋爱信笺（选填）</h4>
          <a-select
            v-model:value="formData.loveCardId"
            placeholder="为这杯特调绑定一封公开信笺，客户端将双向展示"
            allow-clear
            show-search
            :filter-option="filterCardOption"
            style="width: 100%"
          >
            <a-select-option v-for="card in availableCards" :key="card.id" :value="card.id">
              #{{ card.id }} 致 {{ card.recipientName || '远方的你' }} · {{ card.content.slice(0, 26) }}{{ card.content.length > 26 ? '…' : '' }}
            </a-select-option>
          </a-select>
        </div>

        <!-- 步骤6: 公开状态 -->
        <div class="mixer-section">
          <h4>6. 公开上架状态</h4>
          <a-radio-group v-model:value="formData.status">
            <a-radio :value="1">公开上架（展示于客户端酒单）</a-radio>
            <a-radio :value="0">仅馆内保存（隐藏）</a-radio>
          </a-radio-group>
        </div>
      </div>
    </a-modal>

    <!-- 图片选择器 -->
    <ImagePicker
      v-model:open="imagePickerVisible"
      @select="handleImageSelect"
    />

    <!-- 详情弹窗 -->
    <a-modal v-model:open="detailVisible" :footer="null" width="520px" centered>
      <div v-if="currentCocktail" class="detail-modal">
        <img
          v-if="currentCocktail.imageUrl"
          :src="resolveAssetUrl(currentCocktail.imageUrl)"
          :alt="currentCocktail.name"
          class="detail-image"
        />
        <div v-else class="detail-svg-fallback">
          <svg viewBox="0 0 120 120" class="fallback-glass-svg" aria-hidden="true">
            <path
              d="M24 28 L96 28 L63 65 L63 95 L82 95 L82 99 L38 99 L38 95 L57 95 L57 65 Z"
              fill="none"
              stroke="#E6B87D"
              stroke-width="2.1"
              stroke-linejoin="round"
            />
            <path d="M35 38 L85 38 L60 62 Z" fill="#E86A92" opacity="0.7" />
            <circle cx="71" cy="31" r="4.6" fill="#E6B87D" />
          </svg>
        </div>
        <h2 class="detail-name">{{ currentCocktail.name }}</h2>
        <p class="detail-base">基酒: {{ currentCocktail.baseName || '未指定' }}</p>
        <p class="detail-desc">{{ currentCocktail.description || '暂无风味手记' }}</p>
        <div v-if="currentCocktail.ingredients?.length" class="detail-recipe">
          <div class="recipe-title">配方比例</div>
          <div class="recipe-tags">
            <a-tag v-for="(item, idx) in currentCocktail.ingredients" :key="idx" color="gold">
              {{ item.name || getIngredientName(item.id) || '配料' }} · {{ item.amount }}{{ item.unit }}
            </a-tag>
          </div>
        </div>
        <div v-if="pairedCardForCurrent" class="detail-recipe">
          <div class="recipe-title">♥ 关联相伴信笺（致 {{ pairedCardForCurrent.recipientName || '远方的你' }}）</div>
          <p class="paired-card-excerpt">“{{ pairedCardForCurrent.content }}”</p>
        </div>
        <div class="detail-stats">
          <span><MicroIcon name="eye" :size="14" /> {{ currentCocktail.viewCount }} 次浏览</span>
          <span><MicroIcon name="heart" :size="14" /> {{ currentCocktail.likeCount }} 次点赞</span>
        </div>
      </div>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { message } from 'ant-design-vue'
import AtelierIcon from '@/components/AtelierIcon.vue'
import MicroIcon from '@/components/MicroIcon.vue'
import ImagePicker from '@/components/ImagePicker.vue'
import CocktailCatalogManager from '@/components/CocktailCatalogManager.vue'
import { 
  getCocktailBases, getCocktailIngredients, getCocktailCreationList,
  createCocktailCreation, updateCocktailCreation, updateCocktailStatus, deleteCocktailCreation,
  generateCocktailImage,
  type CocktailBase, type CocktailIngredient, type CocktailCreation, type IngredientItem
} from '@/api/cocktail'
import { getLoveCardGalaxyData, type LoveCard } from '@/api/loveCard'
import { resolveAssetUrl } from '@/utils/request'
import type { CmsFile } from '@/types'

// 数据
const activeTab = ref<'creations' | 'bases' | 'ingredients'>('creations')
const loading = ref(false)
const bases = ref<CocktailBase[]>([])
const ingredients = ref<CocktailIngredient[]>([])
const availableCards = ref<LoveCard[]>([])
const creations = ref<CocktailCreation[]>([])
const searchName = ref('')
const searchBaseId = ref<number>()
const searchStatus = ref<number>()
const pagination = reactive({ current: 1, size: 12, total: 0 })
const mixerVisible = ref(false)
const detailVisible = ref(false)
const imagePickerVisible = ref(false)
const isEdit = ref(false)
const submitting = ref(false)
const generatingImage = ref(false)
const currentCocktail = ref<CocktailCreation>()

const pairedCardForCurrent = computed(() => {
  const cid = currentCocktail.value?.loveCardId
  if (!cid) return null
  return availableCards.value.find((c) => c.id === cid) || null
})

const filterCardOption = (input: string, option: any) => {
  const kw = input.toLowerCase()
  const card = availableCards.value.find((c) => c.id === option.value)
  if (!card) return false
  return (
    card.content.toLowerCase().includes(kw) ||
    card.recipientName.toLowerCase().includes(kw) ||
    String(card.id).includes(kw)
  )
}

const formData = reactive({
  id: undefined as number | undefined,
  name: '',
  description: '',
  baseId: undefined as number | undefined,
  ingredients: [] as IngredientItem[],
  imageUrl: '',
  imagePrompt: '',
  loveCardId: null as number | null,
  status: 1
})

// 获取基础数据
const fetchBaseData = async () => {
  try {
    const [basesRes, ingredientsRes, cardsRes] = await Promise.all([
      getCocktailBases(),
      getCocktailIngredients(),
      getLoveCardGalaxyData()
    ])
    bases.value = (basesRes as any).data || basesRes || []
    ingredients.value = (ingredientsRes as any).data || ingredientsRes || []
    availableCards.value = (cardsRes as any).data || cardsRes || []
  } catch (e) {
    console.error(e)
  }
}

// 获取列表
const fetchCreations = async () => {
  loading.value = true
  try {
    const res = await getCocktailCreationList({
      current: pagination.current,
      size: pagination.size,
      name: searchName.value || undefined,
      baseId: searchBaseId.value,
      status: searchStatus.value
    })
    const data = (res as any).data || res
    creations.value = data.records || []
    pagination.total = data.total || 0
  } catch (e) {
    console.error(e)
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  pagination.current = 1
  fetchCreations()
}

const handlePageChange = (page: number, pageSize?: number) => {
  pagination.current = page
  if (pageSize) pagination.size = pageSize
  fetchCreations()
}

const toggleStatus = async (cocktail: CocktailCreation) => {
  const nextStatus = cocktail.status === 1 ? 0 : 1
  try {
    await updateCocktailStatus(cocktail.id, nextStatus)
    cocktail.status = nextStatus
    message.success(nextStatus === 1 ? '特调已上架公开' : '特调已下架隐藏')
  } catch (e) {
    console.error(e)
  }
}

const showMixerModal = () => {
  isEdit.value = false
  Object.assign(formData, {
    id: undefined,
    name: '',
    description: '',
    baseId: bases.value[0]?.id,
    ingredients: [],
    imageUrl: '',
    imagePrompt: '',
    loveCardId: null,
    status: 1
  })
  mixerVisible.value = true
}

const editCocktail = (cocktail: CocktailCreation) => {
  isEdit.value = true
  Object.assign(formData, {
    id: cocktail.id,
    name: cocktail.name,
    description: cocktail.description,
    baseId: cocktail.baseId,
    // Deep copy so editing & cancelling never mutates list item in place
    ingredients: (cocktail.ingredients || []).map((item) => ({ ...item })),
    imageUrl: cocktail.imageUrl,
    imagePrompt: cocktail.imagePrompt || '',
    loveCardId: cocktail.loveCardId ?? null,
    status: cocktail.status ?? 1
  })
  mixerVisible.value = true
}

const viewDetail = (cocktail: CocktailCreation) => {
  currentCocktail.value = cocktail
  detailVisible.value = true
}

const isIngredientSelected = (id: number) => {
  return formData.ingredients.some(item => item.id === id)
}

const toggleIngredient = (ingredient: CocktailIngredient) => {
  const index = formData.ingredients.findIndex(item => item.id === ingredient.id)
  if (index > -1) {
    formData.ingredients.splice(index, 1)
  } else {
    formData.ingredients.push({ id: ingredient.id, amount: 30, unit: 'ml' })
  }
}

const removeIngredient = (index: number) => {
  formData.ingredients.splice(index, 1)
}

const getIngredientName = (id: number) => {
  return ingredients.value.find(i => i.id === id)?.name || ''
}

// 显示图片选择器
const showImagePicker = () => {
  imagePickerVisible.value = true
}

// 处理图片选择
const handleImageSelect = (file: CmsFile) => {
  formData.imageUrl = file.url
  message.success('图片已选择')
}

// AI 生成鸡尾酒图片并自动存入 Cloudflare R2
const handleGenerateAIImage = async () => {
  if (!formData.name) {
    message.warning('请先填写鸡尾酒名称')
    return
  }
  generatingImage.value = true
  try {
    const res = await generateCocktailImage({
      id: formData.id,
      name: formData.name,
      description: formData.description,
      baseId: formData.baseId,
      ingredients: formData.ingredients
    })
    formData.imageUrl = res.data.imageUrl
    formData.imagePrompt = res.data.prompt
    message.success('AI 图片生成成功并已保存至媒体库')
  } catch (e) {
    console.error(e)
  } finally {
    generatingImage.value = false
  }
}

const handleSubmit = async () => {
  if (!formData.baseId) {
    message.warning('请先选择一款基酒')
    return
  }
  if (!formData.name.trim()) {
    message.warning('请填写鸡尾酒名称')
    return
  }
  submitting.value = true
  try {
    if (isEdit.value && formData.id) {
      await updateCocktailCreation(formData.id, {
        ...formData,
        loveCardId: formData.loveCardId ?? null
      })
      message.success('更新成功')
    } else {
      await createCocktailCreation({
        ...formData,
        loveCardId: formData.loveCardId ?? null
      })
      message.success('创建成功')
    }
    mixerVisible.value = false
    fetchCreations()
  } catch (e) {
    console.error(e)
  } finally {
    submitting.value = false
  }
}

const deleteCocktail = async (id: number) => {
  try {
    await deleteCocktailCreation(id)
    message.success('删除成功')
    fetchCreations()
  } catch (e) {
    console.error(e)
  }
}

onMounted(() => {
  fetchBaseData()
  fetchCreations()
})
</script>

<style lang="scss" scoped>
@use '@/styles/variables' as *;

.cocktail-manage {
  padding: 0;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 16px;
  margin-bottom: 24px;
  padding: 28px 34px;
  border-radius: 20px;
  border: 1px solid $glass-border;
  background: linear-gradient(135deg, rgba($primary-color, 0.14) 0%, rgba($accent-color, 0.08) 58%, rgba(19, 17, 30, 0.92) 100%);

  .page-title {
    display: inline-flex;
    align-items: center;
    gap: 12px;
    font-family: $font-serif;
    font-size: 30px;
    font-weight: 700;
    margin: 0;

    .title-gradient {
      background: linear-gradient(95deg, $primary-light, $accent-color);
      background-clip: text;
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
  }

  .page-desc {
    color: $text-secondary;
    margin: 8px 0 0;
    font-size: 14.5px;
  }
}

.search-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px 14px;
  margin-bottom: 24px;
}

.cocktail-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(220px, 100%), 1fr));
  gap: 20px;
  margin-bottom: 24px;
}

.cocktail-item {
  position: relative;
  background: linear-gradient(160deg, rgba(24, 20, 36, 0.92), rgba(15, 13, 24, 0.96));
  border: 1px solid $glass-border;
  border-radius: 18px;
  overflow: hidden;
  cursor: pointer;
  transition: transform 0.25s ease, border-color 0.25s ease, box-shadow 0.25s ease;

  &:hover {
    transform: translateY(-4px);
    border-color: rgba($accent-color, 0.45);
    box-shadow: 0 18px 42px rgba(0, 0, 0, 0.48);

    .cocktail-overlay {
      opacity: 1;
    }
    .cocktail-actions {
      opacity: 1;
    }
  }

  .cocktail-image {
    position: relative;
    aspect-ratio: 3 / 4;

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .cocktail-overlay {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      background: rgba(0, 0, 0, 0.5);
      opacity: 0;
      transition: opacity 0.3s;
      color: #fff;
      font-weight: 600;
    }
  }

  .cocktail-info {
    padding: 16px;

    .cocktail-name {
      font-size: 16px;
      font-weight: 600;
      color: #fff;
      margin: 0 0 4px;
    }

    .cocktail-base {
      font-size: 13px;
      color: rgba(255, 255, 255, 0.5);
      margin: 0 0 8px;
    }

    .cocktail-stats {
      display: flex;
      gap: 12px;
      font-size: 12px;
      color: rgba(255, 255, 255, 0.4);
    }
  }

  .cocktail-actions {
    position: absolute;
    top: 8px;
    right: 8px;
    opacity: 0;
    transition: opacity 0.2s;
  }

  @media (hover: none) {
    .cocktail-actions {
      opacity: 1;
    }
  }
}

.pagination-wrap {
  display: flex;
  justify-content: center;
}

// 调酒器样式
.mixer-container {
  .mixer-section {
    margin-bottom: 24px;

    h4 {
      color: rgba(255, 255, 255, 0.8);
      margin: 0 0 12px;
      font-size: 14px;
    }
  }

  .base-grid {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 8px;

    @media (max-width: 640px) {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }

    .base-item {
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 12px 8px;
      background: rgba(255, 255, 255, 0.05);
      border-radius: 12px;
      cursor: pointer;
      transition: all 0.2s;
      border: 2px solid transparent;

      &:hover {
        background: rgba(255, 255, 255, 0.1);
      }

      &.active {
        border-color: $primary-color;
        background: rgba($primary-color, 0.15);
      }

      .base-icon {
        font-size: 24px;
        margin-bottom: 4px;
      }

      .base-name {
        font-size: 12px;
        color: rgba(255, 255, 255, 0.7);
      }
    }
  }

  .ingredient-list {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 12px;

    .ingredient-item {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 6px 12px;
      background: rgba(255, 255, 255, 0.05);
      border-radius: 20px;
      cursor: pointer;
      transition: all 0.2s;

      &:hover {
        background: rgba(255, 255, 255, 0.1);
      }

      &.selected {
        background: rgba($primary-color, 0.2);
        border: 1px solid $primary-color;
      }

      .ing-color {
        width: 10px;
        height: 10px;
        border-radius: 50%;
      }

      .ing-name {
        font-size: 12px;
        color: rgba(255, 255, 255, 0.8);
      }
    }
  }

  .selected-ingredients {
    .selected-item {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px;
      background: rgba(255, 255, 255, 0.03);
      border-radius: 8px;
      margin-bottom: 8px;

      span:first-child {
        flex: 1;
        color: rgba(255, 255, 255, 0.7);
        font-size: 13px;
      }
    }
  }

  .image-generator {
    display: flex;
    gap: 16px;
    align-items: flex-end;

    .preview-area {
      width: 165px;
      height: 220px;
      border-radius: 12px;
      overflow: hidden;
      background: rgba(255, 255, 255, 0.05);

      img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }

      .placeholder {
        width: 100%;
        height: 100%;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        color: rgba(255, 255, 255, 0.3);

        span {
          font-size: 48px;
        }

        p {
          margin: 8px 0 0;
          font-size: 12px;
        }
      }
    }
  }
}

// 详情弹窗
.detail-modal {
  text-align: center;

  .detail-image {
    width: auto;
    max-width: 100%;
    max-height: 440px;
    aspect-ratio: 3 / 4;
    object-fit: cover;
    border-radius: 12px;
    border: 1px solid rgba(216, 178, 124, 0.32);
    margin: 0 auto 16px;
    display: block;
  }

  .detail-name {
    font-size: 24px;
    font-weight: 700;
    color: #fff;
    margin: 0 0 8px;
  }

  .detail-base {
    color: rgba(255, 255, 255, 0.5);
    margin: 0 0 12px;
  }

  .detail-desc {
    color: rgba(255, 255, 255, 0.7);
    line-height: 1.8;
    margin: 0 0 16px;
  }

  .detail-stats {
    display: flex;
    justify-content: center;
    gap: 24px;
    color: rgba(255, 255, 255, 0.5);
    font-size: 13px;
  }

  .detail-svg-fallback {
    height: 190px;
    border-radius: 12px;
    background: radial-gradient(circle at center, rgba($accent-color, 0.14), rgba(14, 12, 24, 0.96));
    border: 1px solid $glass-border;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 16px;
  }

  .detail-recipe {
    margin-bottom: 18px;
    padding: 12px 14px;
    border-radius: 12px;
    background: rgba(255, 255, 255, 0.03);
    border: 1px solid $glass-border;

    .recipe-title {
      font-size: 12px;
      color: $accent-color;
      margin-bottom: 8px;
    }

    .recipe-tags {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 6px;
    }

    .paired-card-excerpt {
      margin: 0;
      font-size: 13px;
      line-height: 1.7;
      color: rgba(245, 239, 230, 0.85);
    }
  }
}

.cocktail-item.offline {
  opacity: 0.72;
}

.cocktail-svg-fallback {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  background: radial-gradient(circle at center, rgba($primary-color, 0.14), rgba(14, 12, 24, 0.98));
  color: $accent-color;
  font-size: 12px;
}

.fallback-glass-svg {
  width: 96px;
  height: 96px;
}

.status-pill {
  position: absolute;
  top: 10px;
  left: 10px;
  padding: 2px 9px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 500;
  background: rgba(52, 211, 153, 0.2);
  color: #34d399;
  backdrop-filter: blur(8px);

  &.hidden {
    background: rgba(248, 113, 113, 0.22);
    color: #f87171;
  }
}

.empty-wrap {
  padding: 56px 0;
}
</style>
