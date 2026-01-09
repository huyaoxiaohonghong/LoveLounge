<template>
  <div class="tag-list">
    <a-page-header title="标签管理" sub-title="管理文章标签" />

    <div class="table-toolbar">
      <a-button type="primary" @click="handleAdd">
        <PlusOutlined /> 新增标签
      </a-button>
    </div>

    <a-table :columns="columns" :data-source="dataList" :loading="loading" row-key="id">
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'color'">
          <a-tag :color="record.color">{{ record.name }}</a-tag>
        </template>
        <template v-if="column.key === 'action'">
          <a-space>
            <a-button type="link" size="small" @click="handleEdit(record)">编辑</a-button>
            <a-popconfirm title="确定要删除该标签吗？" @confirm="handleDelete(record)">
              <a-button type="link" size="small" danger>删除</a-button>
            </a-popconfirm>
          </a-space>
        </template>
      </template>
    </a-table>

    <a-modal v-model:open="modalVisible" :title="modalTitle" :confirm-loading="modalLoading" @ok="handleModalOk">
      <a-form ref="formRef" :model="formState" :rules="formRules" :label-col="{ span: 5 }" :wrapper-col="{ span: 18 }">
        <a-form-item label="标签名称" name="name">
          <a-input v-model:value="formState.name" placeholder="请输入标签名称" />
        </a-form-item>
        <a-form-item label="标签颜色" name="color">
          <a-select v-model:value="formState.color" placeholder="请选择颜色">
            <a-select-option value="blue">蓝色</a-select-option>
            <a-select-option value="green">绿色</a-select-option>
            <a-select-option value="red">红色</a-select-option>
            <a-select-option value="orange">橙色</a-select-option>
            <a-select-option value="purple">紫色</a-select-option>
            <a-select-option value="cyan">青色</a-select-option>
            <a-select-option value="magenta">品红</a-select-option>
          </a-select>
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
  { title: '标签名称', dataIndex: 'name', key: 'name' },
  { title: '预览', key: 'color', width: 150 },
  { title: '创建时间', dataIndex: 'createTime', key: 'createTime', width: 180 },
  { title: '操作', key: 'action', width: 150 }
]

const modalVisible = ref(false)
const modalLoading = ref(false)
const modalTitle = ref('新增标签')
const formRef = ref<FormInstance>()
const formState = reactive({ id: undefined as number | undefined, name: '', color: 'blue' })
const formRules = { name: [{ required: true, message: '请输入标签名称', trigger: 'blur' }] }

async function loadData() {
  loading.value = true
  await new Promise(r => setTimeout(r, 300))
  dataList.value = [
    { id: 1, name: 'Vue.js', color: 'green', createTime: '2024-01-01' },
    { id: 2, name: 'Spring Boot', color: 'blue', createTime: '2024-01-01' },
    { id: 3, name: 'TypeScript', color: 'cyan', createTime: '2024-01-01' },
    { id: 4, name: '前端', color: 'orange', createTime: '2024-01-01' },
    { id: 5, name: '后端', color: 'purple', createTime: '2024-01-01' }
  ]
  loading.value = false
}

function handleAdd() {
  modalTitle.value = '新增标签'
  Object.assign(formState, { id: undefined, name: '', color: 'blue' })
  modalVisible.value = true
}

function handleEdit(record: any) {
  modalTitle.value = '编辑标签'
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
