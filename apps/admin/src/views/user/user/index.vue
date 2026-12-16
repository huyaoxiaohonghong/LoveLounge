<template>
  <div class="user-page">
    <!-- 搜索区域 -->
    <div class="search-section glass-card">
      <a-form layout="inline" :model="searchForm" @finish="handleSearch">
        <a-form-item label="用户名">
          <a-input v-model:value="searchForm.username" placeholder="请输入用户名" allow-clear />
        </a-form-item>
        <a-form-item label="手机号">
          <a-input v-model:value="searchForm.phone" placeholder="请输入手机号" allow-clear />
        </a-form-item>
        <a-form-item label="状态">
          <a-select v-model:value="searchForm.status" placeholder="请选择状态" style="width: 120px" allow-clear>
            <a-select-option :value="1">启用</a-select-option>
            <a-select-option :value="0">禁用</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="角色">
          <a-select v-model:value="searchForm.roleId" placeholder="请选择角色" style="width: 140px" allow-clear>
            <a-select-option v-for="role in roleOptions" :key="role.id" :value="role.id">
              {{ role.name }}
            </a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item>
          <a-space>
            <a-button type="primary" html-type="submit">
              <MicroIcon name="search" /> 查询
            </a-button>
            <a-button @click="handleReset">
              <MicroIcon name="reload" /> 重置
            </a-button>
          </a-space>
        </a-form-item>
      </a-form>
    </div>

    <!-- 操作栏 -->
    <div class="action-bar">
      <a-space>
        <a-button type="primary" @click="handleAdd">
          <MicroIcon name="plus" /> 新增用户
        </a-button>
        <a-button danger :disabled="!selectedRowKeys.length" @click="handleBatchDelete">
          <MicroIcon name="delete" /> 批量删除
        </a-button>
      </a-space>
      <a-space>
        <a-button @click="handleExport">
          <MicroIcon name="download" /> 导出
        </a-button>
        <a-button @click="loadData">
          <MicroIcon name="reload" /> 刷新
        </a-button>
      </a-space>
    </div>

    <!-- 表格区域 -->
    <div class="table-section glass-card">
      <a-table
        :columns="columns"
        :data-source="dataList"
        :loading="loading"
        :pagination="pagination"
        :row-selection="rowSelection"
        row-key="id"
        :scroll="{ x: 990 }"
        @change="handleTableChange"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'avatar'">
            <a-avatar :src="resolveAssetUrl(record.avatar)" :size="40" class="user-avatar">
              {{ record.nickname?.charAt(0) }}
            </a-avatar>
          </template>
          <template v-if="column.key === 'roles'">
            <a-tag v-for="role in record.roles" :key="role.id" color="purple">{{ role.name }}</a-tag>
            <span v-if="!record.roles?.length" class="text-muted">-</span>
          </template>
          <template v-if="column.key === 'email'">
            <span v-if="record.email">{{ record.email }}</span>
            <span v-else class="text-muted">-</span>
          </template>
          <template v-if="column.key === 'phone'">
            <span v-if="record.phone">{{ record.phone }}</span>
            <span v-else class="text-muted">-</span>
          </template>
          <template v-if="column.key === 'status'">
            <a-switch
              :checked="record.status === 1"
              :loading="record.statusLoading"
              checked-children="启用"
              un-checked-children="禁用"
              @change="(checked: boolean) => handleStatusChange(record, checked)"
            />
          </template>
          <template v-if="column.key === 'action'">
            <a-space>
              <a-tooltip title="编辑">
                <a-button type="link" size="small" @click="handleEdit(record)">
                  <MicroIcon name="edit" />
                </a-button>
              </a-tooltip>
              <a-tooltip title="分配角色">
                <a-button type="link" size="small" @click="handleAssignRole(record)">
                  <MicroIcon name="users" />
                </a-button>
              </a-tooltip>
              <a-tooltip title="重置密码">
                <a-button type="link" size="small" @click="handleResetPwd(record)">
                  <MicroIcon name="key" />
                </a-button>
              </a-tooltip>
              <a-tooltip title="删除">
                <a-popconfirm
                  title="确定要删除该用户吗？"
                  @confirm="handleDelete(record)"
                >
                  <a-button type="link" size="small" danger>
                    <MicroIcon name="delete" />
                  </a-button>
                </a-popconfirm>
              </a-tooltip>
            </a-space>
          </template>
        </template>
      </a-table>
    </div>

    <!-- 新增/编辑弹窗 -->
    <a-modal
      v-model:open="modalVisible"
      :title="isEdit ? '编辑用户' : '新增用户'"
      :confirm-loading="submitLoading"
      :width="600"
      @ok="handleSubmit"
    >
      <a-form
        ref="formRef"
        :model="formState"
        :rules="formRules"
        :label-col="{ span: 5 }"
        :wrapper-col="{ span: 18 }"
        class="modal-form"
      >
        <a-form-item label="用户名" name="username">
          <a-input v-model:value="formState.username" placeholder="请输入用户名" :disabled="isEdit" />
        </a-form-item>
        <a-form-item v-if="!isEdit" label="密码" name="password">
          <a-input-password v-model:value="formState.password" placeholder="请输入密码" />
        </a-form-item>
        <a-form-item label="昵称" name="nickname">
          <a-input v-model:value="formState.nickname" placeholder="请输入昵称" />
        </a-form-item>
        <a-form-item label="邮箱" name="email">
          <a-input v-model:value="formState.email" placeholder="请输入邮箱" />
        </a-form-item>
        <a-form-item label="手机号" name="phone">
          <a-input v-model:value="formState.phone" placeholder="请输入手机号" />
        </a-form-item>
        <a-form-item label="状态" name="status">
          <a-radio-group v-model:value="formState.status">
            <a-radio :value="1">启用</a-radio>
            <a-radio :value="0">禁用</a-radio>
          </a-radio-group>
        </a-form-item>
        <a-form-item label="备注" name="remark">
          <a-textarea v-model:value="formState.remark" placeholder="请输入备注" :rows="3" />
        </a-form-item>
      </a-form>
    </a-modal>

    <!-- 分配角色弹窗 -->
    <a-modal
      v-model:open="roleModalVisible"
      title="分配角色"
      :confirm-loading="roleSubmitLoading"
      @ok="handleRoleSubmit"
    >
      <div class="assign-role-content">
        <p class="assign-tip">为用户 <strong>{{ currentUser?.nickname }}</strong> 分配角色：</p>
        <a-checkbox-group v-model:value="selectedRoles" class="role-checkbox-group">
          <a-row :gutter="[16, 16]">
            <a-col v-for="role in roleOptions" :key="role.id" :span="12">
              <a-checkbox :value="role.id">
                <div class="role-item">
                  <span class="role-name">{{ role.name }}</span>
                  <span class="role-code">{{ role.code }}</span>
                </div>
              </a-checkbox>
            </a-col>
          </a-row>
        </a-checkbox-group>
      </div>
    </a-modal>
    <!-- 重置密码弹窗 -->
    <a-modal
      v-model:open="resetPwdVisible"
      title="重置用户密码"
      :confirm-loading="resetPwdLoading"
      @ok="handleResetPwdSubmit"
    >
      <a-form layout="vertical">
        <p class="assign-tip">
          为用户 <strong>{{ resetPwdUser?.nickname || resetPwdUser?.username }}</strong> 设置新密码（保存后将立即踢出其现有登录会话）：
        </p>
        <a-form-item label="新密码（至少 6 位）" required>
          <a-input-password v-model:value="resetPwdValue" placeholder="请输入新密码" />
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import MicroIcon from '@/components/MicroIcon.vue'
import { message, Modal } from 'ant-design-vue'
import type { FormInstance } from 'ant-design-vue'
import {
  getUserList,
  createUser,
  updateUser,
  deleteUser,
  batchDeleteUsers,
  updateUserStatus,
  resetPassword,
  assignUserRoles,
  getAllRoles
} from '@/api/user'
import { resolveAssetUrl } from '@/utils/request'
import type { SysUser, SysRole } from '@/types'

