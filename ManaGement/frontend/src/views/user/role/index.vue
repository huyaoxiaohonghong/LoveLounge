<template>
  <div class="role-page">
    <!-- 搜索区域 -->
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
            <a-button type="primary" html-type="submit">
              <SearchOutlined /> 查询
            </a-button>
            <a-button @click="handleReset">
              <ReloadOutlined /> 重置
            </a-button>
          </a-space>
        </a-form-item>
      </a-form>
    </div>

    <!-- 操作栏 -->
    <div class="action-bar">
      <a-space>
        <a-button type="primary" @click="handleAdd">
          <PlusOutlined /> 新增角色
        </a-button>
      </a-space>
      <a-button @click="loadData">
        <ReloadOutlined /> 刷新
      </a-button>
    </div>

    <!-- 数据表格 -->
    <div class="table-section glass-card">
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
              <a-tooltip title="编辑">
                <a-button type="link" size="small" @click="handleEdit(record)">
                  <EditOutlined />
                </a-button>
              </a-tooltip>
              <a-tooltip title="分配权限">
                <a-button type="link" size="small" @click="handlePermission(record)">
                  <SafetyCertificateOutlined />
                </a-button>
              </a-tooltip>
              <a-tooltip title="数据权限">
                <a-button type="link" size="small" @click="handleDataScope(record)">
                  <DatabaseOutlined />
                </a-button>
              </a-tooltip>
              <a-tooltip title="删除">
                <a-popconfirm
                  title="确定要删除该角色吗？"
                  @confirm="handleDelete(record)"
                >
                  <a-button type="link" size="small" danger :disabled="record.code === 'admin'">
                    <DeleteOutlined />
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
      :title="isEdit ? '编辑角色' : '新增角色'"
      :confirm-loading="submitLoading"
      :width="560"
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
        <a-form-item label="角色名称" name="name">
          <a-input v-model:value="formState.name" placeholder="请输入角色名称" />
        </a-form-item>
        <a-form-item label="角色编码" name="code">
          <a-input v-model:value="formState.code" :disabled="isEdit" placeholder="请输入角色编码，如: admin" />
        </a-form-item>
        <a-form-item label="显示顺序" name="sort">
          <a-input-number v-model:value="formState.sort" :min="0" style="width: 100%" />
        </a-form-item>
        <a-form-item label="状态" name="status">
          <a-radio-group v-model:value="formState.status">
            <a-radio :value="1">启用</a-radio>
            <a-radio :value="0">禁用</a-radio>
          </a-radio-group>
        </a-form-item>
        <a-form-item label="描述" name="description">
          <a-textarea v-model:value="formState.description" :rows="3" placeholder="请输入描述" />
        </a-form-item>
      </a-form>
    </a-modal>

    <!-- 分配权限弹窗 -->
    <a-modal
      v-model:open="permissionVisible"
      title="分配菜单权限"
      width="600px"
      :confirm-loading="permissionLoading"
      @ok="handlePermissionOk"
    >
      <div class="permission-content">
        <p class="permission-tip">为角色 <strong>{{ currentRole?.name }}</strong> 分配菜单权限：</p>
        <div class="tree-actions">
          <a-checkbox v-model:checked="checkAll" @change="handleCheckAll">全选/全不选</a-checkbox>
          <a-checkbox v-model:checked="expandAllTree" @change="handleExpandAllTree">展开/收起</a-checkbox>
          <a-checkbox v-model:checked="checkStrictly">父子联动</a-checkbox>
        </div>
        <a-tree
          v-model:checkedKeys="checkedMenuIds"
          v-model:expandedKeys="expandedKeys"
          :tree-data="menuTree"
          checkable
          :check-strictly="!checkStrictly"
          :field-names="{ title: 'name', key: 'id' }"
          class="permission-tree"
        />
      </div>
    </a-modal>

    <!-- 数据权限弹窗 -->
    <a-modal
      v-model:open="dataScopeVisible"
      title="分配数据权限"
      :confirm-loading="dataScopeLoading"
      @ok="handleDataScopeOk"
    >
      <a-form :label-col="{ span: 6 }" :wrapper-col="{ span: 17 }">
        <a-form-item label="角色名称">
          <a-input :value="currentRole?.name" disabled />
        </a-form-item>
        <a-form-item label="数据范围">
          <a-select v-model:value="dataScope" style="width: 100%">
            <a-select-option :value="1">全部数据权限</a-select-option>
            <a-select-option :value="2">自定义数据权限</a-select-option>
            <a-select-option :value="3">本部门数据权限</a-select-option>
            <a-select-option :value="4">本部门及以下数据权限</a-select-option>
            <a-select-option :value="5">仅本人数据权限</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item v-if="dataScope === 2" label="数据权限">
          <a-tree
            v-model:checkedKeys="checkedDeptIds"
            :tree-data="deptTree"
            checkable
            default-expand-all
            :field-names="{ title: 'name', key: 'id' }"
          />
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import {
  SearchOutlined,
  ReloadOutlined,
  PlusOutlined,
  DeleteOutlined,
  EditOutlined,
  SafetyCertificateOutlined,
  DatabaseOutlined
} from '@ant-design/icons-vue'
import { message } from 'ant-design-vue'
import type { FormInstance } from 'ant-design-vue'

