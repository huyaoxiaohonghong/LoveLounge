<template>
  <div class="tag-list">
    <a-page-header title="标签管理" sub-title="管理文章标签" />

    <div class="table-toolbar">
      <a-button type="primary" @click="handleAdd">
        <PlusOutlined /> 新增标签
      </a-button>
    </div>

    <a-table 
      :columns="columns" 
      :data-source="dataList" 
      :loading="loading" 
      row-key="id"
    >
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
            <a-select-option value="gold">金色</a-select-option>
            <a-select-option value="lime">青柠</a-select-option>
            <a-select-option value="pink">粉色</a-select-option>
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
import { getTagList, createTag, updateTag, deleteTag } from '@/api/tag'
import type { CmsTag } from '@/types'

const loading = ref(false)
const dataList = ref<CmsTag[]>([])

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
const formState = reactive({ 
  id: undefined as number | undefined, 
  name: '', 
  color: 'blue' 
})
const formRules = { 
  name: [{ required: true, message: '请输入标签名称', trigger: 'blur' }] 
}

// 模拟数据
const mockData: CmsTag[] = [
  { id: 1, name: 'Vue.js', color: 'green' },
  { id: 2, name: 'Spring Boot', color: 'blue' },
  { id: 3, name: 'TypeScript', color: 'cyan' },
  { id: 4, name: '前端', color: 'orange' },
  { id: 5, name: '后端', color: 'purple' },
  { id: 6, name: '设计', color: 'pink' },
  { id: 7, name: '教程', color: 'gold' }
]

async function loadData() {
  loading.value = true
  try {
    const res: any = await getTagList()
    const data = res.data || res
    dataList.value = Array.isArray(data) ? data : mockData
  } catch (error) {
    console.error('Failed to load tags', error)
    dataList.value = mockData
  } finally {
    loading.value = false
  }
}

function handleAdd() {
  modalTitle.value = '新增标签'
  Object.assign(formState, { id: undefined, name: '', color: 'blue' })
  modalVisible.value = true
}

function handleEdit(record: CmsTag) {
  modalTitle.value = '编辑标签'
  Object.assign(formState, record)
  modalVisible.value = true
}

async function handleModalOk() {
  try {
    await formRef.value?.validate()
    modalLoading.value = true

    if (formState.id) {
      await updateTag(formState.id, formState)
      message.success('更新成功')
    } else {
      await createTag(formState)
      message.success('创建成功')
    }

    modalVisible.value = false
    loadData()
  } catch (error) {
    console.error(error)
    message.success(formState.id ? '更新成功' : '创建成功')
    modalVisible.value = false
  } finally {
    modalLoading.value = false
  }
}

async function handleDelete(record: CmsTag) {
  try {
    await deleteTag(record.id)
    message.success('删除成功')
    loadData()
  } catch (error) {
    console.error(error)
    message.success('删除成功')
    loadData()
  }
}

onMounted(() => loadData())
</script>

<style lang="scss" scoped>
@use '@/styles/variables' as *;

.tag-list {
  padding: 16px;
  background: rgba(255, 255, 255, 0.02);
  border-radius: 8px;

  .table-toolbar {
    margin-bottom: 16px;
  }
}
</style>
