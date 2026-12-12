<template>
  <div class="file-manager">
    <a-page-header title="文件管理" sub-title="基于 Cloudflare R2 对象存储的边缘文件中心">
      <template #extra>
        <a-tag color="orange">
          <CloudOutlined /> 存储引擎: Cloudflare R2
        </a-tag>
      </template>
    </a-page-header>

    <!-- 统计卡片 -->
    <div class="stats-cards">
      <a-row :gutter="[16, 16]">
        <a-col :xs="12" :sm="12" :md="6">
          <a-card class="stat-card">
            <a-statistic title="文件总数" :value="stats.totalFiles" :value-style="{ color: '#6366f1' }">
              <template #prefix><FolderOutlined /></template>
            </a-statistic>
          </a-card>
        </a-col>
        <a-col :xs="12" :sm="12" :md="6">
          <a-card class="stat-card">
            <a-statistic title="总存储量" :value="stats.totalSizeFormatted || '0 B'" :value-style="{ color: '#10b981' }">
              <template #prefix><CloudServerOutlined /></template>
            </a-statistic>
          </a-card>
        </a-col>
        <a-col :xs="12" :sm="12" :md="6">
          <a-card class="stat-card">
            <a-statistic title="图片文件" :value="stats.imageFiles" :value-style="{ color: '#a855f7' }">
              <template #prefix><PictureOutlined /></template>
            </a-statistic>
          </a-card>
        </a-col>
        <a-col :xs="12" :sm="12" :md="6">
          <a-card class="stat-card">
            <a-statistic title="R2 对象数" :value="stats.r2Files" :value-style="{ color: '#f97316' }">
              <template #prefix><CloudUploadOutlined /></template>
            </a-statistic>
          </a-card>
        </a-col>
      </a-row>
    </div>

    <!-- 工具栏 -->
    <div class="table-toolbar">
      <a-space>
        <a-upload
          :show-upload-list="false"
          :custom-request="handleUpload"
          :multiple="true"
          accept="image/*,video/*,.pdf,.doc,.docx,.xls,.xlsx"
        >
          <a-button type="primary">
            <UploadOutlined /> 上传至 R2
          </a-button>
        </a-upload>

        <a-button type="primary" ghost @click="showAIGenerateModal">
          <RobotOutlined /> AI 生成图片
        </a-button>

        <a-popconfirm
          title="确定要从 Cloudflare R2 中永久删除选中的文件吗？"
          @confirm="handleBatchDelete"
          :disabled="selectedRowKeys.length === 0"
        >
          <a-button danger :disabled="selectedRowKeys.length === 0">
            <DeleteOutlined /> 批量删除 ({{ selectedRowKeys.length }})
          </a-button>
        </a-popconfirm>
      </a-space>

      <a-space>
        <a-input-search
          v-model:value="filterKeyword"
          placeholder="搜索文件名..."
          style="width: 200px"
          allow-clear
          @search="handleSearch"
        />
        <a-select
          v-model:value="filterType"
          placeholder="文件类型"
          style="width: 120px"
          allow-clear
          @change="handleSearch"
        >
          <a-select-option value="image">图片</a-select-option>
          <a-select-option value="video">视频</a-select-option>
          <a-select-option value="application">文档</a-select-option>
        </a-select>
        <a-button @click="loadData">
          <ReloadOutlined /> 刷新
        </a-button>
      </a-space>
    </div>

    <!-- 文件表格 -->
    <a-table
      :columns="columns"
      :data-source="dataList"
      :loading="loading"
      :scroll="{ x: 800 }"
      row-key="id"
      :pagination="pagination"
      :row-selection="{ selectedRowKeys, onChange: onSelectChange }"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'preview'">
          <div class="file-preview" @click="handlePreview(record)">
            <a-image
              v-if="isImage(record.type)"
              :src="resolveAssetUrl(record.thumbnailUrl || record.url)"
              :width="60"
              :height="60"
              :preview="false"
              style="object-fit: cover; border-radius: 8px; cursor: pointer"
            />
            <div v-else class="file-icon">
              <VideoCameraOutlined v-if="isVideo(record.type)" style="font-size: 28px; color: #38bdf8" />
              <FilePdfOutlined v-else-if="isPdf(record.type)" style="font-size: 28px; color: #ef4444" />
              <FileOutlined v-else style="font-size: 28px; color: #94a3b8" />
            </div>
          </div>
        </template>

        <template v-if="column.key === 'info'">
          <div class="file-info">
            <div class="file-name" :title="record.originalName">{{ record.originalName }}</div>
            <div class="file-meta">
              <a-tag color="orange" size="small">Cloudflare R2</a-tag>
              <span class="file-size">{{ record.sizeFormatted }}</span>
            </div>
          </div>
        </template>

        <template v-if="column.key === 'type'">
          <a-tag :color="getTypeColor(record.type)">{{ getTypeLabel(record.type) }}</a-tag>
        </template>

        <template v-if="column.key === 'action'">
          <a-space>
            <a-tooltip title="复制链接">
              <a-button type="text" size="small" @click="handleCopy(record)">
                <CopyOutlined />
              </a-button>
            </a-tooltip>
            <a-tooltip title="打开/下载">
              <a-button type="text" size="small" @click="handleDownload(record)">
                <DownloadOutlined />
              </a-button>
            </a-tooltip>
            <a-popconfirm title="确定删除该文件？" @confirm="handleDelete(record)">
              <a-tooltip title="删除">
                <a-button type="text" size="small" danger>
                  <DeleteOutlined />
                </a-button>
              </a-tooltip>
            </a-popconfirm>
          </a-space>
        </template>
      </template>
    </a-table>

    <!-- 图片预览 Modal -->
    <a-modal v-model:open="previewVisible" :footer="null" width="80%" centered>
      <img :src="previewUrl" :alt="previewTitle || '文件预览'" style="width: 100%; max-height: 80vh; object-fit: contain" />
    </a-modal>

    <!-- AI 生成图片 Modal -->
    <a-modal
      v-model:open="aiGenerateVisible"
      title="🤖 AI 生成图片（自动存入 Cloudflare R2）"
      @ok="handleAIGenerate"
      :confirm-loading="aiGenerating"
      width="600px"
    >
      <a-form layout="vertical">
        <a-form-item label="图片描述" required>
          <a-textarea
            v-model:value="aiPrompt"
            placeholder="请描述你想要生成的图片，例如：一杯带有玫瑰花瓣的粉红色鸡尾酒，背景是浪漫的霓虹夜景..."
            :rows="4"
          />
        </a-form-item>
        <a-alert
          message="提示"
          description="AI 生成的图片会直接由 Workers 写入 Cloudflare R2 对象存储，并自动归档至文件管理中。"
          type="info"
          show-icon
        />
      </a-form>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { message } from 'ant-design-vue'
