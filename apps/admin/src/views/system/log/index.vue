<template>
  <div class="log-list">
    <a-page-header title="操作日志" sub-title="自动审计并记录管理台所有关键写操作">
      <template #extra>
        <a-popconfirm title="确定清空所有操作日志吗？" @confirm="handleClean">
          <a-button danger><MicroIcon name="delete" /> 清空日志</a-button>
        </a-popconfirm>
      </template>
    </a-page-header>

    <div class="search-form">
      <a-form layout="inline" :model="searchForm">
        <a-form-item label="用户名">
          <a-input v-model:value="searchForm.username" placeholder="请输入用户名" allow-clear />
        </a-form-item>
        <a-form-item label="操作状态">
          <a-select v-model:value="searchForm.status" placeholder="请选择状态" allow-clear style="width: 120px">
            <a-select-option :value="1">成功</a-select-option>
            <a-select-option :value="0">失败</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="操作时间">
          <a-range-picker v-model:value="searchForm.dateRange" />
        </a-form-item>
        <a-form-item>
          <a-space>
            <a-button type="primary" @click="handleSearch"><MicroIcon name="search" /> 搜索</a-button>
            <a-button @click="handleReset"><MicroIcon name="reload" /> 重置</a-button>
          </a-space>
        </a-form-item>
      </a-form>
    </div>

    <div class="glass-card p-md">
      <a-table
        :columns="columns"
        :data-source="dataList"
        :loading="loading"
        :pagination="pagination"
        :scroll="{ x: 880 }"
        row-key="id"
        @change="handleTableChange"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'status'">
            <a-tag :color="record.status === 1 ? 'green' : 'red'">
              {{ record.status === 1 ? '成功' : '失败' }}
            </a-tag>
          </template>
          <template v-if="column.key === 'duration'">
            <a-tag :color="record.duration > 1000 ? 'orange' : 'default'">
              {{ record.duration }} ms
            </a-tag>
          </template>
          <template v-if="column.key === 'action'">
            <a-button type="link" size="small" @click="handleDetail(record)">详情</a-button>
          </template>
        </template>
      </a-table>
    </div>

    <a-modal v-model:open="detailVisible" title="日志详情" :footer="null" width="700px">
      <a-descriptions :column="2" bordered>
        <a-descriptions-item label="用户名">{{ currentLog?.username }}</a-descriptions-item>
        <a-descriptions-item label="IP地址">{{ currentLog?.ip }}</a-descriptions-item>
        <a-descriptions-item label="操作接口" :span="2">{{ currentLog?.operation }}</a-descriptions-item>
        <a-descriptions-item label="请求参数" :span="2">
          <pre style="max-height: 180px; overflow: auto; margin: 0">{{ currentLog?.params || '-' }}</pre>
        </a-descriptions-item>
        <a-descriptions-item label="执行时长">{{ currentLog?.duration }} ms</a-descriptions-item>
        <a-descriptions-item label="状态">
          <a-tag :color="currentLog?.status === 1 ? 'green' : 'red'">
            {{ currentLog?.status === 1 ? '成功' : '失败' }}
          </a-tag>
        </a-descriptions-item>
        <a-descriptions-item v-if="currentLog?.errorMsg" label="错误信息" :span="2">
          <span style="color: #ef4444">{{ currentLog?.errorMsg }}</span>
        </a-descriptions-item>
        <a-descriptions-item label="操作时间" :span="2">{{ currentLog?.createTime }}</a-descriptions-item>
      </a-descriptions>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { message } from 'ant-design-vue'
import MicroIcon from '@/components/MicroIcon.vue'
import type { Dayjs } from 'dayjs'
import { getOperationLogs, cleanOperationLogs } from '@/api/system'
import type { SysLog } from '@/types'

const loading = ref(false)
const dataList = ref<SysLog[]>([])
const pagination = reactive({ current: 1, pageSize: 15, total: 0 })

const searchForm = reactive({
  username: '',
  status: undefined as number | undefined,
  dateRange: null as [Dayjs, Dayjs] | null
})

const columns = [
  { title: '用户名', dataIndex: 'username', key: 'username', width: 120 },
  { title: '操作接口', dataIndex: 'operation', key: 'operation', ellipsis: true },
  { title: 'IP地址', dataIndex: 'ip', key: 'ip', width: 140 },
  { title: '耗时', key: 'duration', width: 100 },
  { title: '状态', key: 'status', width: 80 },
  { title: '操作时间', dataIndex: 'createTime', key: 'createTime', width: 196 },
  { title: '操作', key: 'action', width: 80 }
]

const detailVisible = ref(false)
const currentLog = ref<SysLog | null>(null)

async function loadData() {
  loading.value = true
  try {
    const res = await getOperationLogs({
      current: pagination.current,
      size: pagination.pageSize,
      username: searchForm.username || undefined,
      status: searchForm.status,
      startDate: searchForm.dateRange?.[0]?.format('YYYY-MM-DD'),
      endDate: searchForm.dateRange?.[1]?.format('YYYY-MM-DD')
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

function handleReset() {
  searchForm.username = ''
  searchForm.status = undefined
  searchForm.dateRange = null
  handleSearch()
}

function handleTableChange(pag: any) {
  pagination.current = pag.current
  pagination.pageSize = pag.pageSize
  loadData()
}

function handleDetail(record: SysLog) {
  currentLog.value = record
  detailVisible.value = true
}

async function handleClean() {
  await cleanOperationLogs()
  message.success('日志已清空')
  handleSearch()
}

onMounted(() => loadData())
</script>
