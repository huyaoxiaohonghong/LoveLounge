<template>
  <div class="ai-config-page">
    <div class="page-header">
      <h1 class="page-title"><AtelierIcon name="ai" :size="30" /> AI API 配置</h1>
      <p class="page-desc">支持Google OAuth认证或自定义API Key配置</p>
    </div>

    <a-spin :spinning="loading">
      <!-- Google OAuth 认证卡片 -->
      <div class="oauth-card">
        <div class="card-header">
          <div class="card-icon oauth"><AtelierIcon name="oauth" :size="38" /></div>
          <div class="card-title">
            <h3>Google OAuth 认证</h3>
            <span class="card-desc">使用Google账号授权访问Gemini API（推荐）</span>
          </div>
          <a-tag :color="oauthStatus.authorized ? 'success' : 'default'">
            {{ oauthStatus.authorized ? '已授权' : '未授权' }}
          </a-tag>
        </div>
        <div class="card-content">
          <!-- 未授权状态 -->
          <div v-if="!oauthStatus.authorized" class="auth-section">
            <a-alert
              message="未授权"
              description="通过Google账号授权可自动获取可用的Gemini模型列表，无需手动配置API Key"
              type="info"
              show-icon
              style="margin-bottom: 16px"
            />
            <a-button 
              type="primary" 
              size="large"
              @click="handleGoogleAuth" 
              :loading="authLoading"
            >
              <template #icon><MicroIcon name="lock" :size="15" /></template>
              使用 Google 账号授权
            </a-button>
          </div>

          <!-- 已授权状态 -->
          <div v-else class="authorized-section">
            <a-descriptions :column="2" bordered size="small">
              <a-descriptions-item label="邮箱">{{ oauthStatus.email }}</a-descriptions-item>
              <a-descriptions-item label="用户名">{{ oauthStatus.name }}</a-descriptions-item>
              <a-descriptions-item label="文本模型">
                {{ oauthStatus.textModel || '未选择' }}
              </a-descriptions-item>
              <a-descriptions-item label="图片模型">
                {{ oauthStatus.imageModel || '未选择' }}
              </a-descriptions-item>
            </a-descriptions>

            <!-- 模型选择 -->
            <a-divider>模型配置</a-divider>
            <a-form layout="vertical">
              <a-row :gutter="16">
                <a-col :span="12">
                  <a-form-item label="文本生成模型">
                    <a-button 
                      @click="loadOAuthModels" 
                      :loading="loadingModels"
                      style="margin-bottom: 8px"
                      size="small"
                    >
                      <MicroIcon name="reload" :size="13" /> 刷新模型列表
                    </a-button>
                    <a-select
                      v-model:value="oauthModelConfig.textModel"
                      placeholder="选择文本生成模型"
                      show-search
                      :options="oauthTextModels.map(m => ({ label: m, value: m }))"
                    />
                  </a-form-item>
                </a-col>
                <a-col :span="12">
                  <a-form-item label="图片生成模型">
                    <a-button 
                      @click="loadOAuthModels" 
                      :loading="loadingModels"
                      style="margin-bottom: 8px"
                      size="small"
                    >
                      <MicroIcon name="reload" :size="13" /> 刷新模型列表
                    </a-button>
                    <a-select
                      v-model:value="oauthModelConfig.imageModel"
                      placeholder="选择图片生成模型"
                      show-search
                      :options="oauthImageModels.map(m => ({ label: m, value: m }))"
                    />
                  </a-form-item>
                </a-col>
              </a-row>
              <a-form-item>
                <a-space>
                  <a-button 
                    type="primary" 
                    @click="saveOAuthModels"
                    :loading="savingOAuth"
                  >
                    <MicroIcon name="save" /> 保存模型配置
                  </a-button>
                  <a-button danger @click="handleRevokeAuth">
                    撤销授权
                  </a-button>
                </a-space>
              </a-form-item>
            </a-form>
          </div>
        </div>
      </div>

      <a-divider>或使用自定义 API Key 配置</a-divider>

      <div class="config-cards">
        <!-- 文本生成 API 配置 -->
        <div class="config-card">
          <div class="card-header">
            <div class="card-icon text"><AtelierIcon name="ai" :size="38" /></div>
            <div class="card-title">
              <h3>文本生成 API</h3>
              <span class="card-desc">用于生成鸡尾酒图片描述（支持 OpenAI / Gemini 兼容接口）</span>
            </div>
            <a-tag :color="textConfig.connected ? 'success' : 'default'">
              {{ textConfig.connected ? '已连接' : '未连接' }}
            </a-tag>
          </div>
          <div class="card-content">
            <a-form layout="vertical">
              <a-form-item label="API Base URL">
                <a-input 
                  v-model:value="textConfig.baseUrl" 
                  placeholder="例如: https://generativelanguage.googleapis.com/v1beta"
                >
                  <template #suffix>
                    <a-tooltip title="填写 API 的基础地址，不含模型路径">
                      <MicroIcon name="help" :size="14" style="color: rgba(255,255,255,0.5)" />
                    </a-tooltip>
                  </template>
                </a-input>
              </a-form-item>
              <a-form-item label="API Key">
                <a-input-password 
                  v-model:value="textConfig.apiKey" 
                  placeholder="输入 API Key（服务端使用 AES-GCM 加密存储）"
                />
              </a-form-item>
              <a-form-item>
                <a-button 
                  type="primary" 
                  @click="testTextApi" 
                  :loading="testing === 'text'"
                  :disabled="!textConfig.baseUrl"
                >
                  <MicroIcon name="plug" /> 测试连接 & 获取模型
                </a-button>
              </a-form-item>
              
              <!-- 模型选择 - 连接成功后显示 -->
              <a-form-item v-if="textModels.length > 0" label="选择模型">
                <a-select 
                  v-model:value="textConfig.model" 
                  placeholder="选择模型"
                  show-search
                  :filter-option="filterOption"
                >
                  <a-select-option v-for="model in textModels" :key="model.id" :value="model.id">
                    <div class="model-option">
                      <span class="model-name">{{ model.name || model.id }}</span>
                      <span class="model-desc" v-if="model.description">{{ model.description }}</span>
                    </div>
                  </a-select-option>
                </a-select>
              </a-form-item>
              
              <a-form-item v-if="textConfig.connected">
                <a-button type="primary" @click="saveTextConfig" :loading="savingText">
                  <MicroIcon name="save" /> 保存配置
                </a-button>
              </a-form-item>
            </a-form>
          </div>
          <div class="card-footer">
            <div class="footer-links">
              <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">
                <MicroIcon name="book" /> Gemini API Key
              </a>
              <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener">
                <MicroIcon name="book" /> OpenAI API Key
              </a>
            </div>
          </div>
        </div>

        <!-- 图片生成 API 配置 -->
        <div class="config-card">
          <div class="card-header">
            <div class="card-icon image"><AtelierIcon name="palette" :size="38" /></div>
            <div class="card-title">
              <h3>图片生成 API</h3>
              <span class="card-desc">用于生成鸡尾酒图片（支持 DALL-E / Imagen 兼容接口）</span>
            </div>
            <a-tag :color="imageConfig.connected ? 'success' : 'default'">
              {{ imageConfig.connected ? '已连接' : '未连接' }}
            </a-tag>
          </div>
          <div class="card-content">
            <a-form layout="vertical">
              <a-form-item label="API Base URL">
                <a-input 
                  v-model:value="imageConfig.baseUrl" 
                  placeholder="例如: https://api.openai.com/v1"
                >
                  <template #suffix>
                    <a-tooltip title="填写图片生成 API 的基础地址">
                      <MicroIcon name="help" :size="14" style="color: rgba(255,255,255,0.5)" />
                    </a-tooltip>
                  </template>
                </a-input>
              </a-form-item>
              <a-form-item label="API Key">
                <a-input-password 
                  v-model:value="imageConfig.apiKey" 
                  placeholder="输入图片 API Key（服务端使用 AES-GCM 加密存储）"
                />
              </a-form-item>
              <a-form-item>
                <a-button 
                  type="primary" 
                  @click="testImageApi" 
                  :loading="testing === 'image'"
                  :disabled="!imageConfig.baseUrl"
                >
                  <MicroIcon name="plug" /> 测试连接 & 获取模型
                </a-button>
              </a-form-item>
              
              <!-- 模型选择 - 连接成功后显示 -->
              <a-form-item v-if="imageModels.length > 0" label="选择模型">
                <a-select 
                  v-model:value="imageConfig.model" 
                  placeholder="选择模型"
                  show-search
                  :filter-option="filterOption"
                >
                  <a-select-option v-for="model in imageModels" :key="model.id" :value="model.id">
                    <div class="model-option">
                      <span class="model-name">{{ model.name || model.id }}</span>
                      <span class="model-desc" v-if="model.description">{{ model.description }}</span>
                    </div>
                  </a-select-option>
                </a-select>
              </a-form-item>
              
              <a-form-item v-if="imageConfig.connected">
                <a-button type="primary" @click="saveImageConfig" :loading="savingImage">
                  <MicroIcon name="save" /> 保存配置
                </a-button>
              </a-form-item>
            </a-form>
          </div>
          <div class="card-footer">
            <div class="footer-links">
              <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener">
                <MicroIcon name="book" /> OpenAI API Key
              </a>
              <a href="https://cloud.google.com/vertex-ai/generative-ai/docs/image/generate-images" target="_blank" rel="noopener">
                <MicroIcon name="book" /> Imagen API
              </a>
            </div>
          </div>
        </div>
      </div>

      <!-- 使用说明 -->
      <div class="usage-info">
        <h3><MicroIcon name="help" :size="16" /> 使用说明</h3>
        <ul>
          <li><strong>自定义端点</strong>：支持任何 OpenAI 兼容的 API 接口（如 Gemini、Claude、本地模型等）</li>
          <li><strong>测试连接</strong>：输入 URL 和 Key 后，点击测试连接会自动获取可用的模型列表</li>
          <li><strong>选择模型</strong>：从返回的模型列表中选择要使用的模型</li>
          <li><strong>安全存储</strong>：API Key 安全存储在服务器端，前端只显示掩码</li>
        </ul>
      </div>

      <!-- 预设快捷配置 -->
      <div class="presets-section">
        <h3><MicroIcon name="bolt" :size="16" /> 快捷配置</h3>
        <div class="preset-buttons">
          <a-button type="primary" @click="applyPreset('gemini')">
            <template #icon><MicroIcon name="bolt" /></template>
            Google Gemini
          </a-button>
          <a-button @click="applyPreset('openai')">
            <template #icon><MicroIcon name="bolt" /></template>
            OpenAI
          </a-button>
          <a-button @click="applyPreset('deepseek')">
            <template #icon><MicroIcon name="bolt" /></template>
            DeepSeek
          </a-button>
          <a-button @click="applyPreset('openrouter')">
            <template #icon><MicroIcon name="bolt" /></template>
            OpenRouter
          </a-button>
        </div>
      </div>

      <!-- AI 生成历史日志 -->
      <div class="logs-section">
        <div class="logs-header">
          <h3><MicroIcon name="file-doc" :size="16" /> AI 生成记录</h3>
          <a-button size="small" :loading="logsLoading" @click="fetchAiLogs">刷新记录</a-button>
        </div>
        <a-table
          :columns="logColumns"
          :data-source="aiLogs"
          :loading="logsLoading"
          :pagination="logsPagination"
          :scroll="{ x: 760 }"
          row-key="id"
          size="small"
          @change="handleLogsTableChange"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'status'">
              <a-tag :color="record.status === 1 ? 'success' : 'error'">
                {{ record.status === 1 ? '成功' : '失败' }}
              </a-tag>
            </template>
            <template v-if="column.key === 'models'">
              <span>{{ [record.textModel, record.imageModel].filter(Boolean).join(' / ') || '-' }}</span>
            </template>
            <template v-if="column.key === 'duration'">
              <span>{{ record.generationTimeMs || 0 }} ms</span>
            </template>
            <template v-if="column.key === 'result'">
              <a
                v-if="record.imageUrl"
                :href="resolveAssetUrl(record.imageUrl)"
                target="_blank"
                rel="noopener noreferrer"
              >
                查看成图
              </a>
              <span v-else-if="record.errorMessage" class="log-error">{{ record.errorMessage }}</span>
              <span v-else>-</span>
            </template>
          </template>
        </a-table>
      </div>
    </a-spin>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, h } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { message, Modal } from 'ant-design-vue'
