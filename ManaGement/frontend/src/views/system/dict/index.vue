<template>
  <div class="dict-list">
    <a-page-header title="数据字典" sub-title="管理系统数据字典" />

    <a-row :gutter="16">
      <!-- 字典类型 -->
      <a-col :span="10">
        <a-card title="字典类型" :bordered="false">
          <template #extra>
            <a-button type="primary" size="small" @click="handleAddType">
              <PlusOutlined /> 新增
            </a-button>
          </template>
          <a-table
            :columns="typeColumns"
            :data-source="typeList"
            :loading="typeLoading"
            :row-selection="{ type: 'radio', selectedRowKeys: selectedTypeKeys, onChange: onTypeSelect }"
            row-key="id"
            size="small"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'action'">
                <a-space>
                  <a-button type="link" size="small" @click="handleEditType(record)">编辑</a-button>
                  <a-popconfirm title="确定删除？" @confirm="handleDeleteType(record)">
                    <a-button type="link" size="small" danger>删除</a-button>
                  </a-popconfirm>
                </a-space>
              </template>
            </template>
          </a-table>
        </a-card>
      </a-col>

      <!-- 字典数据 -->
      <a-col :span="14">
        <a-card title="字典数据" :bordered="false">
          <template #extra>
            <a-button type="primary" size="small" :disabled="!selectedTypeKeys.length" @click="handleAddData">
              <PlusOutlined /> 新增
            </a-button>
          </template>
          <a-table :columns="dataColumns" :data-source="dataList" :loading="dataLoading" row-key="id" size="small">
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'status'">
                <a-tag :color="record.status === 1 ? 'green' : 'red'">
                  {{ record.status === 1 ? '启用' : '禁用' }}
                </a-tag>
              </template>
              <template v-if="column.key === 'action'">
                <a-space>
                  <a-button type="link" size="small" @click="handleEditData(record)">编辑</a-button>
                  <a-popconfirm title="确定删除？" @confirm="handleDeleteData(record)">
                    <a-button type="link" size="small" danger>删除</a-button>
                  </a-popconfirm>
                </a-space>
              </template>
            </template>
          </a-table>
        </a-card>
      </a-col>
    </a-row>

    <!-- 字典类型弹窗 -->
    <a-modal v-model:open="typeModalVisible" :title="typeModalTitle" @ok="handleTypeModalOk">
      <a-form ref="typeFormRef" :model="typeFormState" :label-col="{ span: 5 }" :wrapper-col="{ span: 18 }">
        <a-form-item label="字典名称" name="name" :rules="[{ required: true, message: '请输入字典名称' }]">
          <a-input v-model:value="typeFormState.name" placeholder="请输入字典名称" />
        </a-form-item>
        <a-form-item label="字典编码" name="code" :rules="[{ required: true, message: '请输入字典编码' }]">
          <a-input v-model:value="typeFormState.code" :disabled="!!typeFormState.id" placeholder="请输入字典编码" />
        </a-form-item>
        <a-form-item label="描述" name="description">
          <a-textarea v-model:value="typeFormState.description" :rows="2" placeholder="请输入描述" />
        </a-form-item>
      </a-form>
    </a-modal>

    <!-- 字典数据弹窗 -->
    <a-modal v-model:open="dataModalVisible" :title="dataModalTitle" @ok="handleDataModalOk">
      <a-form ref="dataFormRef" :model="dataFormState" :label-col="{ span: 5 }" :wrapper-col="{ span: 18 }">
        <a-form-item label="标签" name="label" :rules="[{ required: true, message: '请输入标签' }]">
          <a-input v-model:value="dataFormState.label" placeholder="请输入标签" />
        </a-form-item>
        <a-form-item label="值" name="value" :rules="[{ required: true, message: '请输入值' }]">
          <a-input v-model:value="dataFormState.value" placeholder="请输入值" />
        </a-form-item>
        <a-form-item label="排序" name="sort">
          <a-input-number v-model:value="dataFormState.sort" :min="0" style="width: 100%" />
        </a-form-item>
        <a-form-item label="状态" name="status">
          <a-radio-group v-model:value="dataFormState.status">
            <a-radio :value="1">启用</a-radio>
            <a-radio :value="0">禁用</a-radio>
          </a-radio-group>
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, watch } from 'vue'
import { PlusOutlined } from '@ant-design/icons-vue'
import { message } from 'ant-design-vue'
import type { FormInstance } from 'ant-design-vue'

