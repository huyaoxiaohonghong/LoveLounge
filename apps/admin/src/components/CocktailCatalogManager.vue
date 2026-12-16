<template>
  <div class="catalog-manager">
    <div class="catalog-toolbar">
      <div class="catalog-desc">
        {{
          mode === 'base'
            ? '管理微醺酒馆的馆藏基酒，保存后即时同步至客户端「基酒风味图鉴」。'
            : '管理调酒器与配方手记所使用的果汁、糖浆、气泡水及点缀装饰物。'
        }}
      </div>
      <a-space>
        <a-button @click="loadList">
          <MicroIcon name="reload" /> 刷新
        </a-button>
        <a-button type="primary" @click="openCreate">
          <MicroIcon name="plus" /> {{ mode === 'base' ? '新增基酒' : '新增配料' }}
        </a-button>
      </a-space>
    </div>

    <a-table
      :columns="columns"
      :data-source="rows"
      :loading="loading"
      :scroll="{ x: 840 }"
      :pagination="false"
      row-key="id"
      size="middle"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'name'">
          <div class="swatch-cell">
            <span class="swatch-dot" :style="{ background: record.color || '#E6B87D' }"></span>
            <div>
              <div class="item-zh">{{ record.name }}</div>
              <div class="item-en">{{ record.nameEn || record.type }}</div>
            </div>
          </div>
        </template>

        <template v-if="column.key === 'type'">
          <a-tag color="gold">{{ getTypeLabel(record.type) }}</a-tag>
        </template>

        <template v-if="column.key === 'alcoholContent'">
          <span class="abv-num">{{ record.alcoholContent }}% ABV</span>
        </template>

        <template v-if="column.key === 'status'">
          <a-switch
            :checked="record.status === 1"
            checked-children="启用"
            un-checked-children="停用"
            @change="(checked: boolean) => handleToggleStatus(record, checked)"
          />
        </template>

        <template v-if="column.key === 'action'">
          <a-space>
            <a-button type="link" size="small" @click="openEdit(record)">编辑</a-button>
            <a-popconfirm
              :title="mode === 'base' ? '确定删除该基酒？（已被特调引用的基酒不可删除）' : '确定删除该配料？'"
              @confirm="handleDelete(record.id)"
            >
              <a-button type="link" size="small" danger>删除</a-button>
            </a-popconfirm>
          </a-space>
        </template>
      </template>
    </a-table>

    <!-- Create / Edit Modal -->
    <a-modal
      v-model:open="modalOpen"
      :title="isEdit ? (mode === 'base' ? '编辑基酒' : '编辑配料') : mode === 'base' ? '新增基酒' : '新增配料'"
      :confirm-loading="saving"
      width="560px"
      @ok="handleSave"
    >
      <a-form :model="form" layout="vertical">
        <a-row :gutter="14">
          <a-col :span="12">
            <a-form-item label="中文名称" required>
              <a-input v-model:value="form.name" :placeholder="mode === 'base' ? '如：梅子酒' : '如：接骨木花糖浆'" />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="英文名称">
              <a-input v-model:value="form.nameEn" :placeholder="mode === 'base' ? '如：Umeshu' : '如：Elderflower Syrup'" />
            </a-form-item>
          </a-col>
        </a-row>

        <a-row :gutter="14">
          <a-col :span="12">
            <a-form-item label="类型编码" required>
              <a-select v-if="mode === 'ingredient'" v-model:value="form.type" placeholder="选择分类">
                <a-select-option value="juice">果汁 (juice)</a-select-option>
                <a-select-option value="syrup">糖浆/利口酒 (syrup)</a-select-option>
                <a-select-option value="soda">碳酸/气泡水 (soda)</a-select-option>
                <a-select-option value="herb">香草/香料 (herb)</a-select-option>
                <a-select-option value="fruit">水果装饰 (fruit)</a-select-option>
                <a-select-option value="other">其他 (other)</a-select-option>
              </a-select>
              <a-input v-else v-model:value="form.type" placeholder="如：gin / whiskey / liqueur" />
            </a-form-item>
          </a-col>

          <a-col v-if="mode === 'base'" :span="12">
            <a-form-item label="酒精度 (% ABV)">
              <a-input-number v-model:value="form.alcoholContent" :min="0" :max="96" :step="0.5" style="width: 100%" />
            </a-form-item>
          </a-col>

          <a-col v-else :span="12">
            <a-form-item label="排序权重（越小越靠前）">
              <a-input-number v-model:value="form.sort" :min="0" style="width: 100%" />
            </a-form-item>
          </a-col>
        </a-row>

        <a-row :gutter="14">
          <a-col :span="12">
            <a-form-item label="风味代表色 (HEX)">
              <div class="color-input-row">
                <input v-model="form.color" type="color" class="native-color" />
                <a-input v-model:value="form.color" placeholder="#E6B87D" />
              </div>
            </a-form-item>
          </a-col>
          <a-col v-if="mode === 'base'" :span="12">
            <a-form-item label="排序权重（越小越靠前）">
              <a-input-number v-model:value="form.sort" :min="0" style="width: 100%" />
            </a-form-item>
          </a-col>
          <a-col v-else :span="12">
            <a-form-item label="启用状态">
              <a-radio-group v-model:value="form.status">
                <a-radio :value="1">启用</a-radio>
                <a-radio :value="0">停用</a-radio>
              </a-radio-group>
            </a-form-item>
          </a-col>
        </a-row>

        <a-form-item v-if="mode === 'base'" label="启用状态">
          <a-radio-group v-model:value="form.status">
            <a-radio :value="1">启用（公开展示于基酒图鉴）</a-radio>
            <a-radio :value="0">停用</a-radio>
          </a-radio-group>
        </a-form-item>

        <a-form-item label="风味简介">
          <a-textarea v-model:value="form.description" :rows="3" placeholder="描述风味特征、香气与适用场景..." />
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { message } from 'ant-design-vue'
import MicroIcon from '@/components/MicroIcon.vue'
import {
  createCocktailBase,
  createCocktailIngredient,
  deleteCocktailBase,
  deleteCocktailIngredient,
  getCocktailBases,
  getCocktailIngredients,
  updateCocktailBase,
  updateCocktailIngredient,
  type CocktailBase,
  type CocktailIngredient
} from '@/api/cocktail'

