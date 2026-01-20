<template>
  <div class="file-manager">
    <a-page-header title="文件管理" sub-title="管理存储在 Bitiful 对象存储的文件">
      <template #extra>
        <a-space>
          <a-tag color="blue">
            <CloudOutlined /> 存储: {{ storageType }}
          </a-tag>
        </a-space>
      </template>
    </a-page-header>

    <!-- 统计卡片 -->
    <div class="stats-cards">
      <a-row :gutter="16">
        <a-col :span="6">
          <a-card class="stat-card">
            <a-statistic title="文件总数" :value="stats.totalFiles" :value-style="{ color: '#1890ff' }">
              <template #prefix><FolderOutlined /></template>
            </a-statistic>
          </a-card>
        </a-col>
        <a-col :span="6">
          <a-card class="stat-card">
            <a-statistic title="总存储量" :value="stats.totalSizeFormatted || '0 B'" :value-style="{ color: '#52c41a' }">
              <template #prefix><CloudServerOutlined /></template>
            </a-statistic>
          </a-card>
        </a-col>
        <a-col :span="6">
          <a-card class="stat-card">
            <a-statistic title="图片文件" :value="stats.imageFiles" :value-style="{ color: '#722ed1' }">
              <template #prefix><PictureOutlined /></template>
            </a-statistic>
          </a-card>
        </a-col>
        <a-col :span="6">
          <a-card class="stat-card">
            <a-statistic title="Bitiful存储" :value="stats.bitifulFiles" :value-style="{ color: '#fa8c16' }">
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
            <UploadOutlined /> 上传文件
          </a-button>
        </a-upload>

        <a-button type="primary" ghost @click="showAIGenerateModal">
          <RobotOutlined /> AI 生成图片
        </a-button>

        <a-popconfirm 
          title="确定要删除选中的文件吗？" 
          @confirm="handleBatchDelete"
          :disabled="selectedRowKeys.length === 0"
        >
          <a-button danger :disabled="selectedRowKeys.length === 0">
            <DeleteOutlined /> 批量删除 ({{ selectedRowKeys.length }})
          </a-button>
        </a-popconfirm>
      </a-space>

      <a-space>
        <a-select 
          v-model:value="filterType" 
          placeholder="文件类型" 
          style="width: 120px" 
          allowClear
          @change="loadData"
        >
          <a-select-option value="image">图片</a-select-option>
          <a-select-option value="video">视频</a-select-option>
          <a-select-option value="application">文档</a-select-option>
        </a-select>

        <a-select 
          v-model:value="filterStorageType" 
          placeholder="存储类型" 
          style="width: 120px" 
          allowClear
          @change="loadData"
        >
          <a-select-option value="bitiful">Bitiful</a-select-option>
          <a-select-option value="local">本地</a-select-option>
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
              :src="record.thumbnailUrl || record.url" 
              :width="60" 
              :height="60" 
              :preview="false"
              style="object-fit: cover; border-radius: 8px; cursor: pointer" 
            />
            <div v-else class="file-icon">
              <VideoCameraOutlined v-if="isVideo(record.type)" style="font-size: 28px; color: #1890ff" />
              <FilePdfOutlined v-else-if="isPdf(record.type)" style="font-size: 28px; color: #ff4d4f" />
              <FileOutlined v-else style="font-size: 28px; color: #999" />
            </div>
          </div>
        </template>

        <template v-if="column.key === 'info'">
          <div class="file-info">
            <div class="file-name" :title="record.originalName">{{ record.originalName }}</div>
            <div class="file-meta">
              <a-tag :color="record.storageType === 'bitiful' ? 'orange' : 'blue'" size="small">
                {{ record.storageType === 'bitiful' ? 'Bitiful' : '本地' }}
              </a-tag>
              <span class="file-size">{{ record.sizeFormatted || formatSize(record.size) }}</span>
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
            <a-tooltip title="预览/下载">
              <a-button type="text" size="small" @click="handleDownload(record)">
                <DownloadOutlined />
              </a-button>
            </a-tooltip>
            <a-tooltip v-if="isImage(record.type) && record.storageType === 'bitiful'" title="图片处理">
              <a-button type="text" size="small" @click="showImageProcess(record)">
                <ScissorOutlined />
              </a-button>
            </a-tooltip>
            <a-popconfirm title="确定要删除该文件吗？" @confirm="handleDelete(record)">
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
      <img :src="previewUrl" style="width: 100%; max-height: 80vh; object-fit: contain" />
    </a-modal>

    <!-- 图片处理 Modal -->
    <a-modal 
      v-model:open="imageProcessVisible" 
      title="图片处理 (Bitiful CoreIX)" 
      @ok="handleImageProcess"
      width="600px"
    >
      <a-form layout="vertical">
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="缩放宽度">
              <a-input-number v-model:value="imageProcessParams.width" :min="1" :max="4096" placeholder="自动" style="width: 100%" />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="缩放高度">
              <a-input-number v-model:value="imageProcessParams.height" :min="1" :max="4096" placeholder="自动" style="width: 100%" />
            </a-form-item>
          </a-col>
        </a-row>
        <a-form-item label="输出格式">
          <a-radio-group v-model:value="imageProcessParams.format">
            <a-radio-button value="">原格式</a-radio-button>
            <a-radio-button value="webp">WebP</a-radio-button>
            <a-radio-button value="jpg">JPG</a-radio-button>
            <a-radio-button value="png">PNG</a-radio-button>
          </a-radio-group>
        </a-form-item>
        <a-form-item label="预览URL">
          <a-input :value="processedImageUrl" readonly>
            <template #suffix>
              <a-button type="link" size="small" @click="copyProcessedUrl">
                <CopyOutlined />
              </a-button>
            </template>
          </a-input>
        </a-form-item>
        <div v-if="processedImageUrl" class="processed-preview">
          <a-image :src="processedImageUrl" :width="200" />
        </div>
      </a-form>
    </a-modal>

    <!-- AI 生成图片 Modal -->
    <a-modal 
      v-model:open="aiGenerateVisible" 
      title="🤖 AI 生成图片"
      @ok="handleAIGenerate"
      :confirmLoading="aiGenerating"
      width="600px"
    >
      <a-form layout="vertical">
        <a-form-item label="图片描述" required>
          <a-textarea 
            v-model:value="aiPrompt" 
            placeholder="请描述你想要生成的图片，例如：一杯带有玫瑰花瓣的粉红色鸡尾酒，背景是浪漫的夜景..."
            :rows="4"
          />
        </a-form-item>
        <a-alert 
          message="提示" 
          description="AI 将根据你的描述生成图片，并自动保存到文件管理中。生成可能需要几秒钟时间。"
          type="info" 
          show-icon
        />
      </a-form>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, computed } from 'vue'