import AtelierIcon from '@/components/AtelierIcon.vue'
import MicroIcon from '@/components/MicroIcon.vue'
import { get, post, resolveAssetUrl } from '@/utils/request'
import { getAIGenerationLogs } from '@/api/system'
import * as geminiAPI from '@/api/gemini'
import type { AIGenerationLog } from '@/types'

const route = useRoute()
const router = useRouter()

interface ModelInfo {
  id: string
  name?: string
  description?: string
}

const loading = ref(false)
const savingText = ref(false)
const savingImage = ref(false)
const testing = ref<string | null>(null)

const textConfig = reactive({
  baseUrl: '',
  apiKey: '',
  model: '',
  connected: false
})

const imageConfig = reactive({
  baseUrl: '',
  apiKey: '',
  model: '',
  connected: false
})

const textModels = ref<ModelInfo[]>([])
const imageModels = ref<ModelInfo[]>([])

// OAuth 相关状态
const oauthStatus = reactive({
  authorized: false,
  email: '',
  name: '',
  picture: '',
  textModel: '',
  imageModel: ''
})

const oauthModelConfig = reactive({
  textModel: '',
  imageModel: ''
})

const oauthTextModels = ref<string[]>([])
const oauthImageModels = ref<string[]>([])
const authLoading = ref(false)
const loadingModels = ref(false)
const savingOAuth = ref(false)
const codeVerifier = ref<string>('')  // PKCE: 保存code_verifier