// 字典类型
const typeLoading = ref(false)
const typeList = ref<any[]>([])
const selectedTypeKeys = ref<number[]>([])
const typeColumns = [
  { title: '字典名称', dataIndex: 'name', key: 'name' },
  { title: '字典编码', dataIndex: 'code', key: 'code' },
  { title: '操作', key: 'action', width: 120 }
]

const typeModalVisible = ref(false)
const typeModalTitle = ref('新增字典类型')
const typeFormRef = ref<FormInstance>()
const typeFormState = reactive({ id: undefined as number | undefined, name: '', code: '', description: '' })

// 字典数据
const dataLoading = ref(false)
const dataList = ref<any[]>([])
const dataColumns = [
  { title: '标签', dataIndex: 'label', key: 'label' },
  { title: '值', dataIndex: 'value', key: 'value' },
  { title: '排序', dataIndex: 'sort', key: 'sort', width: 80 },
  { title: '状态', key: 'status', width: 80 },
  { title: '操作', key: 'action', width: 120 }
]

const dataModalVisible = ref(false)
const dataModalTitle = ref('新增字典数据')
const dataFormRef = ref<FormInstance>()
const dataFormState = reactive({ id: undefined as number | undefined, dictTypeId: 0, label: '', value: '', sort: 0, status: 1 })

async function loadTypeList() {
  typeLoading.value = true
  await new Promise(r => setTimeout(r, 300))
  typeList.value = [
    { id: 1, name: '用户状态', code: 'user_status', description: '用户状态字典' },
    { id: 2, name: '文章状态', code: 'article_status', description: '文章状态字典' },
    { id: 3, name: '通用状态', code: 'common_status', description: '通用状态字典' }
  ]
  typeLoading.value = false
}

async function loadDataList(typeId: number) {
  dataLoading.value = true
  await new Promise(r => setTimeout(r, 300))
  if (typeId === 1) {
    dataList.value = [
      { id: 1, label: '启用', value: '1', sort: 1, status: 1 },
      { id: 2, label: '禁用', value: '0', sort: 2, status: 1 }
    ]
  } else if (typeId === 2) {
    dataList.value = [
      { id: 3, label: '草稿', value: '0', sort: 1, status: 1 },
      { id: 4, label: '已发布', value: '1', sort: 2, status: 1 }
    ]
  } else {
    dataList.value = [
      { id: 5, label: '是', value: '1', sort: 1, status: 1 },
      { id: 6, label: '否', value: '0', sort: 2, status: 1 }
    ]
  }
  dataLoading.value = false
}

function onTypeSelect(keys: number[]) {
  selectedTypeKeys.value = keys
  if (keys.length) loadDataList(keys[0])
  else dataList.value = []
}

function handleAddType() {
  typeModalTitle.value = '新增字典类型'
  Object.assign(typeFormState, { id: undefined, name: '', code: '', description: '' })
  typeModalVisible.value = true
}

function handleEditType(record: any) {
  typeModalTitle.value = '编辑字典类型'
  Object.assign(typeFormState, record)
  typeModalVisible.value = true
}

async function handleTypeModalOk() {
  await typeFormRef.value?.validate()
  message.success(typeFormState.id ? '更新成功' : '创建成功')
  typeModalVisible.value = false
  loadTypeList()
}

function handleDeleteType(record: any) {
  message.success('删除成功')
  loadTypeList()
}

function handleAddData() {
  dataModalTitle.value = '新增字典数据'
  Object.assign(dataFormState, { id: undefined, dictTypeId: selectedTypeKeys.value[0], label: '', value: '', sort: 0, status: 1 })
  dataModalVisible.value = true
}

function handleEditData(record: any) {
  dataModalTitle.value = '编辑字典数据'
  Object.assign(dataFormState, record)
  dataModalVisible.value = true
}

async function handleDataModalOk() {
  await dataFormRef.value?.validate()
  message.success(dataFormState.id ? '更新成功' : '创建成功')
  dataModalVisible.value = false
  loadDataList(selectedTypeKeys.value[0])
}

function handleDeleteData(record: any) {
  message.success('删除成功')
  loadDataList(selectedTypeKeys.value[0])
}

onMounted(() => loadTypeList())
</script>
