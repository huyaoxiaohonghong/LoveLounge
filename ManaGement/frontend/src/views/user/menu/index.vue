<template>
  <div class="menu-page">
    <!-- 搜索区域 -->
    <div class="search-section glass-card">
      <a-form layout="inline" :model="searchForm" @finish="handleSearch">
        <a-form-item label="菜单名称">
          <a-input v-model:value="searchForm.name" placeholder="请输入菜单名称" allow-clear />
        </a-form-item>
        <a-form-item label="状态">
          <a-select v-model:value="searchForm.status" placeholder="请选择状态" style="width: 120px" allow-clear>
            <a-select-option :value="1">显示</a-select-option>
            <a-select-option :value="0">隐藏</a-select-option>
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
        <a-button type="primary" @click="handleAdd()">
          <PlusOutlined /> 新增菜单
        </a-button>
        <a-button @click="handleExpandAll">
          <component :is="expandAll ? 'MinusSquareOutlined' : 'PlusSquareOutlined'" />
          {{ expandAll ? '收起全部' : '展开全部' }}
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
        :expanded-row-keys="expandedRowKeys"
        row-key="id"
        :pagination="false"
        :scroll="{ x: 1200 }"
        @expand="handleExpand"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'name'">
            <span class="menu-name">
              <component v-if="record.icon" :is="getIcon(record.icon)" class="menu-icon" />
              {{ record.name }}
            </span>
          </template>
          <template v-if="column.key === 'type'">
            <a-tag :color="typeColors[record.type]">
              <component :is="typeIcons[record.type]" />
              {{ typeLabels[record.type] }}
            </a-tag>
          </template>
          <template v-if="column.key === 'visible'">
            <a-switch
              :checked="record.visible === 1"
              checked-children="显示"
              un-checked-children="隐藏"
              @change="(checked: boolean) => handleVisibleChange(record, checked)"
            />
          </template>
          <template v-if="column.key === 'action'">
            <a-space>
              <a-tooltip v-if="record.type !== 2" title="新增子菜单">
                <a-button type="link" size="small" @click="handleAdd(record)">
                  <PlusOutlined />
                </a-button>
              </a-tooltip>
              <a-tooltip title="编辑">
                <a-button type="link" size="small" @click="handleEdit(record)">
                  <EditOutlined />
                </a-button>
              </a-tooltip>
              <a-tooltip title="删除">
                <a-popconfirm title="确定要删除该菜单吗？删除后将无法恢复" @confirm="handleDelete(record)">
                  <a-button type="link" size="small" danger>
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
      :title="isEdit ? '编辑菜单' : '新增菜单'"
      width="650px"
      :confirm-loading="submitLoading"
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
        <a-form-item label="上级菜单" name="parentId">
          <a-tree-select
            v-model:value="formState.parentId"
            :tree-data="menuOptions"
            :field-names="{ label: 'name', value: 'id' }"
            placeholder="请选择上级菜单"
            allow-clear
            tree-default-expand-all
          />
        </a-form-item>
        <a-form-item label="菜单类型" name="type">
          <a-radio-group v-model:value="formState.type" button-style="solid">
            <a-radio-button :value="0">
              <FolderOutlined /> 目录
            </a-radio-button>
            <a-radio-button :value="1">
              <FileOutlined /> 菜单
            </a-radio-button>
            <a-radio-button :value="2">
              <ThunderboltOutlined /> 按钮
            </a-radio-button>
          </a-radio-group>
        </a-form-item>
        <a-form-item label="菜单名称" name="name">
          <a-input v-model:value="formState.name" placeholder="请输入菜单名称" />
        </a-form-item>
        <a-form-item v-if="formState.type !== 2" label="路由路径" name="path">
          <a-input v-model:value="formState.path" placeholder="请输入路由路径，如: /user/list">
            <template #prefix>/</template>
          </a-input>
        </a-form-item>
        <a-form-item v-if="formState.type === 1" label="组件路径" name="component">
          <a-input v-model:value="formState.component" placeholder="如: views/user/user/index">
            <template #prefix>@/</template>
          </a-input>
        </a-form-item>
        <a-form-item v-if="formState.type !== 2" label="图标" name="icon">
          <a-input v-model:value="formState.icon" placeholder="请输入图标名称">
            <template #suffix>
              <a-tooltip title="图标预览">
                <component v-if="formState.icon" :is="getIcon(formState.icon)" />
              </a-tooltip>
            </template>
          </a-input>
        </a-form-item>
        <a-form-item v-if="formState.type === 2" label="权限标识" name="permission">
          <a-input v-model:value="formState.permission" placeholder="如: system:user:add" />
        </a-form-item>
        <a-row>
          <a-col :span="12">
            <a-form-item label="排序" name="sort" :label-col="{ span: 10 }" :wrapper-col="{ span: 13 }">
              <a-input-number v-model:value="formState.sort" :min="0" style="width: 100%" />
            </a-form-item>
          </a-col>
          <a-col v-if="formState.type !== 2" :span="12">
            <a-form-item label="是否可见" name="visible" :label-col="{ span: 10 }" :wrapper-col="{ span: 13 }">
              <a-switch
                v-model:checked="formState.visible"
                :checked-value="1"
                :un-checked-value="0"
                checked-children="显示"
                un-checked-children="隐藏"
              />
            </a-form-item>
          </a-col>
        </a-row>
        <a-form-item v-if="formState.type === 1" label="是否缓存" name="keepAlive">
          <a-switch
            v-model:checked="formState.keepAlive"
            :checked-value="1"
            :un-checked-value="0"
            checked-children="缓存"
            un-checked-children="不缓存"
          />
          <span class="form-tip">选择缓存则会被 keep-alive 缓存</span>
        </a-form-item>
        <a-form-item v-if="formState.type === 1" label="是否外链" name="external">
          <a-switch
            v-model:checked="formState.external"
            :checked-value="1"
            :un-checked-value="0"
            checked-children="是"
            un-checked-children="否"
          />
          <span class="form-tip">选择是则路由将在新窗口打开</span>
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, h } from 'vue'
import {
  SearchOutlined,
  ReloadOutlined,
  PlusOutlined,
  DeleteOutlined,
  EditOutlined,
  FolderOutlined,
  FileOutlined,
  ThunderboltOutlined,
  DashboardOutlined,
  UserOutlined,
  FileTextOutlined,
  SettingOutlined,
  TeamOutlined,
  SafetyCertificateOutlined,
  MenuOutlined,
  ReadOutlined,
  AppstoreOutlined,
  TagsOutlined,
  FolderOpenOutlined,
  ToolOutlined,
  BookOutlined,
  FileSearchOutlined,
  PlusSquareOutlined,
  MinusSquareOutlined
} from '@ant-design/icons-vue'
import { message } from 'ant-design-vue'
import type { FormInstance } from 'ant-design-vue'