// 搜索表单
const searchForm = reactive({
  username: '',
  phone: '',
  status: undefined as number | undefined,
  roleId: undefined as number | undefined
})

// 角色选项
const roleOptions = ref<SysRole[]>([])

// 表格
const loading = ref(false)
const dataList = ref<(SysUser & { statusLoading?: boolean })[]>([])
const selectedRowKeys = ref<number[]>([])

const columns = [
  { title: '头像', key: 'avatar', width: 68 },
  { title: '用户名', dataIndex: 'username', key: 'username', width: 110 },
  { title: '昵称', dataIndex: 'nickname', key: 'nickname', width: 115 },
  { title: '角色', key: 'roles', width: 140 },
  { title: '邮箱', dataIndex: 'email', key: 'email', width: 185, ellipsis: true },
  { title: '手机号', dataIndex: 'phone', key: 'phone', width: 125 },
  { title: '状态', key: 'status', width: 90 },
  { title: '操作', key: 'action', width: 152, fixed: 'right' as const }
]

const pagination = reactive({
  current: 1,
  pageSize: 10,
  total: 0,
  showSizeChanger: true,
  showQuickJumper: true,
  showTotal: (total: number) => `共 ${total} 条`
})

const rowSelection = computed(() => ({
  selectedRowKeys: selectedRowKeys.value,
  onChange: (keys: (string | number)[]) => {
    selectedRowKeys.value = keys as number[]
  }
}))

