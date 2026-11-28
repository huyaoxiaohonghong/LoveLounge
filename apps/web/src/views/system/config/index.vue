<template>
  <div class="config-list">
    <a-page-header title="系统配置" sub-title="配置持久化至 Cloudflare D1，热点读取由 Workers KV 缓存" />

    <a-card :bordered="false" :loading="loading">
      <a-form :model="formState" :label-col="{ span: 4 }" :wrapper-col="{ span: 12 }">
        <a-form-item label="站点名称">
          <a-input v-model:value="formState.site_name" placeholder="请输入站点名称" />
        </a-form-item>
        <a-form-item label="站点描述">
          <a-textarea v-model:value="formState.site_description" :rows="2" placeholder="请输入站点描述" />
        </a-form-item>
        <a-form-item label="站点 Logo">
          <a-input v-model:value="formState.site_logo" placeholder="请输入 Logo URL" />
        </a-form-item>
        <a-form-item label="上传大小限制">
          <a-input-number v-model:value="uploadMaxSize" :min="1" :max="100" addon-after="MB" style="width: 200px" />
        </a-form-item>
        <a-form-item :wrapper-col="{ offset: 4 }">
          <a-button type="primary" :loading="saving" @click="handleSave">
            保存配置
          </a-button>
        </a-form-item>
      </a-form>
    </a-card>

    <a-card title="全部配置项" :bordered="false" class="mt-lg">
      <a-table :columns="columns" :data-source="configList" :loading="loading" row-key="id" :pagination="false">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'value'">
            <a-input v-model:value="record.configValue" @blur="handleInlineUpdate(record)" />
          </template>
        </template>
      </a-table>
    </a-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { message } from 'ant-design-vue'
import { getSystemConfigs, saveSystemConfigs, updateSystemConfig } from '@/api/system'
import type { SysConfig } from '@/types'

const loading = ref(false)
const saving = ref(false)
const uploadMaxSize = ref(50)

const formState = reactive({
  site_name: 'LoveLounge',
  site_description: '',
  site_logo: '/logo.svg'
})

const configList = ref<SysConfig[]>([])

const columns = [
  { title: '配置键', dataIndex: 'configKey', key: 'configKey', width: 200 },
  { title: '配置值', key: 'value' },
  { title: '说明', dataIndex: 'description', key: 'description', width: 300 }
]

async function loadData() {
  loading.value = true
  try {
    const res = await getSystemConfigs()
    configList.value = res.data || []
    for (const item of configList.value) {
      if (item.configKey === 'site_name') formState.site_name = item.configValue
      if (item.configKey === 'site_description') formState.site_description = item.configValue
      if (item.configKey === 'site_logo') formState.site_logo = item.configValue
      if (item.configKey === 'upload_max_size') uploadMaxSize.value = Number(item.configValue) || 50
    }
  } finally {
    loading.value = false
  }
}

async function handleSave() {
  saving.value = true
  try {
    await saveSystemConfigs([
      { configKey: 'site_name', configValue: formState.site_name, description: '站点名称' },
      { configKey: 'site_description', configValue: formState.site_description, description: '站点描述' },
      { configKey: 'site_logo', configValue: formState.site_logo, description: '站点 Logo' },
      { configKey: 'upload_max_size', configValue: String(uploadMaxSize.value), description: '上传文件最大大小(MB)' }
    ])
    message.success('系统配置已保存')
    await loadData()
  } finally {
    saving.value = false
  }
}

async function handleInlineUpdate(record: SysConfig) {
  await updateSystemConfig(record.configKey, record.configValue, record.description)
  message.success(`配置 ${record.configKey} 已更新`)
}

onMounted(() => loadData())
</script>