// 预设配置
const presets: Record<string, { text: { baseUrl: string }, image?: { baseUrl: string } }> = {
  gemini: {
    text: { baseUrl: 'https://generativelanguage.googleapis.com/v1beta' },
    image: { baseUrl: 'https://generativelanguage.googleapis.com/v1beta' }
  },
  openai: {
    text: { baseUrl: 'https://api.openai.com/v1' },
    image: { baseUrl: 'https://api.openai.com/v1' }
  },
  deepseek: {
    text: { baseUrl: 'https://api.deepseek.com/v1' }
  },
  openrouter: {
    text: { baseUrl: 'https://openrouter.ai/api/v1' }
  }
}

const filterOption = (input: string, option: any) => {
  return option.value.toLowerCase().includes(input.toLowerCase())
}

const fetchConfigs = async () => {
  loading.value = true
  try {
    const res = await get('/system/ai-config')
    const data = (res as any).data || res
    
    if (data.text) {
      textConfig.baseUrl = data.text.baseUrl || ''
      textConfig.apiKey = data.text.apiKey || ''
      textConfig.model = data.text.model || ''
      textConfig.connected = !!data.text.model
      if (data.text.models) {
        textModels.value = data.text.models
      }
    }
    
    if (data.image) {
      imageConfig.baseUrl = data.image.baseUrl || ''
      imageConfig.apiKey = data.image.apiKey || ''
      imageConfig.model = data.image.model || ''
      imageConfig.connected = !!data.image.model
      if (data.image.models) {
        imageModels.value = data.image.models
      }
    }
  } catch (e) {
    console.error('Failed to fetch AI config', e)
  } finally {
    loading.value = false
  }
}

