<template>
  <div class="role-page">
    <div class="search-section glass-card">
      <a-form layout="inline" :model="searchForm" @finish="handleSearch">
        <a-form-item label="角色名称">
          <a-input v-model:value="searchForm.name" placeholder="请输入角色名称" allow-clear />
        </a-form-item>
        <a-form-item label="角色编码">
          <a-input v-model:value="searchForm.code" placeholder="请输入角色编码" allow-clear />
        </a-form-item>
        <a-form-item label="状态">
          <a-select v-model:value="searchForm.status" placeholder="请选择状态" style="width: 120px" allow-clear>
            <a-select-option :value="1">启用</a-select-option>
            <a-select-option :value="0">禁用</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item>
          <a-space>
            <a-button type="primary" html-type="submit"><SearchOutlined /> 查询</a-button>
            <a-button @click="handleReset"><ReloadOutlined /> 重置</a-button>
          </a-space>
        </a-form-item>
      </a-form>
    </div>

    <div class="table-toolbar">
      <a-button type="primary" @click="handleAdd"><PlusOutlined /> 新增角色</a-button>
      <a-button @click="loadData"><ReloadOutlined /> 刷新</a-button>
    </div>

    <div class="glass-card p-md">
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
            <a-switch
              :checked="record.status === 1"
              :disabled="record.code === 'admin'"
              checked-children="启用"
              un-checked-children="禁用"
              @change="(checked: boolean) => handleStatusChange(record, checked)"
            />
          </template>
          <template v-if="column.key === 'userCount'">
            <a-tag color="blue">{{ record.userCount || 0 }} 人</a-tag>
          </template>
          <template v-if="column.key === 'action'">
            <a-space>
              <a-button type="link" size="small" @click="handleEdit(record)"><EditOutlined /> 编辑</a-button>
              <a-button type="link" size="small" @click="handlePermission(record)">
                <SafetyCertificateOutlined /> 权限
              </a-button>
              <a-popconfirm title="确定要删除该角色吗？" @confirm="handleDelete(record)">
                <a-button type="link" size="small" danger :disabled="record.code === 'admin'">
                  <DeleteOutlined /> 删除
                </a-button>
              </a-popconfirm>
            </a-space>
          </template>
        </template>
      </a-table>
    </div>

    <!-- 新增/编辑角色 -->
    <a-modal v-model:open="modalVisible" :title="isEdit ? '编辑角色' : '新增角色'" :confirm-loading="submitLoading" @ok="handleSubmit">
      <a-form ref="formRef" :model="formState" :rules="formRules" :label-col="{ span: 5 }" :wrapper-col="{ span: 18 }">
        <a-form-item label="角色名称" name="name">
          <a-input v-model:value="formState.name" placeholder="请输入角色名称" />
        </a-form-item>
        <a-form-item label="角色编码" name="code">
          <a-input v-model:value="formState.code" :disabled="isEdit" placeholder="如: editor" />
        </a-form-item>
        <a-form-item label="排序" name="sort">
          <a-input-number v-model:value="formState.sort" :min="0" style="width: 100%" />
        </a-form-item>
        <a-form-item label="状态" name="status">
          <a-radio-group v-model:value="formState.status">
            <a-radio :value="1">启用</a-radio>
            <a-radio :value="0">禁用</a-radio>
          </a-radio-group>
        </a-form-item>
        <a-form-item label="描述" name="description">
          <a-textarea v-model:value="formState.description" :rows="3" />
        </a-form-item>
      </a-form>
    </a-modal>

    <!-- 分配菜单权限 -->
    <a-modal
      v-model:open="permissionVisible"
      title="分配菜单权限"
      width="560px"
      :confirm-loading="permissionLoading"
      @ok="handlePermissionOk"
    >
      <p class="mb-md">为角色 <strong>{{ currentRole?.name }}</strong> 分配菜单与操作权限：</p>
      <a-tree
        v-model:checkedKeys="checkedMenuIds"
        :tree-data="menuTree"
        checkable
        default-expand-all
        :field-names="{ title: 'name', key: 'id', children: 'children' }"
      />
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { message } from 'ant-design-vue'
import type { FormInstance } from 'ant-design-vue'
import {
  SearchOutlined,
  ReloadOutlined,
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  SafetyCertificateOutlined
} from '@ant-design/icons-vue'
import {
  getRoleList,
  createRole,
  updateRole,
  deleteRole,
  updateRoleStatus,
  getRoleMenus,
  assignRoleMenus,
  getMenuTree
} from '@/api/user'
import type { SysRole, SysMenu } from '@/types'