// 搜索表单
const searchForm = reactive({
  name: '',
  code: '',
  status: undefined as number | undefined
})

// 表格
const loading = ref(false)
const dataList = ref<any[]>([])

const columns = [
  { title: '角色名称', dataIndex: 'name', key: 'name', width: 150 },
  { title: '角色编码', dataIndex: 'code', key: 'code', width: 120 },
  { title: '用户数', key: 'userCount', width: 100 },
  { title: '显示顺序', dataIndex: 'sort', key: 'sort', width: 100 },
  { title: '状态', key: 'status', width: 100 },
  { title: '描述', dataIndex: 'description', key: 'description', ellipsis: true },
  { title: '创建时间', dataIndex: 'createTime', key: 'createTime', width: 180 },
  { title: '操作', key: 'action', width: 180, fixed: 'right' }
]

const pagination = reactive({
  current: 1,
  pageSize: 10,
  total: 0,
  showSizeChanger: true,
  showTotal: (total: number) => `共 ${total} 条`
})

// 弹窗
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
  code: [
    { required: true, message: '请输入角色编码', trigger: 'blur' },
    { pattern: /^[a-zA-Z][a-zA-Z0-9_]*$/, message: '编码必须以字母开头，只能包含字母、数字、下划线', trigger: 'blur' }
  ]
}

// 权限分配
const permissionVisible = ref(false)
const permissionLoading = ref(false)
const currentRole = ref<any>(null)
const checkedMenuIds = ref<number[]>([])
const expandedKeys = ref<number[]>([])
const menuTree = ref<any[]>([])
const checkAll = ref(false)
const expandAllTree = ref(true)
const checkStrictly = ref(true)

// 数据权限
const dataScopeVisible = ref(false)
const dataScopeLoading = ref(false)
const dataScope = ref(1)
const checkedDeptIds = ref<number[]>([])
const deptTree = ref([
  {
    id: 1, name: '总公司', children: [
      { id: 10, name: '研发部门' },
      { id: 11, name: '市场部门' },
      { id: 12, name: '财务部门' }
    ]
  }
])

// 加载角色数据
async function loadData() {
  loading.value = true
  try {
    await new Promise(resolve => setTimeout(resolve, 500))
    dataList.value = [
      { id: 1, name: '超级管理员', code: 'admin', sort: 1, status: 1, userCount: 1, description: '拥有所有权限', createTime: '2024-01-01 00:00:00' },
      { id: 2, name: '普通用户', code: 'user', sort: 2, status: 1, userCount: 128, description: '普通用户角色，具有基本浏览权限', createTime: '2024-01-01 00:00:00' },
      { id: 3, name: '内容编辑', code: 'editor', sort: 3, status: 1, userCount: 15, description: '内容管理员，可以管理文章、分类等内容', createTime: '2024-01-02 00:00:00' },
      { id: 4, name: '审核员', code: 'auditor', sort: 4, status: 1, userCount: 5, description: '内容审核人员', createTime: '2024-01-03 00:00:00' },
      { id: 5, name: '测试角色', code: 'test', sort: 99, status: 0, userCount: 0, description: '测试用角色', createTime: '2024-01-04 00:00:00' }
    ]
    pagination.total = 5
  } finally {
    loading.value = false
  }
}