const testTextApi = async () => {
  if (!textConfig.baseUrl.trim()) {
    message.warning('请先输入 API Base URL')
    return
  }
  testing.value = 'text'
  try {
    const res = await post('/system/ai-config/test', {
      type: 'text',
      baseUrl: textConfig.baseUrl,
      apiKey: textConfig.apiKey
    })
    const data = (res as any).data || res
    
    if (data.success) {
      textModels.value = data.models || []
      textConfig.connected = true
      // 自动选择第一个模型
      if (textModels.value.length > 0 && !textConfig.model) {
        textConfig.model = textModels.value[0].id
      }
      // 自动保存配置
      if (textConfig.model) {
        await post('/system/ai-config/save', {
          type: 'text',
          baseUrl: textConfig.baseUrl,
          apiKey: textConfig.apiKey,
          model: textConfig.model
        })
      }
      message.success(`连接成功！已自动保存配置（${textModels.value.length} 个模型）`)
    } else {
      textConfig.connected = false
      textModels.value = []
      message.error('连接失败: ' + (data.message || '未知错误'))
    }
  } catch (e: any) {
    textConfig.connected = false
    textModels.value = []
    message.error('测试失败: ' + (e.message || '未知错误'))
  } finally {
    testing.value = null
  }
}

const testImageApi = async () => {
  if (!imageConfig.baseUrl.trim()) {
    message.warning('请先输入 API Base URL')
    return
  }
  testing.value = 'image'
  try {
    const res = await post('/system/ai-config/test', {
      type: 'image',
      baseUrl: imageConfig.baseUrl,
      apiKey: imageConfig.apiKey
    })
    const data = (res as any).data || res
    
    if (data.success) {
      imageModels.value = data.models || []
      imageConfig.connected = true
      // 自动选择第一个模型
      if (imageModels.value.length > 0 && !imageConfig.model) {
        imageConfig.model = imageModels.value[0].id
      }
      // 自动保存配置
      if (imageConfig.model) {
        await post('/system/ai-config/save', {
          type: 'image',
          baseUrl: imageConfig.baseUrl,
          apiKey: imageConfig.apiKey,
          model: imageConfig.model
        })
      }
      message.success(`连接成功！已自动保存配置（${imageModels.value.length} 个模型）`)
    } else {
      imageConfig.connected = false
      imageModels.value = []
      message.error('连接失败: ' + (data.message || '未知错误'))
    }
  } catch (e: any) {
    imageConfig.connected = false
    imageModels.value = []
    message.error('测试失败: ' + (e.message || '未知错误'))
  } finally {
    testing.value = null
  }
}

