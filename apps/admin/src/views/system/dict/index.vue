<template>
  <div class="dict-list">
    <a-page-header title="数据字典" sub-title="统一管理系统内置数据字典与选项标签" />

    <a-row :gutter="[16, 16]">
      <a-col :xs="24" :lg="10">
        <a-card title="字典类型" :bordered="false">
          <template #extra>
            <a-button type="primary" size="small" @click="handleAddType">
              <MicroIcon name="plus" /> 新增
            </a-button>
          </template>
          <a-table
            :columns="typeColumns"
            :data-source="typeList"
            :loading="typeLoading"
            :row-selection="{ type: 'radio', selectedRowKeys: selectedTypeKeys, onChange: onTypeSelect }"
            :scroll="{ x: 420 }"
            row-key="id"
            size="small"
            :pagination="false"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'action'">
                <a-space>
                  <a-button type="link" size="small" @click="handleEditType(record)">编辑</a-button>
                  <a-popconfirm title="确定删除该字典类型及其全部数据？" @confirm="handleDeleteType(record)">
                    <a-button type="link" size="small" danger>删除</a-button>
                  </a-popconfirm>
                </a-space>
              </template>
            </template>
          </a-table>
        </a-card>
      </a-col>

      <a-col :xs="24" :lg="14">
        <a-card title="字典数据" :bordered="false">
          <template #extra>
            <a-button type="primary" size="small" :disabled="!selectedTypeKeys.length" @click="handleAddData">
              <MicroIcon name="plus" /> 新增
            </a-button>
          </template>
          <a-table :columns="dataColumns" :data-source="dataList" :loading="dataLoading" :scroll="{ x: 520 }" row-key="id" size="small" :pagination="false">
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

    <a-modal v-model:open="typeModalVisible" :title="typeModalTitle" @ok="handleTypeModalOk">
      <a-form ref="typeFormRef" :model="typeFormState" :label-col="{ span: 5 }" :wrapper-col="{ span: 18 }">
        <a-form-item label="字典名称" name="name" :rules="[{ required: true, message: '请输入字典名称' }]">
          <a-input v-model:value="typeFormState.name" />
        </a-form-item>
        <a-form-item label="字典编码" name="code" :rules="[{ required: true, message: '请输入字典编码' }]">
          <a-input v-model:value="typeFormState.code" :disabled="!!typeFormState.id" />
        </a-form-item>
        <a-form-item label="描述" name="description">
          <a-textarea v-model:value="typeFormState.description" :rows="2" />
        </a-form-item>
      </a-form>
    </a-modal>

    <a-modal v-model:open="dataModalVisible" :title="dataModalTitle" @ok="handleDataModalOk">
      <a-form ref="dataFormRef" :model="dataFormState" :label-col="{ span: 5 }" :wrapper-col="{ span: 18 }">
        <a-form-item label="标签" name="label" :rules="[{ required: true, message: '请输入标签' }]">
          <a-input v-model:value="dataFormState.label" />
        </a-form-item>
        <a-form-item label="值" name="value" :rules="[{ required: true, message: '请输入值' }]">
          <a-input v-model:value="dataFormState.value" />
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
import { ref, reactive, onMounted } from 'vue'
import MicroIcon from '@/components/MicroIcon.vue'
import { message } from 'ant-design-vue'
import type { FormInstance } from 'ant-design-vue'
import {
  getDictTypes,
  createDictType,
  updateDictType,
  deleteDictType,
  getDictData,
  createDictData,
  updateDictData,
  deleteDictData
} from '@/api/system'
import type { SysDictType, SysDictData } from '@/types'

const typeLoading = ref(false)
const typeList = ref<SysDictType[]>([])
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

const dataLoading = ref(false)
const dataList = ref<SysDictData[]>([])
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
const dataFormState = reactive({
  id: undefined as number | undefined,
  dictTypeId: 0,
  label: '',
  value: '',
  sort: 0,
  status: 1
})

async function loadTypeList() {
  typeLoading.value = true
  try {
    const res = await getDictTypes()
    typeList.value = res.data || []
    if (typeList.value.length > 0 && selectedTypeKeys.value.length === 0) {
      selectedTypeKeys.value = [typeList.value[0].id]
      loadDataList(typeList.value[0].id)
    }
  } finally {
    typeLoading.value = false
  }
}

async function loadDataList(typeId: number) {
  dataLoading.value = true
  try {
    const res = await getDictData(typeId)
    dataList.value = res.data || []
  } finally {
    dataLoading.value = false
  }
}

function onTypeSelect(keys: (string | number)[]) {
  selectedTypeKeys.value = keys as number[]
  if (selectedTypeKeys.value.length) loadDataList(selectedTypeKeys.value[0])
  else dataList.value = []
}

function handleAddType() {
  typeModalTitle.value = '新增字典类型'
  Object.assign(typeFormState, { id: undefined, name: '', code: '', description: '' })
  typeModalVisible.value = true
}

function handleEditType(record: SysDictType) {
  typeModalTitle.value = '编辑字典类型'
  Object.assign(typeFormState, record)
  typeModalVisible.value = true
}

async function handleTypeModalOk() {
  await typeFormRef.value?.validate()
  if (typeFormState.id) {
    await updateDictType(typeFormState.id, typeFormState)
    message.success('更新成功')
  } else {
    await createDictType(typeFormState)
    message.success('创建成功')
  }
  typeModalVisible.value = false
  loadTypeList()
}

async function handleDeleteType(record: SysDictType) {
  await deleteDictType(record.id)
  message.success('删除成功')
  if (selectedTypeKeys.value[0] === record.id) {
    selectedTypeKeys.value = []
    dataList.value = []
  }
  loadTypeList()
}

function handleAddData() {
  dataModalTitle.value = '新增字典数据'
  Object.assign(dataFormState, {
    id: undefined,
    dictTypeId: selectedTypeKeys.value[0],
    label: '',
    value: '',
    sort: 0,
    status: 1
  })
  dataModalVisible.value = true
}

function handleEditData(record: SysDictData) {
  dataModalTitle.value = '编辑字典数据'
  Object.assign(dataFormState, record)
  dataModalVisible.value = true
}

async function handleDataModalOk() {
  await dataFormRef.value?.validate()
  if (dataFormState.id) {
    await updateDictData(dataFormState.id, dataFormState)
    message.success('更新成功')
  } else {
    await createDictData(dataFormState)
    message.success('创建成功')
  }
  dataModalVisible.value = false
  loadDataList(selectedTypeKeys.value[0])
}

async function handleDeleteData(record: SysDictData) {
  await deleteDictData(record.id)
  message.success('删除成功')
  loadDataList(selectedTypeKeys.value[0])
}

onMounted(() => loadTypeList())
</script>
