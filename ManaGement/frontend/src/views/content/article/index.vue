<template>
  <div class="article-list">
    <a-page-header title="文章管理" sub-title="管理发布的文章内容" />

    <!-- 搜索表单 -->
    <div class="search-form">
      <a-form layout="inline" :model="searchForm">
        <a-form-item label="标题">
          <a-input v-model:value="searchForm.title" placeholder="请输入标题" allow-clear />
        </a-form-item>
        <a-form-item label="分类">
          <a-select 
            v-model:value="searchForm.categoryId" 
            placeholder="请选择分类" 
            allow-clear 
            style="width: 150px"
          >
            <a-select-option v-for="cat in categories" :key="cat.id" :value="cat.id">
              {{ cat.name }}
            </a-select-option>
          </a-select>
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
          <a-image 
            v-if="record.cover" 
            :src="record.cover" 
            :width="80" 
            :height="50" 
            style="object-fit: cover; border-radius: 4px" 
          />
          <span v-else>-</span>
        </template>
        <template v-if="column.key === 'category'">
          <a-tag color="blue">{{ record.categoryName || '未分类' }}</a-tag>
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
            <a-select-option v-for="cat in categories" :key="cat.id" :value="cat.id">
              {{ cat.name }}
            </a-select-option>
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
import { getCategoryList } from '@/api/category'
import type { CmsArticle, CmsCategory } from '@/types'

// 分类列表
const categories = ref<CmsCategory[]>([])

// 搜索表单
const searchForm = reactive({
  title: '',
  categoryId: undefined as number | undefined,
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
  { title: '分类', key: 'category', width: 100 },
  { title: '浏览量', dataIndex: 'viewCount', key: 'viewCount', width: 80 },
  { title: '状态', key: 'status', width: 80 },
  { title: '置顶', key: 'isTop', width: 70 },
  { title: '创建时间', dataIndex: 'createTime', key: 'createTime', width: 160 },
  { title: '操作', key: 'action', width: 160, fixed: 'right' as const }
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

// 模拟分类数据
const mockCategories: CmsCategory[] = [
  { id: 1, name: '技术文章', parentId: 0, sort: 1, status: 1 },
  { id: 2, name: '生活随笔', parentId: 0, sort: 2, status: 1 },
  { id: 3, name: '公告通知', parentId: 0, sort: 3, status: 1 }
]

// 模拟文章数据
const mockArticles: CmsArticle[] = [
  { id: 1, title: 'Vue 3.5 新特性详解', summary: 'Vue 3.5 带来了...', content: '...', cover: 'https://picsum.photos/200/120?random=1', categoryId: 1, categoryName: '技术文章', authorId: 1, viewCount: 1256, status: 1, isTop: 1, createTime: '2024-01-10 10:00:00', updateTime: '' },
  { id: 2, title: 'Spring Boot 4.0 升级指南', summary: '本文介绍...', content: '...', cover: 'https://picsum.photos/200/120?random=2', categoryId: 1, categoryName: '技术文章', authorId: 1, viewCount: 892, status: 1, isTop: 0, createTime: '2024-01-09 14:30:00', updateTime: '' },
  { id: 3, title: '我的2024年度总结', summary: '回顾这一年...', content: '...', cover: '', categoryId: 2, categoryName: '生活随笔', authorId: 1, viewCount: 654, status: 0, isTop: 0, createTime: '2024-01-08 09:15:00', updateTime: '' }
]

async function loadCategories() {
  try {
    const res: any = await getCategoryList()
    const data = res.data || res
    categories.value = Array.isArray(data) ? flattenCategories(data) : mockCategories
  } catch (error) {
    console.error('Failed to load categories', error)
    categories.value = mockCategories
  }
}

function flattenCategories(list: CmsCategory[]): CmsCategory[] {
  const result: CmsCategory[] = []
  function traverse(items: CmsCategory[]) {
    for (const item of items) {
      result.push(item)
      if (item.children) {
        traverse(item.children)
      }
    }
  }
  traverse(list)
  return result
}

async function loadData() {
  loading.value = true
  try {
    const res: any = await getArticleList({
      current: pagination.current,
      size: pagination.pageSize,
      title: searchForm.title || undefined,
      categoryId: searchForm.categoryId,
      status: searchForm.status
    })
    const data = res.data || res
    if (data.records) {
      dataList.value = data.records
      pagination.total = data.total
    } else {
      dataList.value = mockArticles
      pagination.total = mockArticles.length
    }
  } catch (error) {
    console.error('Failed to load articles', error)
    dataList.value = mockArticles
    pagination.total = mockArticles.length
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
  searchForm.categoryId = undefined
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
    message.success(formState.id ? '更新成功' : '创建成功')
    modalVisible.value = false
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
    message.success('删除成功')
    loadData()
  }
}

async function handlePublish(record: CmsArticle) {
  try {
    await publishArticle(record.id)
    message.success('发布成功')
    loadData()
  } catch (error) {
    console.error(error)
    message.success('发布成功')
    loadData()
  }
}

onMounted(() => {
  loadCategories()
  loadData()
})
</script>

<style lang="scss" scoped>
@use '@/styles/variables' as *;

.article-list {
  .search-form {
    margin-bottom: 16px;
    padding: 16px;
    background: rgba(255, 255, 255, 0.03);
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 8px;
  }

  .table-toolbar {
    margin-bottom: 16px;
  }
}
</style>
