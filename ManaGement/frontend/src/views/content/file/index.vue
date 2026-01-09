<template>
  <div class="file-list">
    <a-page-header title="文件管理" sub-title="管理上传的文件" />

    <div class="table-toolbar">
      <a-upload :show-upload-list="false" :before-upload="handleUpload">
        <a-button type="primary">
          <UploadOutlined /> 上传文件
        </a-button>
      </a-upload>
    </div>

    <a-table :columns="columns" :data-source="dataList" :loading="loading" row-key="id" :pagination="pagination" @change="handleTableChange">
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'preview'">
          <a-image v-if="isImage(record.type)" :src="record.url" :width="60" :height="40" style="object-fit: cover; border-radius: 4px" />
          <FileOutlined v-else style="font-size: 24px; color: #999" />
        </template>
        <template v-if="column.key === 'size'">
          {{ formatSize(record.size) }}
        </template>
        <template v-if="column.key === 'action'">
          <a-space>
            <a-button type="link" size="small" @click="handleCopy(record)">复制链接</a-button>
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
import type { UploadProps } from 'ant-design-vue'

const loading = ref(false)
const dataList = ref<any[]>([])
const pagination = reactive({ current: 1, pageSize: 10, total: 0 })

const columns = [
  { title: '预览', key: 'preview', width: 80 },
  { title: '文件名', dataIndex: 'originalName', key: 'originalName', ellipsis: true },
  { title: '类型', dataIndex: 'type', key: 'type', width: 120 },
  { title: '大小', key: 'size', width: 100 },
  { title: '上传时间', dataIndex: 'createTime', key: 'createTime', width: 180 },
  { title: '操作', key: 'action', width: 150 }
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
  await new Promise(r => setTimeout(r, 300))
  dataList.value = [
    { id: 1, name: 'logo.png', originalName: 'logo.png', url: 'https://via.placeholder.com/100', type: 'image/png', size: 10240, createTime: '2024-01-01' },
    { id: 2, name: 'doc.pdf', originalName: '文档.pdf', url: '/uploads/doc.pdf', type: 'application/pdf', size: 512000, createTime: '2024-01-02' }
  ]
  pagination.total = 2
  loading.value = false
}

function handleTableChange(pag: any) {
  pagination.current = pag.current
  loadData()
}

const handleUpload: UploadProps['beforeUpload'] = (file) => {
  message.info(`开始上传: ${file.name}`)
  // 模拟上传
  setTimeout(() => {
    message.success('上传成功')
    loadData()
  }, 1000)
  return false
}

function handleCopy(record: any) {
  navigator.clipboard.writeText(record.url)
  message.success('链接已复制')
}

function handleDelete(record: any) {
  message.success('删除成功')
  loadData()
}

onMounted(() => loadData())
</script>
