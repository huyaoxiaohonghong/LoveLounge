<template>
  <div class="config-list">
    <a-page-header title="系统配置" sub-title="管理系统参数配置" />

    <a-card :bordered="false">
      <a-form :model="formState" :label-col="{ span: 4 }" :wrapper-col="{ span: 12 }">
        <a-form-item label="站点名称">
          <a-input v-model:value="formState.siteName" placeholder="请输入站点名称" />
        </a-form-item>
        <a-form-item label="站点描述">
          <a-textarea v-model:value="formState.siteDescription" :rows="2" placeholder="请输入站点描述" />
        </a-form-item>
        <a-form-item label="站点 Logo">
          <a-input v-model:value="formState.siteLogo" placeholder="请输入 Logo URL" />
        </a-form-item>
        <a-form-item label="上传大小限制">
          <a-input-number v-model:value="formState.uploadMaxSize" :min="1" :max="100" addon-after="MB" style="width: 200px" />
        </a-form-item>
        <a-form-item :wrapper-col="{ offset: 4 }">
          <a-button type="primary" :loading="saving" @click="handleSave">
            保存配置
          </a-button>
        </a-form-item>
      </a-form>
    </a-card>

    <a-card title="更多配置" :bordered="false" class="mt-lg">
      <a-table :columns="columns" :data-source="configList" :loading="loading" row-key="id" :pagination="false">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'value'">
            <a-input v-model:value="record.configValue" @blur="updateConfig(record)" />
          </template>
        </template>
      </a-table>
    </a-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { message } from 'ant-design-vue'

const loading = ref(false)
const saving = ref(false)

const formState = reactive({
  siteName: 'LoveLonge',
  siteDescription: 'LoveLonge Management System',
  siteLogo: '/logo.png',
  uploadMaxSize: 50
})

const configList = ref<any[]>([])

const columns = [
  { title: '配置键', dataIndex: 'configKey', key: 'configKey', width: 200 },
  { title: '配置值', key: 'value' },
  { title: '说明', dataIndex: 'description', key: 'description', width: 300 }
]

async function loadData() {
  loading.value = true
  await new Promise(r => setTimeout(r, 300))
  configList.value = [
    { id: 1, configKey: 'site_name', configValue: 'LoveLonge', description: '站点名称' },
    { id: 2, configKey: 'site_logo', configValue: '/logo.png', description: '站点Logo' },
    { id: 3, configKey: 'site_description', configValue: 'LoveLonge Management System', description: '站点描述' },
    { id: 4, configKey: 'upload_max_size', configValue: '50', description: '上传文件最大大小(MB)' }
  ]
  loading.value = false
}

async function handleSave() {
  saving.value = true
  await new Promise(r => setTimeout(r, 500))
  message.success('配置保存成功')
  saving.value = false
}

async function updateConfig(record: any) {
  await new Promise(r => setTimeout(r, 200))
  message.success(`配置 ${record.configKey} 已更新`)
}

onMounted(() => loadData())
</script>