const saveTextConfig = async () => {
  if (!textConfig.model) {
    message.warning('请先选择模型')
    return
  }
  savingText.value = true
  try {
    await post('/system/ai-config/save', {
      type: 'text',
      baseUrl: textConfig.baseUrl,
      apiKey: textConfig.apiKey,
      model: textConfig.model
    })
    message.success('文本生成 API 配置已保存')
  } catch (e) {
    console.error(e)
  } finally {
    savingText.value = false
  }
}

const saveImageConfig = async () => {
  if (!imageConfig.model) {
    message.warning('请先选择模型')
    return
  }
  savingImage.value = true
  try {
    await post('/system/ai-config/save', {
      type: 'image',
      baseUrl: imageConfig.baseUrl,
      apiKey: imageConfig.apiKey,
      model: imageConfig.model
    })
    message.success('图片生成 API 配置已保存')
  } catch (e) {
    console.error(e)
  } finally {
    savingImage.value = false
  }
}

const applyPreset = (preset: string) => {
  const config = presets[preset]
  if (config) {
    textConfig.baseUrl = config.text.baseUrl
    textConfig.connected = false
    textModels.value = []
    textConfig.model = ''
    
    if (config.image) {
      imageConfig.baseUrl = config.image.baseUrl
      imageConfig.connected = false
      imageModels.value = []
      imageConfig.model = ''
    }
    
    message.info(`已应用 ${preset.toUpperCase()} 预设，请填入 API Key 后测试连接`)
  }
}

// ========== OAuth 相关函数 ==========

// 获取OAuth状态
const fetchOAuthStatus = async () => {
  try {
    const res = await geminiAPI.getOAuthStatus()
    const data = (res as any).data || res
    if (data.authorized) {
      oauthStatus.authorized = true
      oauthStatus.email = data.email || ''
      oauthStatus.name = data.name || ''
      oauthStatus.picture = data.picture || ''
      oauthStatus.textModel = data.textModel || ''
      oauthStatus.imageModel = data.imageModel || ''
      
      // 同步到配置表单
      oauthModelConfig.textModel = data.textModel || ''
      oauthModelConfig.imageModel = data.imageModel || ''
    }
  } catch (e) {
    console.error('Failed to fetch OAuth status', e)
  }
}