import {
  CloudOutlined,
  FolderOutlined,
  CloudServerOutlined,
  PictureOutlined,
  CloudUploadOutlined,
  UploadOutlined,
  RobotOutlined,
  DeleteOutlined,
  ReloadOutlined,
  CopyOutlined,
  DownloadOutlined,
  VideoCameraOutlined,
  FilePdfOutlined,
  FileOutlined
} from '@ant-design/icons-vue'
import {
  getFileList,
  getFileStats,
  uploadFile,
  deleteFile,
  deleteFileBatch,
  generateAIImage
} from '@/api/file'
import { resolveAssetUrl } from '@/utils/request'
import type { CmsFile, FileStats } from '@/types'

const loading = ref(false)
const dataList = ref<CmsFile[]>([])
const selectedRowKeys = ref<number[]>([])
const filterType = ref<string>()
const filterKeyword = ref('')
const pagination = reactive({ current: 1, pageSize: 10, total: 0, showSizeChanger: true })

const stats = reactive<FileStats>({
  totalFiles: 0,
  totalSize: 0,
  totalSizeFormatted: '0 B',
  r2Files: 0,
  imageFiles: 0,
  videoFiles: 0,
  otherFiles: 0
})

const previewVisible = ref(false)
const previewUrl = ref('')
const previewTitle = ref('')

const aiGenerateVisible = ref(false)
const aiGenerating = ref(false)
const aiPrompt = ref('')

