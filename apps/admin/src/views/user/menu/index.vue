<template>
  <div class="menu-page">
    <div class="search-section glass-card">
      <a-form layout="inline" :model="searchForm" @finish="loadData">
        <a-form-item label="菜单名称">
          <a-input v-model:value="searchForm.name" placeholder="请输入菜单名称" allow-clear />
        </a-form-item>
        <a-form-item label="状态">
          <a-select v-model:value="searchForm.status" placeholder="可见性" style="width: 120px" allow-clear>
            <a-select-option :value="1">显示</a-select-option>
            <a-select-option :value="0">隐藏</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item>
          <a-space>
            <a-button type="primary" html-type="submit"><MicroIcon name="search" /> 查询</a-button>
            <a-button @click="handleReset"><MicroIcon name="reload" /> 重置</a-button>
          </a-space>
        </a-form-item>
      </a-form>
    </div>

    <div class="table-toolbar">
      <a-button type="primary" @click="handleAdd()"><MicroIcon name="plus" /> 新增菜单</a-button>
      <a-button @click="loadData"><MicroIcon name="reload" /> 刷新</a-button>
    </div>

    <div class="glass-card p-md">
      <a-table
        :columns="columns"
        :data-source="dataList"
        :loading="loading"
        :scroll="{ x: 1020 }"
        row-key="id"
        :pagination="false"
        :default-expand-all-rows="true"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'icon'">
            <AtelierIcon v-if="record.icon" :name="record.icon" :size="24" :alt="record.name" />
            <span v-else style="color: #6b635b">-</span>
          </template>
          <template v-if="column.key === 'type'">
            <a-tag :color="typeColors[record.type]">{{ typeLabels[record.type] }}</a-tag>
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
              <a-button v-if="record.type !== 2" type="link" size="small" @click="handleAdd(record)">新增子项</a-button>
              <a-button type="link" size="small" @click="handleEdit(record)">编辑</a-button>
              <a-popconfirm title="确定删除该菜单？" @confirm="handleDelete(record)">
                <a-button type="link" size="small" danger>删除</a-button>
              </a-popconfirm>
            </a-space>
          </template>
        </template>
      </a-table>
    </div>

    <a-modal v-model:open="modalVisible" :title="isEdit ? '编辑菜单' : '新增菜单'" :confirm-loading="submitLoading" @ok="handleSubmit" width="600px">
      <a-form ref="formRef" :model="formState" :rules="formRules" :label-col="{ span: 5 }" :wrapper-col="{ span: 18 }">
        <a-form-item label="上级菜单" name="parentId">
          <a-tree-select
            v-model:value="formState.parentId"
            :tree-data="menuOptions"
            :field-names="{ label: 'name', value: 'id', children: 'children' }"
            tree-default-expand-all
          />
        </a-form-item>
        <a-form-item label="类型" name="type">
          <a-radio-group v-model:value="formState.type">
            <a-radio :value="0">目录</a-radio>
            <a-radio :value="1">菜单</a-radio>
            <a-radio :value="2">按钮</a-radio>
          </a-radio-group>
        </a-form-item>
        <a-form-item label="菜单名称" name="name">
          <a-input v-model:value="formState.name" placeholder="请输入名称" />
        </a-form-item>
        <a-form-item v-if="formState.type !== 2" label="路由路径" name="path">
          <a-input v-model:value="formState.path" placeholder="如: /love-card" />
        </a-form-item>
        <a-form-item v-if="formState.type === 1" label="组件路径" name="component">
          <a-input v-model:value="formState.component" placeholder="如: love-card/index" />
        </a-form-item>
        <a-form-item label="权限标识" name="permission">
          <a-input v-model:value="formState.permission" placeholder="如: love:card:list" />
        </a-form-item>
        <a-form-item label="图标" name="icon">
          <a-select
            v-model:value="formState.icon"
            placeholder="选择星夜工坊主题图标"
            allow-clear
            show-search
            option-filter-prop="label"
          >
            <a-select-option
              v-for="opt in ATELIER_MENU_ICON_OPTIONS"
              :key="opt.value"
              :value="opt.value"
              :label="`${opt.label} ${opt.value}`"
            >
              <span style="display: inline-flex; align-items: center; gap: 8px">
                <AtelierIcon :name="opt.value" :size="20" />
                <span>{{ opt.label }}</span>
              </span>
            </a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="排序" name="sort">
          <a-input-number v-model:value="formState.sort" :min="0" style="width: 100%" />
        </a-form-item>
        <a-form-item label="可见" name="visible">
          <a-radio-group v-model:value="formState.visible">
            <a-radio :value="1">显示</a-radio>
            <a-radio :value="0">隐藏</a-radio>
          </a-radio-group>
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { message } from 'ant-design-vue'
import type { FormInstance } from 'ant-design-vue'
import MicroIcon from '@/components/MicroIcon.vue'
import AtelierIcon from '@/components/AtelierIcon.vue'
import { ATELIER_MENU_ICON_OPTIONS } from '@/constants/atelierIcons'
import { getMenuList, createMenu, updateMenu, deleteMenu, updateMenuVisible } from '@/api/user'
import type { SysMenu } from '@/types'