// 处理Google授权
const handleGoogleAuth = async () => {
  authLoading.value = true
  try {
    // 获取授权URL（PKCE模式）
    const urlRes = await geminiAPI.getAuthUrl()
    const urlData = (urlRes as any).data || urlRes
    const authUrl = urlData.authUrl
    
    if (urlData.codeVerifier) {
      codeVerifier.value = urlData.codeVerifier
    }

    if (!authUrl) {
      message.error('获取授权URL失败')
      authLoading.value = false
      return
    }
    
    // 显示授权链接和输入框
    Modal.confirm({
      title: 'Google OAuth 授权',
      width: 700,
      content: h('div', { style: 'padding: 20px 0;' }, [
        h('div', { style: 'margin-bottom: 20px;' }, [
          h('p', { style: 'font-weight: 600; color: #f5efe6; margin-bottom: 8px;' }, '步骤 1: 复制并访问授权链接'),
          h('p', { style: 'font-size: 12.5px; color: #a69eb5; margin-bottom: 10px;' }, '点击下方链接或复制到浏览器中打开：'),
          h('a', {
            href: authUrl,
            target: '_blank',
            rel: 'noopener noreferrer',
            style: 'color: #e6b87d; word-break: break-all; display: block; padding: 10px 12px; background: rgba(9, 8, 15, 0.85); border: 1px solid rgba(230, 184, 125, 0.24); border-radius: 10px; margin-bottom: 10px;'
          }, authUrl),
          h('button', {
            onClick: () => {
              navigator.clipboard.writeText(authUrl)
                .then(() => message.success('已复制授权链接'))
                .catch(() => message.warning('复制失败，请手动复制上方链接'))
            },
            style: 'padding: 6px 16px; background: linear-gradient(135deg, #e86a92, #b77e50); color: #fff; border: none; border-radius: 8px; cursor: pointer; font-weight: 500;'
          }, '复制授权链接')
        ]),
        h('div', { style: 'margin-top: 24px;' }, [
          h('p', { style: 'font-weight: 600; color: #f5efe6; margin-bottom: 8px;' }, '步骤 2: 完成授权后，粘贴回调链接'),
          h('p', { style: 'font-size: 12.5px; color: #a69eb5; margin-bottom: 10px;' }, '在浏览器中完成授权后，复制地址栏的完整URL并粘贴到下方：'),
          h('textarea', {
            id: 'callback-url-input',
            placeholder: '粘贴回调URL（类似：https://admin.chengduxiaotiantian.cyou/api/gemini/oauth/callback?code=...&state=...）',
            style: 'width: 100%; height: 86px; padding: 10px 12px; background: rgba(9, 8, 15, 0.85); color: #f5efe6; border: 1px solid rgba(230, 184, 125, 0.24); border-radius: 10px; font-size: 12.5px; resize: vertical;'
          })
        ])
      ]),
      okText: '确认授权',
      cancelText: '取消',
      onOk: async () => {
        const input = document.getElementById('callback-url-input') as HTMLTextAreaElement
        const callbackUrl = input?.value?.trim()
        
        if (!callbackUrl) {
          message.error('请先粘贴回调URL')
          return Promise.reject()
        }
        
        try {
          // 解析回调URL中的code参数
          const url = new URL(callbackUrl)
          const code = url.searchParams.get('code')
          
          if (!code) {
            message.error('回调URL中未包含授权码，请检查是否复制完整')
            return Promise.reject()
          }
          
          // 提交授权码（PKCE模式：包含code_verifier）
          message.loading({ content: '正在处理授权...', key: 'oauth-process', duration: 0 })

          await geminiAPI.handleCallback({ 
            code,
            codeVerifier: codeVerifier.value
          })
          
          message.success({ content: '授权成功', key: 'oauth-process' })
          
          // 刷新状态和模型列表
          await fetchOAuthStatus()
          await loadOAuthModels()
          
          authLoading.value = false
        } catch (e: any) {
          message.error({ 
            content: '授权失败: ' + (e.message || '未知错误'), 
            key: 'oauth-process' 
          })
          authLoading.value = false
          return Promise.reject()
        }
      },
      onCancel: () => {
        authLoading.value = false
      }
    })
    
    authLoading.value = false
    
  } catch (e: any) {
    message.error('获取授权URL失败: ' + (e.message || '未知错误'))
    authLoading.value = false
  }
}

// 加载OAuth模型列表
const loadOAuthModels = async () => {
  loadingModels.value = true
  try {
    const res = await geminiAPI.getModels()
    const data = (res as any).data || res
    
    if (data.text) {
      oauthTextModels.value = data.text
    }
    if (data.image) {
      oauthImageModels.value = data.image
    }
    
    message.success(`已加载 ${oauthTextModels.value.length} 个文本模型，${oauthImageModels.value.length} 个图片模型`)
  } catch (e: any) {
    message.error('加载模型列表失败: ' + (e.message || '未知错误'))
  } finally {
    loadingModels.value = false
  }
}