const columns = [
  { title: '预览', key: 'preview', width: 90 },
  { title: '文件信息', key: 'info' },
  { title: 'R2 Key', dataIndex: 'path', key: 'path', ellipsis: true },
  { title: '类型', key: 'type', width: 100 },
  { title: '上传时间', dataIndex: 'createTime', key: 'createTime', width: 180 },
  { title: '操作', key: 'action', width: 150 }
]

const isImage = (t?: string) => Boolean(t?.startsWith('image/'))
const isVideo = (t?: string) => Boolean(t?.startsWith('video/'))
const isPdf = (t?: string) => t === 'application/pdf'

const getTypeLabel = (t?: string) => {
  if (isImage(t)) return '图片'
  if (isVideo(t)) return '视频'
  if (isPdf(t)) return 'PDF'
  return '其他'
}

const getTypeColor = (t?: string) => {
  if (isImage(t)) return 'purple'
  if (isVideo(t)) return 'blue'
  if (isPdf(t)) return 'red'
  return 'default'
}

async function loadStats() {
  try {
    const res = await getFileStats()
    Object.assign(stats, res.data)
  } catch (e) {
    console.error(e)
  }
}

async function loadData() {
  loading.value = true
  try {
    const res = await getFileList({
      current: pagination.current,
      size: pagination.pageSize,
      type: filterType.value,
      keyword: filterKeyword.value || undefined
    })
    dataList.value = res.data.records || []
    pagination.total = res.data.total || 0
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  pagination.current = 1
  loadData()
}

function handleTableChange(pag: any) {
  pagination.current = pag.current
  pagination.pageSize = pag.pageSize
  loadData()
}

function onSelectChange(keys: (string | number)[]) {
  selectedRowKeys.value = keys as number[]
}

async function handleUpload(options: any) {
  try {
    await uploadFile(options.file)
    message.success('文件已上传至 Cloudflare R2')
    options.onSuccess?.({})
    loadData()
    loadStats()
  } catch (e) {
    options.onError?.(e)
  }
}

function handlePreview(record: CmsFile) {
  if (isImage(record.type)) {
    previewTitle.value = record.originalName || '文件预览'
    previewUrl.value = resolveAssetUrl(record.url)
    previewVisible.value = true
  } else {
    window.open(resolveAssetUrl(record.url), '_blank', 'noopener,noreferrer')
  }
}

async function handleCopy(record: CmsFile) {
  const fullUrl = resolveAssetUrl(record.url)
  const absolute = fullUrl.startsWith('http') ? fullUrl : `${window.location.origin}${fullUrl}`
  try {
    await navigator.clipboard.writeText(absolute)
    message.success('文件链接已复制')
  } catch {
    message.warning('复制失败，请手动复制链接')
  }
}

function handleDownload(record: CmsFile) {
  window.open(resolveAssetUrl(record.url), '_blank', 'noopener,noreferrer')
}

async function handleDelete(record: CmsFile) {
  await deleteFile(record.id)
  message.success('文件已从 R2 删除')
  loadData()
  loadStats()
}

async function handleBatchDelete() {
  if (selectedRowKeys.value.length === 0) return
  await deleteFileBatch(selectedRowKeys.value)
  selectedRowKeys.value = []
  message.success('批量删除成功')
  loadData()
  loadStats()
}

function showAIGenerateModal() {
  aiPrompt.value = ''
  aiGenerateVisible.value = true
}

async function handleAIGenerate() {
  if (!aiPrompt.value.trim()) {
    message.warning('请输入图片描述')
    return
  }
  aiGenerating.value = true
  try {
    await generateAIImage(aiPrompt.value.trim())
    message.success('AI 图片生成成功并已保存至 R2')
    aiGenerateVisible.value = false
    loadData()
    loadStats()
  } finally {
    aiGenerating.value = false
  }
}

onMounted(() => {
  loadStats()
  loadData()
})
</script>

<style lang="scss" scoped>
.file-manager {
  .stats-cards {
    margin-bottom: 20px;
  }

  .table-toolbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 12px;
    margin-bottom: 16px;
  }

  .file-preview {
    width: 60px;
    height: 60px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 8px;
    background: rgba(255, 255, 255, 0.04);
    cursor: pointer;
  }

  .file-info {
    .file-name {
      font-weight: 500;
      margin-bottom: 4px;
    }

    .file-meta {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 12px;
      color: rgba(255, 255, 255, 0.55);
    }
  }
}
</style>
