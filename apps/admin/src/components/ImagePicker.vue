<template>
  <a-modal
    v-model:open="visible"
    title="选择图片"
    width="800px"
    @ok="handleConfirm"
    :okButtonProps="{ disabled: !selectedFile }"
  >
    <!-- 工具栏 -->
    <div class="picker-toolbar">
      <a-input-search
        placeholder="搜索图片..."
        style="width: 200px"
        @search="handleSearch"
        allowClear
      />
      <a-button @click="loadFiles">
        <MicroIcon name="reload" /> 刷新
      </a-button>
    </div>

    <!-- 图片网格 -->
    <a-spin :spinning="loading">
      <div class="image-grid">
        <div
          v-for="file in imageFiles"
          :key="file.id"
          class="image-item"
          :class="{ selected: selectedFile?.id === file.id }"
          @click="selectFile(file)"
        >
          <img :src="resolveAssetUrl(file.thumbnailUrl || file.url)" :alt="file.originalName" />
          <div class="image-name">{{ file.originalName }}</div>
        </div>
        <div v-if="!loading && imageFiles.length === 0" class="grid-empty">
          <a-empty description="媒体图库暂无图片" />
        </div>
      </div>
    </a-spin>

    <!-- 分页 -->
    <div class="picker-pagination">
      <a-pagination
        v-model:current="pagination.current"
        :total="pagination.total"
        :pageSize="pagination.pageSize"
        size="small"
        @change="handlePageChange"
      />
    </div>

    <!-- 预览选中的图片 -->
    <div class="selected-preview" v-if="selectedFile">
      <div class="preview-label">已选择:</div>
      <img :src="resolveAssetUrl(selectedFile.url)" class="preview-image" />
      <div class="preview-info">
        <div>{{ selectedFile.originalName }}</div>
        <div class="preview-size">{{ selectedFile.sizeFormatted }}</div>
      </div>
    </div>
  </a-modal>
</template>

<script setup lang="ts">
import { ref, reactive, watch } from 'vue'
import MicroIcon from '@/components/MicroIcon.vue'
import { getFileList } from '@/api/file'
import { resolveAssetUrl } from '@/utils/request'
import type { CmsFile } from '@/types'

interface Props {
  open: boolean
}

const props = defineProps<Props>()
const emit = defineEmits<{
  'update:open': [value: boolean]
  'select': [file: CmsFile]
}>()

const visible = ref(false)
const loading = ref(false)
const searchKeyword = ref('')
const imageFiles = ref<CmsFile[]>([])
const selectedFile = ref<CmsFile | null>(null)
const pagination = reactive({
  current: 1,
  pageSize: 12,
  total: 0
})

// 监听 open prop
watch(() => props.open, (val) => {
  visible.value = val
  if (val) {
    selectedFile.value = null
    loadFiles()
  }
})

// 同步 visible 到 parent
watch(visible, (val) => {
  emit('update:open', val)
})

async function loadFiles() {
  loading.value = true
  try {
    const res: any = await getFileList({
      current: pagination.current,
      size: pagination.pageSize,
      type: 'image',
      keyword: searchKeyword.value || undefined
    })
    const data = res.data || res
    imageFiles.value = data.records || []
    pagination.total = data.total || 0
  } catch (e) {
    console.error('Failed to load files', e)
  } finally {
    loading.value = false
  }
}

function handleSearch(value: string) {
  searchKeyword.value = value
  pagination.current = 1
  loadFiles()
}

function handlePageChange(page: number) {
  pagination.current = page
  loadFiles()
}

function selectFile(file: CmsFile) {
  selectedFile.value = file
}

function handleConfirm() {
  if (selectedFile.value) {
    emit('select', selectedFile.value)
  }
  visible.value = false
}
</script>

<style lang="scss" scoped>
.picker-toolbar {
  display: flex;
  justify-content: space-between;
  margin-bottom: 16px;
}

.image-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
  max-height: 400px;
  overflow-y: auto;
  padding: 4px;
}

.grid-empty {
  grid-column: 1 / -1;
  padding: 28px 0;
}

.image-item {
  position: relative;
  aspect-ratio: 1;
  border-radius: 10px;
  overflow: hidden;
  cursor: pointer;
  border: 2px solid rgba(230, 184, 125, 0.14);
  transition: all 0.2s;

  &:hover {
    border-color: rgba(230, 184, 125, 0.55);
  }

  &.selected {
    border-color: #e86a92;
    box-shadow: 0 0 0 2px rgba(232, 106, 146, 0.28);
  }

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .image-name {
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    padding: 4px 8px;
    background: rgba(9, 8, 15, 0.78);
    color: #f5efe6;
    font-size: 11px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
}

.picker-pagination {
  display: flex;
  justify-content: center;
  margin-top: 16px;
}

.selected-preview {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 16px;
  padding: 12px;
  background: rgba(232, 106, 146, 0.1);
  border: 1px solid rgba(230, 184, 125, 0.22);
  border-radius: 10px;

  .preview-label {
    color: rgba(255, 255, 255, 0.6);
    font-size: 13px;
  }

  .preview-image {
    width: 60px;
    height: 60px;
    object-fit: cover;
    border-radius: 6px;
  }

  .preview-info {
    flex: 1;
    
    .preview-size {
      font-size: 12px;
      color: rgba(255, 255, 255, 0.5);
    }
  }
}
</style>