const props = defineProps<{
  mode: 'base' | 'ingredient'
}>()

const emit = defineEmits<{
  (e: 'changed'): void
}>()

const loading = ref(false)
const saving = ref(false)
const modalOpen = ref(false)
const isEdit = ref(false)
const rows = ref<Array<CocktailBase | CocktailIngredient>>([])

const form = reactive({
  id: undefined as number | undefined,
  name: '',
  nameEn: '',
  type: '',
  description: '',
  color: '#E6B87D',
  alcoholContent: 40,
  sort: 10,
  status: 1
})

const columns = computed(() => {
  if (props.mode === 'base') {
    return [
      { title: '基酒名称', key: 'name', width: 200 },
      { title: '类型', key: 'type', width: 110 },
      { title: '酒精度', key: 'alcoholContent', width: 110 },
      { title: '风味描述', dataIndex: 'description', key: 'description', ellipsis: true },
      { title: '排序', dataIndex: 'sort', key: 'sort', width: 75 },
      { title: '状态', key: 'status', width: 95 },
      { title: '操作', key: 'action', width: 130 }
    ]
  }
  return [
    { title: '配料名称', key: 'name', width: 200 },
    { title: '分类', key: 'type', width: 110 },
    { title: '风味说明', dataIndex: 'description', key: 'description', ellipsis: true },
    { title: '排序', dataIndex: 'sort', key: 'sort', width: 75 },
    { title: '状态', key: 'status', width: 95 },
    { title: '操作', key: 'action', width: 130 }
  ]
})

function getTypeLabel(type: string) {
  const map: Record<string, string> = {
    juice: '果汁',
    syrup: '糖浆',
    soda: '气泡水',
    herb: '香草',
    fruit: '水果装饰',
    other: '其他'
  }
  return map[type] || type
}

async function loadList() {
  loading.value = true
  try {
    const res =
      props.mode === 'base'
        ? await getCocktailBases(true)
        : await getCocktailIngredients(true)
    rows.value = res.data || []
  } finally {
    loading.value = false
  }
}