const loading = ref(false)
const dataList = ref<SysMenu[]>([])
const searchForm = reactive({ name: '', status: undefined as number | undefined })

const typeLabels: Record<number, string> = { 0: '目录', 1: '菜单', 2: '按钮' }
const typeColors: Record<number, string> = { 0: 'blue', 1: 'purple', 2: 'green' }

const columns = [
  { title: '菜单名称', dataIndex: 'name', key: 'name', width: 220 },
  { title: '图标', key: 'icon', width: 76, align: 'center' as const },
  { title: '类型', key: 'type', width: 90 },
  { title: '路由路径', dataIndex: 'path', key: 'path', ellipsis: true },
  { title: '权限标识', dataIndex: 'permission', key: 'permission', ellipsis: true },
  { title: '排序', dataIndex: 'sort', key: 'sort', width: 80 },
  { title: '可见', key: 'visible', width: 90 },
  { title: '操作', key: 'action', width: 210 }
]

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
  visible: 1
})

const formRules = {
  name: [{ required: true, message: '请输入菜单名称', trigger: 'blur' }]
}

const menuOptions = computed(() => {
  const filterNonButtons = (list: SysMenu[]): SysMenu[] =>
    list
      .filter((item) => item.type !== 2)
      .map((item) => ({
        ...item,
        children: item.children ? filterNonButtons(item.children) : undefined
      }))
  return [{ id: 0, name: '根目录', children: filterNonButtons(dataList.value) }]
})

async function loadData() {
  loading.value = true
  try {
    const res = await getMenuList({
      name: searchForm.name || undefined,
      status: searchForm.status
    })
    dataList.value = res.data || []
  } finally {
    loading.value = false
  }
}

function handleReset() {
  searchForm.name = ''
  searchForm.status = undefined
  loadData()
}

function handleAdd(parent?: SysMenu) {
  isEdit.value = false
  Object.assign(formState, {
    id: undefined,
    parentId: parent?.id ?? 0,
    name: '',
    path: '',
    component: '',
    icon: '',
    type: parent ? (parent.type === 0 ? 1 : 2) : 0,
    permission: '',
    sort: 0,
    visible: 1
  })
  modalVisible.value = true
}

function handleEdit(record: SysMenu) {
  isEdit.value = true
  Object.assign(formState, {
    id: record.id,
    parentId: record.parentId || 0,
    name: record.name,
    path: record.path || '',
    component: record.component || '',
    icon: record.icon || '',
    type: record.type,
    permission: record.permission || '',
    sort: record.sort || 0,
    visible: record.visible ?? 1
  })
  modalVisible.value = true
}

async function handleSubmit() {
  await formRef.value?.validate()
  submitLoading.value = true
  try {
    if (isEdit.value && formState.id) {
      await updateMenu(formState.id, formState)
      message.success('更新成功')
    } else {
      await createMenu(formState)
      message.success('创建成功')
    }
    modalVisible.value = false
    loadData()
  } finally {
    submitLoading.value = false
  }
}

async function handleDelete(record: SysMenu) {
  await deleteMenu(record.id)
  message.success('删除成功')
  loadData()
}

async function handleVisibleChange(record: SysMenu, checked: boolean) {
  const next = checked ? 1 : 0
  await updateMenuVisible(record.id, next)
  record.visible = next
  message.success(`菜单「${record.name}」已${checked ? '显示' : '隐藏'}`)
}

onMounted(() => loadData())
</script>

<style lang="scss" scoped>
.search-section {
  padding: 20px;
  margin-bottom: 16px;
}
</style>