// 搜索表单
const searchForm = reactive({
  name: '',
  status: undefined as number | undefined
})

// 图标映射
const iconMap: Record<string, any> = {
  DashboardOutlined,
  UserOutlined,
  FileTextOutlined,
  SettingOutlined,
  TeamOutlined,
  SafetyCertificateOutlined,
  MenuOutlined,
  ReadOutlined,
  AppstoreOutlined,
  TagsOutlined,
  FolderOutlined,
  FolderOpenOutlined,
  ToolOutlined,
  BookOutlined,
  FileSearchOutlined
}

function getIcon(iconName: string) {
  return iconMap[iconName] || null
}

// 类型标签
const typeLabels: Record<number, string> = { 0: '目录', 1: '菜单', 2: '按钮' }
const typeColors: Record<number, string> = { 0: 'blue', 1: 'green', 2: 'orange' }
const typeIcons: Record<number, any> = {
  0: FolderOutlined,
  1: FileOutlined,
  2: ThunderboltOutlined
}

// 表格
const loading = ref(false)
const dataList = ref<any[]>([])
const expandedRowKeys = ref<number[]>([])
const expandAll = ref(false)

const columns = [
  { title: '菜单名称', key: 'name', width: 220 },
  { title: '类型', key: 'type', width: 100 },
  { title: '路由路径', dataIndex: 'path', key: 'path', width: 180, ellipsis: true },
  { title: '组件路径', dataIndex: 'component', key: 'component', width: 200, ellipsis: true },
  { title: '权限标识', dataIndex: 'permission', key: 'permission', width: 160, ellipsis: true },
  { title: '排序', dataIndex: 'sort', key: 'sort', width: 80 },
  { title: '可见', key: 'visible', width: 100 },
  { title: '操作', key: 'action', width: 140, fixed: 'right' }
]

// 弹窗
const modalVisible = ref(false)
const submitLoading = ref(false)
const isEdit = ref(false)
const formRef = ref<FormInstance>()
const formState = reactive({
  id: undefined as number | undefined,
  parentId: 0,
  name: '',
  path: '',
  component: '',
  icon: '',
  type: 1,
  permission: '',
  sort: 0,
  visible: 1,
  keepAlive: 1,
  external: 0
})

const formRules = {
  name: [{ required: true, message: '请输入菜单名称', trigger: 'blur' }],
  path: [{ required: true, message: '请输入路由路径', trigger: 'blur' }]
}

// 菜单选项
const menuOptions = computed(() => {
  const filterMenus = (list: any[]): any[] => {
    return list
      .filter(item => item.type !== 2)
      .map(item => ({
        ...item,
        children: item.children ? filterMenus(item.children) : undefined
      }))
  }
  return [{ id: 0, name: '根目录', children: filterMenus(dataList.value) }]
})