// 保存OAuth模型配置
const saveOAuthModels = async () => {
  if (!oauthModelConfig.textModel && !oauthModelConfig.imageModel) {
    message.warning('请至少选择一个模型')
    return
  }
  
  savingOAuth.value = true
  try {
    await geminiAPI.saveModels({
      textModel: oauthModelConfig.textModel,
      imageModel: oauthModelConfig.imageModel
    })
    message.success('模型配置已保存')
    
    // 刷新状态
    await fetchOAuthStatus()
  } catch (e: any) {
    message.error('保存失败: ' + (e.message || '未知错误'))
  } finally {
    savingOAuth.value = false
  }
}

// 撤销授权
const handleRevokeAuth = () => {
  Modal.confirm({
    title: '确认撤销授权？',
    content: '撤销后将无法使用Google账号访问Gemini API，需要重新授权',
    okText: '确认',
    okType: 'danger',
    cancelText: '取消',
    onOk: async () => {
      try {
        await geminiAPI.revokeAuth()
        message.success('已撤销授权')
        
        // 重置状态
        oauthStatus.authorized = false
        oauthStatus.email = ''
        oauthStatus.name = ''
        oauthStatus.picture = ''
        oauthStatus.textModel = ''
        oauthStatus.imageModel = ''
        oauthModelConfig.textModel = ''
        oauthModelConfig.imageModel = ''
        oauthTextModels.value = []
        oauthImageModels.value = []
      } catch (e: any) {
        message.error('撤销授权失败: ' + (e.message || '未知错误'))
      }
    }
  })
}

// ========== AI 生成历史日志 ==========
const logsLoading = ref(false)
const aiLogs = ref<AIGenerationLog[]>([])
const logsPagination = reactive({ current: 1, pageSize: 8, total: 0 })

const logColumns = [
  { title: '创作名称', dataIndex: 'cocktailName', key: 'cocktailName', width: 150 },
  { title: '使用模型', key: 'models', ellipsis: true },
  { title: '耗时', key: 'duration', width: 90 },
  { title: '状态', key: 'status', width: 80 },
  { title: '结果 / 错误信息', key: 'result', ellipsis: true },
  { title: '时间', dataIndex: 'createTime', key: 'createTime', width: 196 }
]

const fetchAiLogs = async () => {
  logsLoading.value = true
  try {
    const res = await getAIGenerationLogs({
      current: logsPagination.current,
      size: logsPagination.pageSize
    })
    aiLogs.value = res.data?.records || []
    logsPagination.total = res.data?.total || 0
  } catch (e) {
    console.error('Failed to load AI logs', e)
  } finally {
    logsLoading.value = false
  }
}

const handleLogsTableChange = (pag: any) => {
  logsPagination.current = pag.current
  logsPagination.pageSize = pag.pageSize
  fetchAiLogs()
}

onMounted(() => {
  if (route.query.oauth === 'success') {
    message.success('Google OAuth 授权成功！')
    router.replace({ path: route.path })
  } else if (route.query.oauth === 'error') {
    message.error(`Google OAuth 授权失败：${String(route.query.message || '未知错误')}`)
    router.replace({ path: route.path })
  }
  fetchConfigs()
  fetchOAuthStatus()
  fetchAiLogs()
})
</script>

<style lang="scss" scoped>
.logs-section {
  margin-top: 24px;
  padding: 22px 24px;
  border-radius: 18px;
  background: linear-gradient(160deg, rgba(24, 20, 36, 0.94), rgba(15, 13, 24, 0.96));
  border: 1px solid rgba(230, 184, 125, 0.16);

  .logs-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 14px;

    h3 {
      margin: 0;
      font-size: 16px;
      color: #f5efe6;
    }
  }

  .log-error {
    color: #f87171;
    font-size: 12px;
  }
}
.ai-config-page {
  padding: 0;
}

