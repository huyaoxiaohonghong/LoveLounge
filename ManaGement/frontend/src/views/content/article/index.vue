<template>
  <div class="article-list">
    <a-page-header title="文章管理" sub-title="管理发布的文章内容" />

    <!-- 搜索表单 -->
    <div class="search-form">
      <a-form layout="inline" :model="searchForm">
        <a-form-item label="标题">
          <a-input v-model:value="searchForm.title" placeholder="请输入标题" allow-clear />
        </a-form-item>
        <a-form-item label="状态">
          <a-select v-model:value="searchForm.status" placeholder="请选择状态" allow-clear style="width: 120px">
            <a-select-option :value="1">已发布</a-select-option>
            <a-select-option :value="0">草稿</a-select-option>
          </a-select>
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

    <!-- 工具栏 -->
    <div class="table-toolbar">
      <div class="left">
        <a-button type="primary" @click="handleAdd">
          <PlusOutlined /> 新增文章
        </a-button>
      </div>
    </div>

    <!-- 数据表格 -->
    <a-table
      :columns="columns"
      :data-source="dataList"
      :loading="loading"
      :pagination="pagination"
      row-key="id"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'cover'">
          <a-image v-if="record.cover" :src="record.cover" :width="80" :height="50" style="object-fit: cover; border-radius: 4px" />
          <span v-else>-</span>
        </template>
        <template v-if="column.key === 'status'">
          <a-tag :color="record.status === 1 ? 'green' : 'orange'">
            {{ record.status === 1 ? '已发布' : '草稿' }}
          </a-tag>
        </template>
        <template v-if="column.key === 'isTop'">
          <a-tag v-if="record.isTop === 1" color="red">置顶</a-tag>
          <span v-else>-</span>
        </template>
        <template v-if="column.key === 'action'">
          <a-space>
            <a-button type="link" size="small" @click="handleEdit(record)">编辑</a-button>
            <a-button v-if="record.status === 0" type="link" size="small" @click="handlePublish(record)">发布</a-button>
            <a-popconfirm title="确定要删除该文章吗？" @confirm="handleDelete(record)">
              <a-button type="link" size="small" danger>删除</a-button>
            </a-popconfirm>
          </a-space>
        </template>
      </template>
    </a-table>

    <!-- 新增/编辑弹窗 -->
    <a-modal
      v-model:open="modalVisible"
      :title="modalTitle"
      width="800px"
      :confirm-loading="modalLoading"
      @ok="handleModalOk"
    >
      <a-form
        ref="formRef"
        :model="formState"
        :rules="formRules"
        :label-col="{ span: 4 }"
        :wrapper-col="{ span: 19 }"
      >
        <a-form-item label="标题" name="title">
          <a-input v-model:value="formState.title" placeholder="请输入标题" />
        </a-form-item>
        <a-form-item label="摘要" name="summary">
          <a-textarea v-model:value="formState.summary" :rows="2" placeholder="请输入摘要" />
        </a-form-item>
        <a-form-item label="内容" name="content">
          <a-textarea v-model:value="formState.content" :rows="8" placeholder="请输入内容" />
        </a-form-item>
        <a-form-item label="封面" name="cover">
          <a-input v-model:value="formState.cover" placeholder="请输入封面图URL" />
        </a-form-item>
        <a-form-item label="分类" name="categoryId">
          <a-select v-model:value="formState.categoryId" placeholder="请选择分类" allow-clear>
            <a-select-option :value="1">技术文章</a-select-option>
            <a-select-option :value="2">生活随笔</a-select-option>
            <a-select-option :value="3">公告通知</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="状态" name="status">
          <a-radio-group v-model:value="formState.status">
            <a-radio :value="0">草稿</a-radio>
            <a-radio :value="1">发布</a-radio>
          </a-radio-group>
        </a-form-item>
        <a-form-item label="置顶" name="isTop">
          <a-switch v-model:checked="formState.isTop" :checked-value="1" :un-checked-value="0" />
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { SearchOutlined, ReloadOutlined, PlusOutlined } from '@ant-design/icons-vue'
import { message } from 'ant-design-vue'
import type { FormInstance } from 'ant-design-vue'
import { getArticleList, createArticle, updateArticle, deleteArticle, publishArticle } from '@/api/article'
import type { CmsArticle } from '@/types'