async function loadData() {
  loading.value = true
  try {
    await new Promise(resolve => setTimeout(resolve, 300))
    dataList.value = [
      { id: 1, name: '仪表盘', path: '/dashboard', component: 'views/dashboard/index', icon: 'DashboardOutlined', type: 1, sort: 1, visible: 1 },
      {
        id: 10, name: '用户管理', path: '/user', icon: 'UserOutlined', type: 0, sort: 10, visible: 1,
        children: [
          { id: 11, name: '用户列表', path: '/user/list', component: 'views/user/user/index', type: 1, sort: 1, visible: 1, permission: 'system:user:list',
            children: [
              { id: 111, name: '查询用户', type: 2, permission: 'system:user:query', sort: 1 },
              { id: 112, name: '新增用户', type: 2, permission: 'system:user:add', sort: 2 },
              { id: 113, name: '修改用户', type: 2, permission: 'system:user:edit', sort: 3 },
              { id: 114, name: '删除用户', type: 2, permission: 'system:user:delete', sort: 4 },
              { id: 115, name: '重置密码', type: 2, permission: 'system:user:resetPwd', sort: 5 }
            ]
          },
          { id: 12, name: '角色管理', path: '/user/role', component: 'views/user/role/index', type: 1, sort: 2, visible: 1, permission: 'system:role:list' },
          { id: 13, name: '菜单管理', path: '/user/menu', component: 'views/user/menu/index', type: 1, sort: 3, visible: 1, permission: 'system:menu:list' }
        ]
      },
      {
        id: 20, name: '内容管理', path: '/content', icon: 'FileTextOutlined', type: 0, sort: 20, visible: 1,
        children: [
          { id: 21, name: '文章管理', path: '/content/article', component: 'views/content/article/index', type: 1, sort: 1, visible: 1 },
          { id: 22, name: '分类管理', path: '/content/category', component: 'views/content/category/index', type: 1, sort: 2, visible: 1 },
          { id: 23, name: '标签管理', path: '/content/tag', component: 'views/content/tag/index', type: 1, sort: 3, visible: 1 },
          { id: 24, name: '文件管理', path: '/content/file', component: 'views/content/file/index', type: 1, sort: 4, visible: 1 }
        ]
      },
      {
        id: 30, name: '系统设置', path: '/system', icon: 'SettingOutlined', type: 0, sort: 30, visible: 1,
        children: [
          { id: 31, name: '系统配置', path: '/system/config', component: 'views/system/config/index', type: 1, sort: 1, visible: 1 },
          { id: 32, name: '数据字典', path: '/system/dict', component: 'views/system/dict/index', type: 1, sort: 2, visible: 1 },
          { id: 33, name: '操作日志', path: '/system/log', component: 'views/system/log/index', type: 1, sort: 3, visible: 1 }
        ]
      }
    ]
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  loadData()
}

function handleReset() {
  searchForm.name = ''
  searchForm.status = undefined
  loadData()
}

function handleExpand(expanded: boolean, record: any) {
  if (expanded) {
    expandedRowKeys.value.push(record.id)
  } else {
    expandedRowKeys.value = expandedRowKeys.value.filter(id => id !== record.id)
  }
}

function handleExpandAll() {
  if (expandAll.value) {
    expandedRowKeys.value = []
  } else {
    const keys: number[] = []
    const getKeys = (list: any[]) => {
      list.forEach(item => {
        if (item.children?.length) {
          keys.push(item.id)
          getKeys(item.children)
        }
      })
    }
    getKeys(dataList.value)
    expandedRowKeys.value = keys
  }
  expandAll.value = !expandAll.value
}

function handleAdd(parent?: any) {
  isEdit.value = false
  Object.assign(formState, {
    id: undefined,
    parentId: parent?.id || 0,
    name: '',
    path: '',
    component: '',
    icon: '',
    type: parent ? (parent.type === 0 ? 1 : 2) : 0,
    permission: '',
    sort: 0,
    visible: 1,
    keepAlive: 1,
    external: 0
  })
  modalVisible.value = true
}

function handleEdit(record: any) {
  isEdit.value = true
  Object.assign(formState, {
    ...record,
    keepAlive: record.keepAlive ?? 1,
    external: record.external ?? 0
  })
  modalVisible.value = true
}

async function handleSubmit() {
  try {
    await formRef.value?.validate()
    submitLoading.value = true
    await new Promise(resolve => setTimeout(resolve, 300))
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

function handleVisibleChange(record: any, checked: boolean) {
  record.visible = checked ? 1 : 0
  message.success(`菜单 "${record.name}" 已${checked ? '显示' : '隐藏'}`)
}

onMounted(() => {
  loadData()
})
</script>

<style lang="scss" scoped>
@use '@/styles/variables' as *;

.menu-page {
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

.menu-name {
  display: flex;
  align-items: center;
  gap: 8px;

  .menu-icon {
    color: $primary-light;
    font-size: 16px;
  }
}

.modal-form {
  padding-top: 16px;
}

.form-tip {
  margin-left: 12px;
  font-size: 12px;
  color: $text-muted;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}
</style>
