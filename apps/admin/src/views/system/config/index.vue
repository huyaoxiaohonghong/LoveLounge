<template>
  <div class="config-list">
    <a-page-header title="系统配置" sub-title="配置持久化至 Cloudflare D1，热点读取由 Workers KV 缓存并即时同步公开门户" />

    <a-card :bordered="false" :loading="loading">
      <a-form :model="formState" :label-col="{ span: 5 }" :wrapper-col="{ span: 13 }">
        <a-form-item label="站点名称">
          <a-input v-model:value="formState.site_name" placeholder="请输入站点名称" />
        </a-form-item>
        <a-form-item label="站点描述">
          <a-textarea v-model:value="formState.site_description" :rows="2" placeholder="请输入站点描述" />
        </a-form-item>
        <a-form-item label="站点 Logo">
          <a-input v-model:value="formState.site_logo" placeholder="请输入 Logo URL" />
        </a-form-item>
        <a-form-item label="R2 单文件上传上限">
          <a-input-number v-model:value="uploadMaxSize" :min="1" :max="100" addon-after="MB" style="width: 200px" />
          <div class="field-hint">Workers 上传接口实时读取该上限值（1–100 MB）</div>
        </a-form-item>

        <a-divider orientation="left">公开门户互动策略</a-divider>

        <a-form-item label="允许游客公开投递情书">
          <a-switch v-model:checked="allowPublicCardSubmit" checked-children="开启" un-checked-children="关闭" />
          <div class="field-hint">开启后，客户端门户访问者无需登录即可投递星空信笺（已内置 IP 限流与反垃圾蜜罐）</div>
        </a-form-item>

        <a-form-item label="游客投递自动公开">
          <a-switch
            v-model:checked="publicCardAutoApprove"
            :disabled="!allowPublicCardSubmit"
            checked-children="即时公开"
            un-checked-children="先审后发"
          />
          <div class="field-hint">关闭后，游客投递的信笺将进入「恋爱卡片 -> 待审核」队列，审核通过后才会展示在公开星河</div>
        </a-form-item>

        <a-form-item :wrapper-col="{ offset: 5 }">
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
const allowPublicCardSubmit = ref(true)
const publicCardAutoApprove = ref(true)

const formState = reactive({
  site_name: 'LoveLounge',
  site_description: '',
  site_logo: '/logo.svg'
})

const configList = ref<SysConfig[]>([])
const originalValues = ref<Record<string, string>>({})

const columns = [
  { title: '配置键', dataIndex: 'configKey', key: 'configKey', width: 230 },
  { title: '配置值', key: 'value' },
  { title: '说明', dataIndex: 'description', key: 'description', width: 320 }
]

async function loadData() {
  loading.value = true
  try {
    const res = await getSystemConfigs()
    configList.value = res.data || []
    const snap: Record<string, string> = {}
    for (const item of configList.value) {
      snap[item.configKey] = item.configValue
      if (item.configKey === 'site_name') formState.site_name = item.configValue
      if (item.configKey === 'site_description') formState.site_description = item.configValue
      if (item.configKey === 'site_logo') formState.site_logo = item.configValue
      if (item.configKey === 'upload_max_size') uploadMaxSize.value = Number(item.configValue) || 50
      if (item.configKey === 'allow_public_card_submit') allowPublicCardSubmit.value = item.configValue !== '0'
      if (item.configKey === 'public_card_auto_approve') publicCardAutoApprove.value = item.configValue !== '0'
    }
    originalValues.value = snap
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
      { configKey: 'upload_max_size', configValue: String(uploadMaxSize.value), description: '上传文件最大大小(MB)' },
      {
        configKey: 'allow_public_card_submit',
        configValue: allowPublicCardSubmit.value ? '1' : '0',
        description: '是否允许公开门户游客投递恋爱卡片（1允许 0关闭）'
      },
      {
        configKey: 'public_card_auto_approve',
        configValue: publicCardAutoApprove.value ? '1' : '0',
        description: '公开投递恋爱卡片是否自动通过展示（1自动公开 0需管理员审核）'
      }
    ])
    message.success('系统配置已保存并同步 KV 缓存')
    await loadData()
  } finally {
    saving.value = false
  }
}

async function handleInlineUpdate(record: SysConfig) {
  if (record.configValue === originalValues.value[record.configKey]) {
    return
  }
  await updateSystemConfig(record.configKey, record.configValue, record.description)
  originalValues.value[record.configKey] = record.configValue
  message.success(`配置 ${record.configKey} 已更新`)
  await loadData()
}

onMounted(() => loadData())
</script>

<style lang="scss" scoped>
.field-hint {
  margin-top: 6px;
  font-size: 12px;
  color: rgba(166, 158, 181, 0.78);
}

.mt-lg {
  margin-top: 20px;
}
</style>