// 搜索表单
const searchForm = reactive({
  title: '',
  status: undefined as number | undefined
})

// 表格
const loading = ref(false)
const dataList = ref<CmsArticle[]>([])
const pagination = reactive({
  current: 1,
  pageSize: 10,
  total: 0,
  showSizeChanger: true,
  showQuickJumper: true,
  showTotal: (total: number) => `共 ${total} 条`
})

const columns = [
  { title: '封面', key: 'cover', width: 100 },
  { title: '标题', dataIndex: 'title', key: 'title', ellipsis: true },
  { title: '浏览量', dataIndex: 'viewCount', key: 'viewCount', width: 100 },
  { title: '状态', key: 'status', width: 100 },
  { title: '置顶', key: 'isTop', width: 80 },
  { title: '创建时间', dataIndex: 'createTime', key: 'createTime', width: 180 },
  { title: '操作', key: 'action', width: 180, fixed: 'right' }
]

// 弹窗
const modalVisible = ref(false)
const modalLoading = ref(false)
const modalTitle = ref('新增文章')
const formRef = ref<FormInstance>()
const formState = reactive({
  id: undefined as number | undefined,
  title: '',
  summary: '',
  content: '',
  cover: '',
  categoryId: undefined as number | undefined,
  status: 0,
  isTop: 0
})

const formRules = {
  title: [{ required: true, message: '请输入标题', trigger: 'blur' }]
}

async function loadData() {
  loading.value = true
  try {
    const res = await getArticleList({
      current: pagination.current,
      size: pagination.pageSize,
      title: searchForm.title || undefined,
      status: searchForm.status
    })
    dataList.value = res.data.records
    pagination.total = res.data.total
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  pagination.current = 1
  loadData()
}

function handleReset() {
  searchForm.title = ''
  searchForm.status = undefined
  handleSearch()
}

function handleTableChange(pag: any) {
  pagination.current = pag.current
  pagination.pageSize = pag.pageSize
  loadData()
}

function handleAdd() {
  modalTitle.value = '新增文章'
  Object.assign(formState, {
    id: undefined,
    title: '',
    summary: '',
    content: '',
    cover: '',
    categoryId: undefined,
    status: 0,
    isTop: 0
  })
  modalVisible.value = true
}

function handleEdit(record: CmsArticle) {
  modalTitle.value = '编辑文章'
  Object.assign(formState, record)
  modalVisible.value = true
}

async function handleModalOk() {
  try {
    await formRef.value?.validate()
    modalLoading.value = true

    if (formState.id) {
      await updateArticle(formState.id, formState)
      message.success('更新成功')
    } else {
      await createArticle(formState)
      message.success('创建成功')
    }

    modalVisible.value = false
    loadData()
  } catch (error) {
    console.error(error)
  } finally {
    modalLoading.value = false
  }
}

async function handleDelete(record: CmsArticle) {
  try {
    await deleteArticle(record.id)
    message.success('删除成功')
    loadData()
  } catch (error) {
    console.error(error)
  }
}

async function handlePublish(record: CmsArticle) {
  try {
    await publishArticle(record.id)
    message.success('发布成功')
    loadData()
  } catch (error) {
    console.error(error)
  }
}

onMounted(() => {
  loadData()
})
</script>

<style lang="scss" scoped>
.article-list {
  .search-form {
    margin-bottom: 16px;
    padding: 16px;
    background: #fafafa;
    border-radius: 8px;
  }
}
</style>
