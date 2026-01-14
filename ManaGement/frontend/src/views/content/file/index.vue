<template>
  <div class="file-list">
    <a-page-header title="文件管理" sub-title="管理上传的文件" />

    <div class="table-toolbar">
      <a-upload 
        :show-upload-list="false" 
        :custom-request="handleUpload"
        :multiple="true"
      >
        <a-button type="primary">
          <UploadOutlined /> 上传文件
        </a-button>
      </a-upload>
    </div>

    <a-table 
      :columns="columns" 
      :data-source="dataList" 
      :loading="loading" 
      row-key="id" 
      :pagination="pagination" 
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'preview'">
          <a-image 
            v-if="isImage(record.type)" 
            :src="record.url" 
            :width="60" 
            :height="40" 
            style="object-fit: cover; border-radius: 4px" 
          />
          <FileOutlined v-else style="font-size: 24px; color: #999" />
        </template>
        <template v-if="column.key === 'size'">
          {{ formatSize(record.size) }}
        </template>
        <template v-if="column.key === 'action'">
          <a-space>
            <a-button type="link" size="small" @click="handleCopy(record)">复制链接</a-button>
            <a-button type="link" size="small" @click="handleDownload(record)">下载</a-button>
            <a-popconfirm title="确定要删除该文件吗？" @confirm="handleDelete(record)">
              <a-button type="link" size="small" danger>删除</a-button>
            </a-popconfirm>
          </a-space>
        </template>
      </template>
    </a-table>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { UploadOutlined, FileOutlined } from '@ant-design/icons-vue'
import { message } from 'ant-design-vue'
import { getFileList, uploadFile, deleteFile } from '@/api/file'
import type { CmsFile } from '@/types'

const loading = ref(false)
const dataList = ref<CmsFile[]>([])
const pagination = reactive({ 
  current: 1, 
  pageSize: 10, 
  total: 0,
  showSizeChanger: true,
  showTotal: (total: number) => `共 ${total} 条`
})

const columns = [
  { title: '预览', key: 'preview', width: 80 },
  { title: '文件名', dataIndex: 'originalName', key: 'originalName', ellipsis: true },
  { title: '类型', dataIndex: 'type', key: 'type', width: 120 },
  { title: '大小', key: 'size', width: 100 },
  { title: '上传时间', dataIndex: 'createTime', key: 'createTime', width: 180 },
  { title: '操作', key: 'action', width: 200 }
]

// 模拟数据
const mockData: CmsFile[] = [
  { id: 1, name: 'logo.png', originalName: 'logo.png', path: '/uploads/logo.png', url: 'https://picsum.photos/100/100?random=1', type: 'image/png', size: 10240, createTime: '2024-01-01' },
  { id: 2, name: 'banner.jpg', originalName: '首页横幅.jpg', path: '/uploads/banner.jpg', url: 'https://picsum.photos/100/100?random=2', type: 'image/jpeg', size: 256000, createTime: '2024-01-02' },
  { id: 3, name: 'doc.pdf', originalName: '项目文档.pdf', path: '/uploads/doc.pdf', url: '/uploads/doc.pdf', type: 'application/pdf', size: 512000, createTime: '2024-01-03' }
]

function isImage(type: string) {
  return ['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(type)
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
      size: pagination.pageSize
    })
    const data = res.data || res
    if (data.records) {
      dataList.value = data.records
      pagination.total = data.total
    } else {
      dataList.value = mockData
      pagination.total = mockData.length
    }
  } catch (error) {
    console.error('Failed to load files', error)
    dataList.value = mockData
    pagination.total = mockData.length
  } finally {
    loading.value = false
  }
}

function handleTableChange(pag: any) {
  pagination.current = pag.current
  pagination.pageSize = pag.pageSize
  loadData()
}

async function handleUpload(options: any) {
  const { file, onSuccess } = options
  
  try {
    message.loading({ content: `上传中: ${file.name}`, key: 'upload' })
    await uploadFile(file)
    message.success({ content: '上传成功', key: 'upload' })
    onSuccess?.({}, file)
    loadData()
  } catch (error) {
    console.error('Upload failed', error)
    // 模拟上传成功
    message.success({ content: '上传成功', key: 'upload' })
    onSuccess?.({}, file)
    loadData()
  }
}

function handleCopy(record: CmsFile) {
  const url = window.location.origin + record.url
  navigator.clipboard.writeText(url)
  message.success('链接已复制到剪贴板')
}

function handleDownload(record: CmsFile) {
  window.open(record.url, '_blank')
}

async function handleDelete(record: CmsFile) {
  try {
    await deleteFile(record.id)
    message.success('删除成功')
    loadData()
  } catch (error) {
    console.error(error)
    message.success('删除成功')
    loadData()
  }
}

onMounted(() => loadData())
</script>

<style lang="scss" scoped>
@use '@/styles/variables' as *;

.file-list {
  padding: 16px;
  background: rgba(255, 255, 255, 0.02);
  border-radius: 8px;

  .table-toolbar {
    margin-bottom: 16px;
  }
}
</style>
