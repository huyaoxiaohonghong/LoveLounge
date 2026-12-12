<template>
  <div class="file-manager">
    <!-- Starlit Atelier Page Masthead -->
    <header class="file-masthead">
      <div>
        <div class="masthead-eyebrow">
          <span class="pulse-dot"></span>
          <span>MEDIA LIBRARY · ASSET REPOSITORY</span>
        </div>
        <h1 class="masthead-title">文件管理</h1>
        <p class="masthead-sub">统一管理图片、视频及 AI 生成素材的媒体文件中心</p>
      </div>

      <div class="masthead-actions">
        <div class="engine-pill">
          <CloudOutlined />
          <span>云端媒体库 · Asia/Shanghai (UTC+8)</span>
        </div>
      </div>
    </header>

    <!-- Uniform 4-Column KPI Strip -->
    <section class="file-kpi-strip" aria-label="媒体库统计">
      <div class="kpi-tile accent-gold">
        <div class="kpi-top">
          <span class="kpi-label">文件总数</span>
          <span class="kpi-icon gold"><FolderOutlined /></span>
        </div>
        <div class="kpi-value">{{ stats.totalFiles }}</div>
        <div class="kpi-foot">全部云端文件</div>
      </div>

      <div class="kpi-tile accent-emerald">
        <div class="kpi-top">
          <span class="kpi-label">总存储量</span>
          <span class="kpi-icon emerald"><CloudServerOutlined /></span>
        </div>
        <div class="kpi-value">{{ stats.totalSizeFormatted || '0 B' }}</div>
        <div class="kpi-foot">已占用媒体空间</div>
      </div>

      <div class="kpi-tile accent-rose">
        <div class="kpi-top">
          <span class="kpi-label">图片文件</span>
          <span class="kpi-icon rose"><PictureOutlined /></span>
        </div>
        <div class="kpi-value">{{ stats.imageFiles }}</div>
        <div class="kpi-foot">支持大图预览</div>
      </div>

      <div class="kpi-tile accent-amber">
        <div class="kpi-top">
          <span class="kpi-label">已归档素材</span>
          <span class="kpi-icon amber"><CloudUploadOutlined /></span>
        </div>
        <div class="kpi-value">{{ stats.r2Files }}</div>
        <div class="kpi-foot">已安全归档</div>
      </div>
    </section>

    <!-- Unified Table Container -->
    <section class="table-panel">
      <div class="table-toolbar">
        <div class="toolbar-group">
          <a-upload
            :show-upload-list="false"
            :custom-request="handleUpload"
            :multiple="true"
            accept="image/*,video/*,.pdf,.doc,.docx,.xls,.xlsx"
          >
            <a-button type="primary">
              <UploadOutlined /> 上传文件
            </a-button>
          </a-upload>

          <a-button type="primary" ghost @click="showAIGenerateModal">
            <RobotOutlined /> AI 生成图片
          </a-button>

          <a-popconfirm
            title="确定要永久删除选中的文件吗？"
            @confirm="handleBatchDelete"
            :disabled="selectedRowKeys.length === 0"
          >
            <a-button danger :disabled="selectedRowKeys.length === 0">
              <DeleteOutlined /> 批量删除 ({{ selectedRowKeys.length }})
            </a-button>
          </a-popconfirm>
        </div>

        <div class="toolbar-group">
          <a-input-search
            v-model:value="filterKeyword"
            placeholder="搜索文件名..."
            class="toolbar-search"
            allow-clear
            @search="handleSearch"
          />
          <a-select
            v-model:value="filterType"
            placeholder="文件类型"
            class="toolbar-select"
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
        </div>
      </div>

      <a-table
        :columns="columns"
        :data-source="dataList"
        :loading="loading"
        :scroll="{ x: 860 }"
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
                :width="56"
                :height="56"
                :preview="false"
                style="object-fit: cover; border-radius: 8px; cursor: pointer"
              />
              <div v-else class="file-icon">
                <VideoCameraOutlined v-if="isVideo(record.type)" style="font-size: 24px; color: #38bdf8" />
                <FilePdfOutlined v-else-if="isPdf(record.type)" style="font-size: 24px; color: #ef4444" />
                <FileOutlined v-else style="font-size: 24px; color: #94a3b8" />
              </div>
            </div>
          </template>

          <template v-if="column.key === 'info'">
            <div class="file-info">
              <div class="file-name" :title="record.originalName">{{ record.originalName }}</div>
              <div class="file-meta">
                <a-tag color="orange" size="small">云端存储</a-tag>
                <span class="file-size">{{ record.sizeFormatted }}</span>
              </div>
            </div>
          </template>

          <template v-if="column.key === 'type'">
            <a-tag :color="getTypeColor(record.type)">{{ getTypeLabel(record.type) }}</a-tag>
          </template>

          <template v-if="column.key === 'createTime'">
            <span class="time-cell">{{ record.createTime }}</span>
          </template>

          <template v-if="column.key === 'action'">
            <a-space size="small">
              <a-tooltip title="复制链接">
                <a-button type="text" size="small" aria-label="复制链接" @click="handleCopy(record)">
                  <CopyOutlined />
                </a-button>
              </a-tooltip>
              <a-tooltip title="打开/下载">
                <a-button type="text" size="small" aria-label="打开或下载" @click="handleDownload(record)">
                  <DownloadOutlined />
                </a-button>
              </a-tooltip>
              <a-popconfirm title="确定删除该文件？" @confirm="handleDelete(record)">
                <a-tooltip title="删除">
                  <a-button type="text" size="small" danger aria-label="删除文件">
                    <DeleteOutlined />
                  </a-button>
                </a-tooltip>
              </a-popconfirm>
            </a-space>
          </template>
        </template>
      </a-table>
    </section>

    <!-- 图片预览 Modal -->
    <a-modal v-model:open="previewVisible" :footer="null" width="80%" centered>
      <img :src="previewUrl" :alt="previewTitle || '文件预览'" style="width: 100%; max-height: 80vh; object-fit: contain" />
    </a-modal>

    <!-- AI 生成图片 Modal -->
    <a-modal
      v-model:open="aiGenerateVisible"
      title="🤖 AI 生成图片（自动归档至媒体库）"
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
          description="AI 生成的图片会自动保存并归档至媒体文件库中，便于随时在酒单与内容中选用。"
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
  { title: '预览', key: 'preview', width: 84 },
  { title: '文件信息', key: 'info', minWidth: 230 },
  { title: '存储路径', dataIndex: 'path', key: 'path', ellipsis: true },
  { title: '类型', key: 'type', width: 96 },
  { title: '上传时间 (UTC+8)', key: 'createTime', width: 200 },
  { title: '操作', key: 'action', width: 132, align: 'right' as const }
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
    message.success('文件上传成功')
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
  message.success('文件已删除')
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
    message.success('AI 图片生成成功并已归档至媒体库')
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
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.file-masthead {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 16px;
}