const loading = ref(false)
const dataList = ref<SysRole[]>([])
const pagination = reactive({ current: 1, pageSize: 10, total: 0 })
const searchForm = reactive({ name: '', code: '', status: undefined as number | undefined })

const columns = [
  { title: '角色名称', dataIndex: 'name', key: 'name' },
  { title: '角色编码', dataIndex: 'code', key: 'code' },
  { title: '用户数', key: 'userCount', width: 100 },
  { title: '状态', key: 'status', width: 100 },
  { title: '描述', dataIndex: 'description', key: 'description', ellipsis: true },
  { title: '创建时间', dataIndex: 'createTime', key: 'createTime', width: 180 },
  { title: '操作', key: 'action', width: 220 }
]

const modalVisible = ref(false)
const submitLoading = ref(false)
const isEdit = ref(false)
const formRef = ref<FormInstance>()
const formState = reactive({
  id: undefined as number | undefined,
  name: '',
  code: '',
  sort: 0,
  status: 1,
  description: ''
})

const formRules = {
  name: [{ required: true, message: '请输入角色名称', trigger: 'blur' }],
  code: [{ required: true, message: '请输入角色编码', trigger: 'blur' }]
}

const permissionVisible = ref(false)
const permissionLoading = ref(false)
const currentRole = ref<SysRole | null>(null)
const menuTree = ref<SysMenu[]>([])
const checkedMenuIds = ref<number[]>([])

async function loadData() {
  loading.value = true
  try {
    const res = await getRoleList({
      current: pagination.current,
      size: pagination.pageSize,
      name: searchForm.name || undefined,
      code: searchForm.code || undefined,
      status: searchForm.status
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
  searchForm.name = ''
  searchForm.code = ''
  searchForm.status = undefined
  handleSearch()
}

function handleTableChange(pag: any) {
  pagination.current = pag.current
  pagination.pageSize = pag.pageSize
  loadData()
}

function handleAdd() {
  isEdit.value = false
  Object.assign(formState, { id: undefined, name: '', code: '', sort: 0, status: 1, description: '' })
  modalVisible.value = true
}

function handleEdit(record: SysRole) {
  isEdit.value = true
  Object.assign(formState, record)
  modalVisible.value = true
}

async function handleSubmit() {
  await formRef.value?.validate()
  submitLoading.value = true
  try {
    if (isEdit.value && formState.id) {
      await updateRole(formState.id, formState)
      message.success('更新成功')
    } else {
      await createRole(formState)
      message.success('创建成功')
    }
    modalVisible.value = false
    loadData()
  } finally {
    submitLoading.value = false
  }
}

async function handleDelete(record: SysRole) {
  await deleteRole(record.id)
  message.success('删除成功')
  loadData()
}

async function handleStatusChange(record: SysRole, checked: boolean) {
  const next = checked ? 1 : 0
  await updateRoleStatus(record.id, next)
  record.status = next
  message.success(`角色「${record.name}」已${checked ? '启用' : '禁用'}`)
}

async function handlePermission(record: SysRole) {
  currentRole.value = record
  const [treeRes, roleMenusRes] = await Promise.all([getMenuTree(), getRoleMenus(record.id)])
  menuTree.value = treeRes.data || []
  checkedMenuIds.value = roleMenusRes.data || []
  permissionVisible.value = true
}

async function handlePermissionOk() {
  if (!currentRole.value) return
  permissionLoading.value = true
  try {
    const ids = Array.isArray(checkedMenuIds.value)
      ? checkedMenuIds.value
      : (checkedMenuIds.value as any).checked || []
    await assignRoleMenus(currentRole.value.id, ids)
    message.success('权限分配成功')
    permissionVisible.value = false
  } finally {
    permissionLoading.value = false
  }
}

onMounted(() => loadData())
</script>

<style lang="scss" scoped>
.search-section {
  padding: 20px;
  margin-bottom: 16px;
}
</style>