.page-header {
  margin-bottom: 24px;
  padding: 26px 32px;
  border-radius: 20px;
  border: 1px solid rgba(230, 184, 125, 0.16);
  background: linear-gradient(135deg, rgba(232, 106, 146, 0.14) 0%, rgba(230, 184, 125, 0.08) 58%, rgba(19, 17, 30, 0.92) 100%);

  .page-title {
    display: inline-flex;
    align-items: center;
    gap: 12px;
    font-family: 'Songti SC', 'STSong', 'Baskerville', 'Palatino Linotype', 'Palatino', Georgia, 'Noto Serif CJK SC', 'Source Han Serif SC', serif;
    font-size: 28px;
    font-weight: 700;
    color: #f5efe6;
    margin: 0 0 8px;
  }

  .page-desc {
    color: #a69eb5;
    margin: 0;
  }
}

.config-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(420px, 100%), 1fr));
  gap: 22px;
  margin-bottom: 26px;
}

.config-card {
  background: linear-gradient(160deg, rgba(24, 20, 36, 0.94), rgba(15, 13, 24, 0.96));
  border: 1px solid rgba(230, 184, 125, 0.16);
  border-radius: 18px;
  overflow: hidden;

  .card-header {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 20px 24px;
    background: rgba(230, 184, 125, 0.04);
    border-bottom: 1px solid rgba(230, 184, 125, 0.12);

    .card-icon {
      width: 46px;
      height: 46px;
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 22px;

      &.text {
        background: linear-gradient(135deg, rgba(230, 184, 125, 0.28), rgba(167, 139, 250, 0.25));
        border: 1px solid rgba(230, 184, 125, 0.35);
      }

      &.image {
        background: linear-gradient(135deg, rgba(232, 106, 146, 0.3), rgba(230, 184, 125, 0.24));
        border: 1px solid rgba(232, 106, 146, 0.38);
      }
    }

    .card-title {
      flex: 1;

      h3 {
        margin: 0;
        font-size: 18px;
        font-weight: 600;
        color: #fff;
      }

      .card-desc {
        font-size: 13px;
        color: rgba(255, 255, 255, 0.5);
      }
    }
  }

  .card-content {
    padding: 24px;
  }

  .card-footer {
    padding: 16px 24px;
    border-top: 1px solid rgba(255, 255, 255, 0.1);
    background: rgba(255, 255, 255, 0.02);

    .footer-links {
      display: flex;
      gap: 24px;

      a {
        color: rgba(255, 255, 255, 0.6);
        font-size: 13px;
        text-decoration: none;

        &:hover {
          color: #fff;
        }
      }
    }
  }
}

.model-option {
  display: flex;
  flex-direction: column;

  .model-name {
    color: #fff;
  }

  .model-desc {
    font-size: 12px;
    color: rgba(255, 255, 255, 0.5);
  }
}

.usage-info {
  padding: 24px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  margin-bottom: 24px;

  h3 {
    margin: 0 0 16px;
    font-size: 16px;
    color: #fff;
  }

  ul {
    margin: 0;
    padding-left: 20px;
    color: rgba(255, 255, 255, 0.7);
    line-height: 2;

    strong {
      color: #fff;
    }
  }
}

.presets-section {
  padding: 24px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;

  h3 {
    margin: 0 0 16px;
    font-size: 16px;
    color: #fff;
  }

  .preset-buttons {
    display: flex;
    gap: 12px;
    flex-wrap: wrap;
  }
}

.oauth-card {
  background: linear-gradient(160deg, rgba(24, 20, 36, 0.94), rgba(15, 13, 24, 0.96));
  border: 1px solid rgba(230, 184, 125, 0.16);
  border-radius: 18px;
  overflow: hidden;
  margin-bottom: 26px;

  .card-header {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 20px 24px;
    background: rgba(230, 184, 125, 0.04);
    border-bottom: 1px solid rgba(230, 184, 125, 0.12);

    .card-icon {
      width: 46px;
      height: 46px;
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 22px;

      &.oauth {
        background: linear-gradient(135deg, rgba(230, 184, 125, 0.25), rgba(52, 211, 153, 0.22));
        border: 1px solid rgba(230, 184, 125, 0.35);
      }
    }

    .card-title {
      flex: 1;

      h3 {
        margin: 0;
        font-size: 18px;
        font-weight: 600;
        color: #fff;
      }

      .card-desc {
        font-size: 13px;
        color: rgba(255, 255, 255, 0.5);
      }
    }
  }

  .card-content {
    padding: 24px;
  }

  .auth-section {
    text-align: center;
  }

  .authorized-section {
    
  }
}
</style>
