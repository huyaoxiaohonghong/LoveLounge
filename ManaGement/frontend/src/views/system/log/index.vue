<template>
  <div class="log-list">
    <a-page-header title="操作日志" sub-title="查看系统操作日志" />

    <!-- 搜索 -->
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
            <a-button type="primary" @click="handleSearch">
              <SearchOutlined /> 搜索
            </a-button>
            <a-button @click="handleReset">
              <ReloadOutlined /> 重置
            </a-button>
          </a-space>
        </a-form-item>
      </a-form>
    </div>

    <!-- 表格 -->
    <a-table
      :columns="columns"
      :data-source="dataList"
      :loading="loading"
      :pagination="pagination"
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

    <!-- 详情弹窗 -->
    <a-modal v-model:open="detailVisible" title="日志详情" :footer="null" width="700px">
      <a-descriptions :column="2" bordered>
        <a-descriptions-item label="用户名">{{ currentLog?.username }}</a-descriptions-item>
        <a-descriptions-item label="IP地址">{{ currentLog?.ip }}</a-descriptions-item>
        <a-descriptions-item label="操作描述" :span="2">{{ currentLog?.operation }}</a-descriptions-item>
        <a-descriptions-item label="请求方法" :span="2">{{ currentLog?.method }}</a-descriptions-item>
        <a-descriptions-item label="请求参数" :span="2">
          <pre style="max-height: 150px; overflow: auto; margin: 0">{{ currentLog?.params }}</pre>
        </a-descriptions-item>
        <a-descriptions-item label="执行时长">{{ currentLog?.duration }} ms</a-descriptions-item>
        <a-descriptions-item label="操作状态">
          <a-tag :color="currentLog?.status === 1 ? 'green' : 'red'">
            {{ currentLog?.status === 1 ? '成功' : '失败' }}
          </a-tag>
        </a-descriptions-item>
        <a-descriptions-item v-if="currentLog?.errorMsg" label="错误信息" :span="2">
          <span style="color: red">{{ currentLog?.errorMsg }}</span>
        </a-descriptions-item>
        <a-descriptions-item label="操作时间" :span="2">{{ currentLog?.createTime }}</a-descriptions-item>
      </a-descriptions>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { SearchOutlined, ReloadOutlined } from '@ant-design/icons-vue'
import type { Dayjs } from 'dayjs'

const loading = ref(false)
const dataList = ref<any[]>([])
const pagination = reactive({ current: 1, pageSize: 10, total: 0 })

const searchForm = reactive({
  username: '',
  status: undefined as number | undefined,
  dateRange: null as [Dayjs, Dayjs] | null
})

const columns = [
  { title: '用户名', dataIndex: 'username', key: 'username', width: 100 },
  { title: '操作描述', dataIndex: 'operation', key: 'operation', ellipsis: true },
  { title: 'IP地址', dataIndex: 'ip', key: 'ip', width: 130 },
  { title: '耗时', key: 'duration', width: 100 },
  { title: '状态', key: 'status', width: 80 },
  { title: '操作时间', dataIndex: 'createTime', key: 'createTime', width: 180 },
  { title: '操作', key: 'action', width: 80 }
]

const detailVisible = ref(false)
const currentLog = ref<any>(null)

async function loadData() {
  loading.value = true
  await new Promise(r => setTimeout(r, 300))
  dataList.value = [
    { id: 1, username: 'admin', operation: '用户登录', method: 'POST /api/auth/login', params: '{"username":"admin"}', ip: '127.0.0.1', duration: 120, status: 1, createTime: '2024-01-06 10:30:00' },
    { id: 2, username: 'admin', operation: '查询用户列表', method: 'GET /api/users', params: '{"current":1,"size":10}', ip: '127.0.0.1', duration: 45, status: 1, createTime: '2024-01-06 10:31:00' },
    { id: 3, username: 'admin', operation: '创建文章', method: 'POST /api/articles', params: '{"title":"测试文章"}', ip: '127.0.0.1', duration: 89, status: 1, createTime: '2024-01-06 10:35:00' },
    { id: 4, username: 'admin', operation: '删除用户', method: 'DELETE /api/users/999', params: '{}', ip: '127.0.0.1', duration: 1200, status: 0, errorMsg: '用户不存在', createTime: '2024-01-06 10:40:00' }
  ]
  pagination.total = 4
  loading.value = false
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
  loadData()
}

function handleDetail(record: any) {
  currentLog.value = record
  detailVisible.value = true
}

onMounted(() => loadData())
</script>

<style lang="scss" scoped>
.log-list {
  .search-form {
    margin-bottom: 16px;
    padding: 16px;
    background: #fafafa;
    border-radius: 8px;
  }
}
</style>