.masthead-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-family: $font-mono;
  font-size: 10px;
  letter-spacing: 0.24em;
  color: $primary-color;
  margin-bottom: 6px;

  .pulse-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: $primary-color;
    box-shadow: 0 0 8px rgba($primary-color, 0.7);
  }
}

.masthead-title {
  margin: 0;
  font-family: $font-serif;
  font-size: 26px;
  font-weight: 600;
  letter-spacing: 0.02em;
  color: $text-primary;
}

.masthead-sub {
  margin: 4px 0 0;
  font-size: 12.5px;
  color: $text-secondary;
}

.masthead-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.engine-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 7px 14px;
  border-radius: 8px;
  background: $bg-dark-2;
  border: 1px solid $border-color;
  font-family: $font-mono;
  font-size: 11.5px;
  color: $primary-color;
}

.file-kpi-strip {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
}

.kpi-tile {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-height: 126px;
  padding: 18px 20px;
  border-radius: 10px;
  background: $bg-dark-2;
  border: 1px solid $border-color;
  overflow: hidden;
  transition: border-color $transition-fast;

  &:hover {
    border-color: rgba($primary-color, 0.4);
  }

  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 2px;
    background: linear-gradient(90deg, rgba($primary-color, 0.72), rgba($primary-color, 0.2), transparent);
  }

  &.accent-emerald::before {
    background: linear-gradient(90deg, rgba($success-color, 0.78), rgba($primary-color, 0.2), transparent);
  }

  &.accent-rose::before {
    background: linear-gradient(90deg, rgba($secondary-color, 0.78), rgba($primary-color, 0.2), transparent);
  }

  &.accent-amber::before {
    background: linear-gradient(90deg, rgba(#f59e0b, 0.78), rgba($primary-color, 0.2), transparent);
  }

  .kpi-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .kpi-label {
    font-size: 12.5px;
    font-weight: 500;
    color: $text-secondary;
  }

  .kpi-icon {
    width: 28px;
    height: 28px;
    border-radius: 7px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 14px;
    background: $bg-dark-3;
    border: 1px solid $border-color;

    &.gold {
      color: $primary-color;
    }

    &.emerald {
      color: $success-color;
    }

    &.rose {
      color: $secondary-color;
    }

    &.amber {
      color: #f59e0b;
    }
  }

  .kpi-value {
    font-family: $font-mono;
    font-size: 27px;
    font-weight: 600;
    line-height: 1.15;
    color: $text-primary;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    margin: 10px 0 6px;
  }

  .kpi-foot {
    font-family: $font-mono;
    font-size: 11px;
    color: $text-muted;
  }
}

.table-panel {
  background: $bg-dark-2;
  border: 1px solid $border-color;
  border-radius: 10px;
  padding: 18px 20px;
}

.table-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 16px;
}

.toolbar-group {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

.toolbar-search {
  width: 220px;
  max-width: 100%;
}

.toolbar-select {
  width: 124px;
}

.file-preview {
  width: 56px;
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  background: $bg-dark-3;
  border: 1px solid $border-color;
  overflow: hidden;
  cursor: pointer;
}

.file-info {
  min-width: 0;

  .file-name {
    font-weight: 500;
    color: $text-primary;
    margin-bottom: 5px;
    word-break: break-word;
  }

  .file-meta {
    display: flex;
    align-items: center;
    gap: 8px;
    font-family: $font-mono;
    font-size: 11.5px;
    color: $text-muted;
  }
}

.time-cell {
  font-family: $font-mono;
  font-size: 12.5px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  color: $text-secondary;
}

@media (max-width: 1024px) {
  .file-kpi-strip {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 560px) {
  .file-kpi-strip {
    grid-template-columns: 1fr;
  }

  .toolbar-search {
    width: 100%;
  }
}
</style>