import { 
  UploadOutlined, 
  FileOutlined, 
  FolderOutlined,
  CloudServerOutlined,
  PictureOutlined,
  CloudUploadOutlined,
  CloudOutlined,
  DeleteOutlined,
  ReloadOutlined,
  CopyOutlined,
  DownloadOutlined,
  ScissorOutlined,
  VideoCameraOutlined,
  RobotOutlined
} from '@ant-design/icons-vue'
import { message } from 'ant-design-vue'
import { getFileList, uploadFile, deleteFile, deleteFileBatch, getFileStats, generateAIImage } from '@/api/file'
import type { CmsFile, FileStats } from '@/types'

const loading = ref(false)
const dataList = ref<CmsFile[]>([])
const selectedRowKeys = ref<number[]>([])
const filterType = ref<string>()
const filterStorageType = ref<string>()
const storageType = ref('bitiful')

const stats = reactive<FileStats>({
  totalFiles: 0,
  totalSize: 0,
  totalSizeFormatted: '0 B',
  localFiles: 0,
  bitifulFiles: 0,
  imageFiles: 0,
  videoFiles: 0,
  otherFiles: 0
})

const pagination = reactive({ 
  current: 1, 
  pageSize: 10, 
  total: 0,
  showSizeChanger: true,
  showTotal: (total: number) => `共 ${total} 条`
})

// 预览相关
const previewVisible = ref(false)
const previewUrl = ref('')

// 图片处理相关
const imageProcessVisible = ref(false)
const currentProcessFile = ref<CmsFile | null>(null)
const imageProcessParams = reactive({
  width: undefined as number | undefined,
  height: undefined as number | undefined,
  format: ''
})

// AI 生成图片相关
const aiGenerateVisible = ref(false)
const aiGenerating = ref(false)
const aiPrompt = ref('')

const processedImageUrl = computed(() => {
  if (!currentProcessFile.value) return ''
  
  const baseUrl = currentProcessFile.value.url
  const params: string[] = []
  
  if (imageProcessParams.width || imageProcessParams.height) {
    let thumb = 'x-btt-thumb='
    if (imageProcessParams.width) thumb += `w:${imageProcessParams.width}`
    if (imageProcessParams.height) {
      if (imageProcessParams.width) thumb += ','
      thumb += `h:${imageProcessParams.height}`
    }
    params.push(thumb)
  }
  
  if (imageProcessParams.format) {
    params.push(`x-btt-format=${imageProcessParams.format}`)
  }
  
  return params.length > 0 ? `${baseUrl}?${params.join('&')}` : baseUrl
})

const columns = [
  { title: '预览', key: 'preview', width: 80 },
  { title: '文件信息', key: 'info', width: 280 },
  { title: '类型', key: 'type', width: 100 },
  { title: '上传时间', dataIndex: 'createTime', key: 'createTime', width: 180 },
  { title: '操作', key: 'action', width: 160 }
]

function isImage(type: string) {
  return type?.startsWith('image/')
}

function isVideo(type: string) {
  return type?.startsWith('video/')
}

function isPdf(type: string) {
  return type === 'application/pdf'
}

function getTypeColor(type: string) {
  if (isImage(type)) return 'purple'
  if (isVideo(type)) return 'blue'
  if (isPdf(type)) return 'red'
  return 'default'
}