// 新增/编辑弹窗
const modalVisible = ref(false)
const submitLoading = ref(false)
const isEdit = ref(false)
const formRef = ref<FormInstance>()
const formState = reactive({
  id: undefined as number | undefined,
  username: '',
  password: '',
  nickname: '',
  email: '',
  phone: '',
  status: 1,
  remark: ''
})

const formRules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { min: 3, max: 20, message: '用户名长度为3-20个字符', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码至少6个字符', trigger: 'blur' }
  ],
  nickname: [{ required: true, message: '请输入昵称', trigger: 'blur' }],
  email: [{ type: 'email', message: '请输入有效的邮箱地址', trigger: 'blur' }],
  phone: [{ pattern: /^1[3-9]\d{9}$/, message: '请输入有效的手机号', trigger: 'blur' }]
}

// 分配角色弹窗
const roleModalVisible = ref(false)
const roleSubmitLoading = ref(false)
const currentUser = ref<SysUser | null>(null)
const selectedRoles = ref<number[]>([])

// 加载角色选项
async function loadRoleOptions() {
  try {
    const res = await getAllRoles()
    roleOptions.value = res.data || []
  } catch (error) {
    console.error('Failed to load roles:', error)
  }
}

// 加载数据
async function loadData() {
  loading.value = true
  try {
    const res = await getUserList({
      current: pagination.current,
      size: pagination.pageSize,
      ...searchForm
    })
    dataList.value = res.data?.records || []
    pagination.total = res.data?.total || 0
  } catch (error) {
    console.error('Failed to load users:', error)
    message.error('加载用户列表失败')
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
  searchForm.phone = ''
  searchForm.status = undefined
  searchForm.roleId = undefined
  handleSearch()
}

function handleTableChange(pag: any) {
  pagination.current = pag.current
  pagination.pageSize = pag.pageSize
  loadData()
}

function handleAdd() {
  isEdit.value = false
  Object.assign(formState, {
    id: undefined,
    username: '',
    password: '',
    nickname: '',
    email: '',
    phone: '',
    status: 1,
    remark: ''
  })
  modalVisible.value = true
}

// 重置密码弹窗
const resetPwdVisible = ref(false)
const resetPwdLoading = ref(false)
const resetPwdUser = ref<SysUser | null>(null)
const resetPwdValue = ref('')

function handleEdit(record: SysUser) {
  isEdit.value = true
  Object.assign(formState, {
    id: record.id,
    username: record.username,
    password: '',
    nickname: record.nickname,
    email: record.email,
    phone: record.phone,
    status: record.status,
    remark: record.remark || ''
  })
  modalVisible.value = true
}

async function handleSubmit() {
  try {
    await formRef.value?.validate()
    submitLoading.value = true
    
    if (isEdit.value && formState.id) {
      await updateUser(formState.id, {
        nickname: formState.nickname,
        email: formState.email,
        phone: formState.phone,
        status: formState.status,
        remark: formState.remark
      })
      message.success('编辑成功')
    } else {
      await createUser(formState)
      message.success('新增成功')
    }
    
    modalVisible.value = false
    loadData()
  } catch (error: any) {
    console.error(error)
    if (error.message) {
      message.error(error.message)
    }
  } finally {
    submitLoading.value = false
  }
}

async function handleDelete(record: SysUser) {
  try {
    await deleteUser(record.id!)
    message.success('删除成功')
    loadData()
  } catch (error: any) {
    message.error(error.message || '删除失败')
  }
}

function handleBatchDelete() {
  Modal.confirm({
    title: '批量删除',
    content: `确定要删除选中的 ${selectedRowKeys.value.length} 条数据吗？`,
    okText: '确定',
    cancelText: '取消',
    onOk: async () => {
      try {
        await batchDeleteUsers(selectedRowKeys.value)
        message.success('删除成功')
        selectedRowKeys.value = []
        loadData()
      } catch (error: any) {
        message.error(error.message || '删除失败')
      }
    }
  })
}

async function handleStatusChange(record: SysUser & { statusLoading?: boolean }, checked: boolean) {
  record.statusLoading = true
  try {
    await updateUserStatus(record.id!, checked ? 1 : 0)
    record.status = checked ? 1 : 0
    message.success(`已${checked ? '启用' : '禁用'}用户: ${record.nickname}`)
  } catch (error: any) {
    message.error(error.message || '操作失败')
  } finally {
    record.statusLoading = false
  }
}

function handleResetPwd(record: SysUser) {
  resetPwdUser.value = record
  resetPwdValue.value = ''
  resetPwdVisible.value = true
}

async function handleResetPwdSubmit() {
  if (!resetPwdUser.value) return
  if (resetPwdValue.value.length < 6) {
    message.warning('新密码长度不能少于 6 位')
    return
  }
  resetPwdLoading.value = true
  try {
    await resetPassword(resetPwdUser.value.id!, resetPwdValue.value)
    message.success('密码重置成功，该用户原有会话已失效')
    resetPwdVisible.value = false
  } catch (error: any) {
    message.error(error.message || '重置密码失败')
  } finally {
    resetPwdLoading.value = false
  }
}

function handleAssignRole(record: SysUser) {
  currentUser.value = record
  selectedRoles.value = record.roles?.map((r: any) => r.id) || []
  roleModalVisible.value = true
}

async function handleRoleSubmit() {
  if (!currentUser.value) return
  
  roleSubmitLoading.value = true
  try {
    await assignUserRoles(currentUser.value.id!, selectedRoles.value)
    message.success('角色分配成功')
    roleModalVisible.value = false
    loadData()
  } catch (error: any) {
    message.error(error.message || '分配角色失败')
  } finally {
    roleSubmitLoading.value = false
  }
}

function handleExport() {
  if (dataList.value.length === 0) {
    message.warning('当前页暂无可导出的用户数据')
    return
  }
  const escapeCsv = (val: unknown) => {
    const raw = String(val ?? '')
    const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw
    return `"${safe.replace(/"/g, '""')}"`
  }
  const header = ['ID', '用户名', '昵称', '角色', '邮箱', '手机号', '状态', '创建时间']
  const rows = dataList.value.map((u) => [
    u.id,
    u.username,
    u.nickname,
    (u.roles || []).map((r) => r.name).join(' / '),
    u.email,
    u.phone,
    u.status === 1 ? '启用' : '禁用',
    u.createTime
  ])
  const csv = '\uFEFF' + [header, ...rows].map((line) => line.map(escapeCsv).join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  const shanghaiDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai' }).format(new Date())
  link.download = `lovelounge-users-${shanghaiDate}.csv`
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  message.success(`已导出 ${dataList.value.length} 条用户记录（CSV）`)
}

onMounted(() => {
  loadRoleOptions()
  loadData()
})
</script>

<style lang="scss" scoped>
@use '@/styles/variables' as *;

.user-page {
  animation: fadeIn 0.4s ease-out;
}

.search-section {
  padding: 24px;
  margin-bottom: 16px;
}

.action-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.table-section {
  padding: 24px;
}

.user-avatar {
  background: linear-gradient(135deg, $primary-color 0%, $secondary-color 100%);
  font-weight: 600;
}

.text-muted {
  color: $text-muted;
}

.modal-form {
  padding-top: 16px;
}

.assign-role-content {
  .assign-tip {
    margin-bottom: 16px;
    color: $text-secondary;

    strong {
      color: $primary-light;
    }
  }

  .role-checkbox-group {
    width: 100%;
  }

  .role-item {
    display: flex;
    flex-direction: column;

    .role-name {
      font-weight: 500;
      color: $text-primary;
    }

    .role-code {
      font-size: 12px;
      color: $text-muted;
    }
  }
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}
</style>