function openCreate() {
  isEdit.value = false
  Object.assign(form, {
    id: undefined,
    name: '',
    nameEn: '',
    type: props.mode === 'ingredient' ? 'juice' : 'liqueur',
    description: '',
    color: props.mode === 'base' ? '#E6B87D' : '#90EE90',
    alcoholContent: 40,
    sort: (rows.value.length + 1) * 5,
    status: 1
  })
  modalOpen.value = true
}

function openEdit(record: CocktailBase | CocktailIngredient) {
  isEdit.value = true
  Object.assign(form, {
    id: record.id,
    name: record.name,
    nameEn: record.nameEn || '',
    type: record.type || '',
    description: record.description || '',
    color: record.color || '#E6B87D',
    alcoholContent: 'alcoholContent' in record ? record.alcoholContent : 40,
    sort: record.sort ?? 0,
    status: record.status ?? 1
  })
  modalOpen.value = true
}

async function handleSave() {
  if (!form.name.trim() || !form.type.trim()) {
    message.warning('请填写完整的名称和类型编码')
    return
  }
  saving.value = true
  try {
    if (props.mode === 'base') {
      const payload = {
        name: form.name.trim(),
        nameEn: form.nameEn.trim(),
        type: form.type.trim(),
        description: form.description.trim(),
        color: form.color.trim() || '#E6B87D',
        alcoholContent: Number(form.alcoholContent) || 0,
        sort: Number(form.sort) || 0,
        status: form.status
      }
      if (isEdit.value && form.id) {
        await updateCocktailBase(form.id, payload)
        message.success('基酒已更新')
      } else {
        await createCocktailBase(payload)
        message.success('基酒已新增')
      }
    } else {
      const payload = {
        name: form.name.trim(),
        nameEn: form.nameEn.trim(),
        type: form.type.trim(),
        description: form.description.trim(),
        color: form.color.trim() || '#FFFFFF',
        sort: Number(form.sort) || 0,
        status: form.status
      }
      if (isEdit.value && form.id) {
        await updateCocktailIngredient(form.id, payload)
        message.success('配料已更新')
      } else {
        await createCocktailIngredient(payload)
        message.success('配料已新增')
      }
    }
    modalOpen.value = false
    await loadList()
    emit('changed')
  } finally {
    saving.value = false
  }
}

async function handleToggleStatus(record: CocktailBase | CocktailIngredient, checked: boolean) {
  const nextStatus = checked ? 1 : 0
  if (props.mode === 'base') {
    await updateCocktailBase(record.id, { status: nextStatus })
  } else {
    await updateCocktailIngredient(record.id, { status: nextStatus })
  }
  record.status = nextStatus
  message.success(`已${checked ? '启用' : '停用'}「${record.name}」`)
  emit('changed')
}

async function handleDelete(id: number) {
  if (props.mode === 'base') {
    await deleteCocktailBase(id)
  } else {
    await deleteCocktailIngredient(id)
  }
  message.success('删除成功')
  await loadList()
  emit('changed')
}

onMounted(() => loadList())
</script>

<style lang="scss" scoped>
@use '@/styles/variables' as *;

.catalog-manager {
  background: linear-gradient(160deg, rgba(24, 20, 36, 0.92), rgba(15, 13, 24, 0.96));
  border: 1px solid $glass-border;
  border-radius: 18px;
  padding: 20px 24px;
}

.catalog-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 18px;

  .catalog-desc {
    font-size: 13px;
    color: $text-secondary;
  }
}

.swatch-cell {
  display: flex;
  align-items: center;
  gap: 10px;

  .swatch-dot {
    width: 14px;
    height: 14px;
    border-radius: 50%;
    border: 1px solid rgba(255, 255, 255, 0.35);
    flex-shrink: 0;
  }

  .item-zh {
    font-weight: 500;
    color: $text-primary;
  }

  .item-en {
    font-size: 11.5px;
    color: $text-muted;
  }
}

.abv-num {
  font-variant-numeric: tabular-nums;
  color: $accent-color;
  font-weight: 500;
}

.color-input-row {
  display: flex;
  align-items: center;
  gap: 8px;

  .native-color {
    width: 38px;
    height: 32px;
    border: 1px solid $glass-border;
    border-radius: 8px;
    background: transparent;
    cursor: pointer;
    padding: 2px;
  }
}
</style>