function getTypeLabel(type: string) {
  if (!type) return '未知'
  if (isImage(type)) return '图片'
  if (isVideo(type)) return '视频'
  if (isPdf(type)) return 'PDF'
  if (type.includes('word') || type.includes('document')) return 'Word'
  if (type.includes('excel') || type.includes('sheet')) return 'Excel'
  return '文件'
}

function formatSize(bytes: number) {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / 1024 / 1024).toFixed(1) + ' MB'
}

async function loadData() {
  loading.value = true
  try {
    const res: any = await getFileList({
      current: pagination.current,
      size: pagination.pageSize,
      type: filterType.value,
      storageType: filterStorageType.value
    })
    const data = res.data || res
    if (data.records) {
      dataList.value = data.records
      pagination.total = data.total
    }
  } catch (error) {
    console.error('Failed to load files', error)
  } finally {
    loading.value = false
  }
}

async function loadStats() {
  try {
    const res: any = await getFileStats()
    const data = res.data || res
    Object.assign(stats, data)
  } catch (error) {
    console.error('Failed to load stats', error)
  }
}

function handleTableChange(pag: any) {
  pagination.current = pag.current
  pagination.pageSize = pag.pageSize
  loadData()
}

function onSelectChange(keys: number[]) {
  selectedRowKeys.value = keys
}

async function handleUpload(options: any) {
  const { file, onSuccess, onError } = options
  
  try {
    message.loading({ content: `上传中: ${file.name}`, key: 'upload' })
    await uploadFile(file)
    message.success({ content: '上传成功', key: 'upload' })
    onSuccess?.({}, file)
    loadData()
    loadStats()
  } catch (error) {
    console.error('Upload failed', error)
    message.error({ content: '上传失败', key: 'upload' })
    onError?.(error)
  }
}

function handlePreview(record: CmsFile) {
  if (isImage(record.type)) {
    previewUrl.value = record.url
    previewVisible.value = true
  } else {
    handleDownload(record)
  }
}

function handleCopy(record: CmsFile) {
  navigator.clipboard.writeText(record.url)
  message.success('链接已复制到剪贴板')
}

function handleDownload(record: CmsFile) {
  window.open(record.url, '_blank')
}

function showImageProcess(record: CmsFile) {
  currentProcessFile.value = record
  imageProcessParams.width = undefined
  imageProcessParams.height = undefined
  imageProcessParams.format = ''
  imageProcessVisible.value = true
}

function handleImageProcess() {
  copyProcessedUrl()
  imageProcessVisible.value = false
}

function copyProcessedUrl() {
  if (processedImageUrl.value) {
    navigator.clipboard.writeText(processedImageUrl.value)
    message.success('处理后的URL已复制到剪贴板')
  }
}

async function handleDelete(record: CmsFile) {
  try {
    await deleteFile(record.id)
    message.success('删除成功')
    loadData()
    loadStats()
  } catch (error) {
    console.error(error)
    message.error('删除失败')
  }
}

async function handleBatchDelete() {
  if (selectedRowKeys.value.length === 0) return
  
  try {
    await deleteFileBatch(selectedRowKeys.value)
    message.success(`成功删除 ${selectedRowKeys.value.length} 个文件`)
    selectedRowKeys.value = []
    loadData()
    loadStats()
  } catch (error) {
    console.error(error)
    message.error('批量删除失败')
  }
}

// AI 生成图片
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
    await generateAIImage(aiPrompt.value)
    message.success('AI 图片生成成功！')
    aiGenerateVisible.value = false
    aiPrompt.value = ''
    loadData()
    loadStats()
  } catch (error) {
    console.error('AI generate failed', error)
    message.error('AI 图片生成失败')
  } finally {
    aiGenerating.value = false
  }
}

onMounted(() => {
  loadData()
  loadStats()
})
</script>

<style lang="scss" scoped>
@use '@/styles/variables' as *;

.file-manager {
  padding: 16px;
  background: rgba(255, 255, 255, 0.02);
  border-radius: 8px;

  .stats-cards {
    margin-bottom: 24px;

    .stat-card {
      background: linear-gradient(135deg, rgba(255, 255, 255, 0.05), rgba(255, 255, 255, 0.02));
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 12px;
      transition: all 0.3s ease;

      &:hover {
        transform: translateY(-2px);
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
      }
    }
  }

  .table-toolbar {
    display: flex;
    justify-content: space-between;
    margin-bottom: 16px;
    padding: 12px 16px;
    background: rgba(255, 255, 255, 0.03);
    border-radius: 8px;
  }

  .file-preview {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 60px;
    height: 60px;
    cursor: pointer;

    .file-icon {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 60px;
      height: 60px;
      background: rgba(255, 255, 255, 0.05);
      border-radius: 8px;
    }
  }

  .file-info {
    .file-name {
      font-weight: 500;
      margin-bottom: 4px;
      max-width: 240px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .file-meta {
      display: flex;
      align-items: center;
      gap: 8px;
      
      .file-size {
        color: #888;
        font-size: 12px;
      }
    }
  }

  .processed-preview {
    margin-top: 16px;
    text-align: center;
    padding: 16px;
    background: rgba(0, 0, 0, 0.05);
    border-radius: 8px;
  }
}
</style>
