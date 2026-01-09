<template>
  <div class="category-list">
    <a-page-header title="分类管理" sub-title="管理文章分类" />

    <div class="table-toolbar">
      <a-button type="primary" @click="handleAdd()">
        <PlusOutlined /> 新增分类
      </a-button>
    </div>

    <a-table :columns="columns" :data-source="dataList" :loading="loading" row-key="id" :pagination="false">
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'status'">
          <a-tag :color="record.status === 1 ? 'green' : 'red'">
            {{ record.status === 1 ? '启用' : '禁用' }}
          </a-tag>
        </template>
        <template v-if="column.key === 'action'">
          <a-space>
            <a-button type="link" size="small" @click="handleAdd(record)">新增</a-button>
            <a-button type="link" size="small" @click="handleEdit(record)">编辑</a-button>
            <a-popconfirm title="确定要删除该分类吗？" @confirm="handleDelete(record)">
              <a-button type="link" size="small" danger>删除</a-button>
            </a-popconfirm>
          </a-space>
        </template>
      </template>
    </a-table>

    <a-modal v-model:open="modalVisible" :title="modalTitle" :confirm-loading="modalLoading" @ok="handleModalOk">
      <a-form ref="formRef" :model="formState" :rules="formRules" :label-col="{ span: 5 }" :wrapper-col="{ span: 18 }">
        <a-form-item label="分类名称" name="name">
          <a-input v-model:value="formState.name" placeholder="请输入分类名称" />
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
      </a-form>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { PlusOutlined } from '@ant-design/icons-vue'
import { message } from 'ant-design-vue'
import type { FormInstance } from 'ant-design-vue'

const loading = ref(false)
const dataList = ref<any[]>([])

const columns = [
  { title: '分类名称', dataIndex: 'name', key: 'name' },
  { title: '排序', dataIndex: 'sort', key: 'sort', width: 100 },
  { title: '状态', key: 'status', width: 100 },
  { title: '创建时间', dataIndex: 'createTime', key: 'createTime', width: 180 },
  { title: '操作', key: 'action', width: 200 }
]

const modalVisible = ref(false)
const modalLoading = ref(false)
const modalTitle = ref('新增分类')
const formRef = ref<FormInstance>()
const formState = reactive({ id: undefined as number | undefined, parentId: 0, name: '', sort: 0, status: 1 })
const formRules = { name: [{ required: true, message: '请输入分类名称', trigger: 'blur' }] }

async function loadData() {
  loading.value = true
  await new Promise(r => setTimeout(r, 300))
  dataList.value = [
    { id: 1, name: '技术文章', sort: 1, status: 1, createTime: '2024-01-01', children: [
      { id: 11, name: 'Vue.js', sort: 1, status: 1, createTime: '2024-01-01' },
      { id: 12, name: 'Spring Boot', sort: 2, status: 1, createTime: '2024-01-01' }
    ]},
    { id: 2, name: '生活随笔', sort: 2, status: 1, createTime: '2024-01-01' },
    { id: 3, name: '公告通知', sort: 3, status: 1, createTime: '2024-01-01' }
  ]
  loading.value = false
}

function handleAdd(parent?: any) {
  modalTitle.value = '新增分类'
  Object.assign(formState, { id: undefined, parentId: parent?.id || 0, name: '', sort: 0, status: 1 })
  modalVisible.value = true
}

function handleEdit(record: any) {
  modalTitle.value = '编辑分类'
  Object.assign(formState, record)
  modalVisible.value = true
}

async function handleModalOk() {
  await formRef.value?.validate()
  modalLoading.value = true
  await new Promise(r => setTimeout(r, 300))
  message.success(formState.id ? '更新成功' : '创建成功')
  modalVisible.value = false
  modalLoading.value = false
  loadData()
}

function handleDelete(record: any) {
  message.success('删除成功')
  loadData()
}

onMounted(() => loadData())
</script>