// 加载菜单树
function loadMenuTree() {
  menuTree.value = [
    { id: 1, name: '仪表盘', children: [] },
    {
      id: 10, name: '用户管理', children: [
        { id: 11, name: '用户列表', children: [
          { id: 111, name: '查询用户' },
          { id: 112, name: '新增用户' },
          { id: 113, name: '修改用户' },
          { id: 114, name: '删除用户' }
        ]},
        { id: 12, name: '角色管理', children: [
          { id: 121, name: '查询角色' },
          { id: 122, name: '新增角色' },
          { id: 123, name: '修改角色' },
          { id: 124, name: '删除角色' }
        ]},
        { id: 13, name: '菜单管理' }
      ]
    },
    {
      id: 20, name: '内容管理', children: [
        { id: 21, name: '文章管理' },
        { id: 22, name: '分类管理' },
        { id: 23, name: '标签管理' },
        { id: 24, name: '文件管理' }
      ]
    },
    {
      id: 30, name: '系统设置', children: [
        { id: 31, name: '系统配置' },
        { id: 32, name: '数据字典' },
        { id: 33, name: '操作日志' }
      ]
    }
  ]
  expandedKeys.value = [10, 11, 12, 20, 30]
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

function handleEdit(record: any) {
  isEdit.value = true
  Object.assign(formState, record)
  modalVisible.value = true
}

async function handleSubmit() {
  try {
    await formRef.value?.validate()
    submitLoading.value = true
    await new Promise(resolve => setTimeout(resolve, 500))
    message.success(isEdit.value ? '更新成功' : '创建成功')
    modalVisible.value = false
    loadData()
  } finally {
    submitLoading.value = false
  }
}

function handleDelete(record: any) {
  message.success('删除成功')
  loadData()
}

function handleStatusChange(record: any, checked: boolean) {
  record.status = checked ? 1 : 0
  message.success(`已${checked ? '启用' : '禁用'}角色: ${record.name}`)
}

function handlePermission(record: any) {
  currentRole.value = record
  loadMenuTree()
  // 模拟已有权限
  if (record.code === 'admin') {
    checkedMenuIds.value = [1, 10, 11, 111, 112, 113, 114, 12, 121, 122, 123, 124, 13, 20, 21, 22, 23, 24, 30, 31, 32, 33]
  } else if (record.code === 'editor') {
    checkedMenuIds.value = [1, 20, 21, 22, 23, 24]
  } else {
    checkedMenuIds.value = [1]
  }
  permissionVisible.value = true
}

function handleCheckAll(e: any) {
  if (e.target.checked) {
    const allKeys: number[] = []
    const getKeys = (list: any[]) => {
      list.forEach(item => {
        allKeys.push(item.id)
        if (item.children) getKeys(item.children)
      })
    }
    getKeys(menuTree.value)
    checkedMenuIds.value = allKeys
  } else {
    checkedMenuIds.value = []
  }
}

function handleExpandAllTree(e: any) {
  if (e.target.checked) {
    const keys: number[] = []
    const getKeys = (list: any[]) => {
      list.forEach(item => {
        if (item.children?.length) {
          keys.push(item.id)
          getKeys(item.children)
        }
      })
    }
    getKeys(menuTree.value)
    expandedKeys.value = keys
  } else {
    expandedKeys.value = []
  }
}

async function handlePermissionOk() {
  try {
    permissionLoading.value = true
    await new Promise(resolve => setTimeout(resolve, 500))
    message.success('权限分配成功')
    permissionVisible.value = false
  } finally {
    permissionLoading.value = false
  }
}

function handleDataScope(record: any) {
  currentRole.value = record
  dataScope.value = 1
  checkedDeptIds.value = []
  dataScopeVisible.value = true
}

async function handleDataScopeOk() {
  try {
    dataScopeLoading.value = true
    await new Promise(resolve => setTimeout(resolve, 500))
    message.success('数据权限分配成功')
    dataScopeVisible.value = false
  } finally {
    dataScopeLoading.value = false
  }
}

onMounted(() => {
  loadData()
})
</script>

<style lang="scss" scoped>
@use '@/styles/variables' as *;

.role-page {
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

.modal-form {
  padding-top: 16px;
}

.permission-content {
  .permission-tip {
    margin-bottom: 16px;
    color: $text-secondary;

    strong {
      color: $primary-light;
    }
  }

  .tree-actions {
    display: flex;
    gap: 24px;
    margin-bottom: 16px;
    padding-bottom: 16px;
    border-bottom: 1px solid $glass-border;
  }

  .permission-tree {
    max-height: 400px;
    overflow-y: auto;
    padding: 8px;
    background: rgba(255, 255, 255, 0.03);
    border-radius: 8px;
  }
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}
</style>
