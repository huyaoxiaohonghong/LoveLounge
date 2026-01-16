<template>
  <div class="ai-config-page">
    <div class="page-header">
      <h1 class="page-title">🤖 AI API 配置</h1>
      <p class="page-desc">配置 AI 服务端点，测试连接后选择可用模型</p>
    </div>

    <a-spin :spinning="loading">
      <div class="config-cards">
        <!-- 文本生成 API 配置 -->
        <div class="config-card">
          <div class="card-header">
            <div class="card-icon text">✨</div>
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
                      <QuestionCircleOutlined style="color: rgba(255,255,255,0.5)" />
                    </a-tooltip>
                  </template>
                </a-input>
              </a-form-item>
              <a-form-item label="API Key">
                <a-input-password 
                  v-model:value="textConfig.apiKey" 
                  :placeholder="textConfig.baseUrl.includes('45.114.126.30') ? 'CLIProxyAPI 已配置 OAuth，可留空' : '输入 API Key'"
                />
              </a-form-item>
              <a-form-item>
                <a-button 
                  type="primary" 
                  @click="testTextApi" 
                  :loading="testing === 'text'"
                  :disabled="!textConfig.baseUrl"
                >
                  🔌 测试连接 & 获取模型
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
                  💾 保存配置
                </a-button>
              </a-form-item>
            </a-form>
          </div>
          <div class="card-footer">
            <div class="footer-links">
              <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">
                📖 Gemini API Key
              </a>
              <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener">
                📖 OpenAI API Key
              </a>
            </div>
          </div>
        </div>

        <!-- 图片生成 API 配置 -->
        <div class="config-card">
          <div class="card-header">
            <div class="card-icon image">🎨</div>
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
                      <QuestionCircleOutlined style="color: rgba(255,255,255,0.5)" />
                    </a-tooltip>
                  </template>
                </a-input>
              </a-form-item>
              <a-form-item label="API Key">
                <a-input-password 
                  v-model:value="imageConfig.apiKey" 
                  :placeholder="imageConfig.baseUrl.includes('45.114.126.30') ? 'CLIProxyAPI 已配置 OAuth，可留空' : '输入 API Key（可选）'"
                />
              </a-form-item>
              <a-form-item>
                <a-button 
                  type="primary" 
                  @click="testImageApi" 
                  :loading="testing === 'image'"
                  :disabled="!imageConfig.baseUrl"
                >
                  🔌 测试连接 & 获取模型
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
                  💾 保存配置
                </a-button>
              </a-form-item>
            </a-form>
          </div>
          <div class="card-footer">
            <div class="footer-links">
              <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener">
                📖 OpenAI API Key
              </a>
              <a href="https://cloud.google.com/vertex-ai/generative-ai/docs/image/generate-images" target="_blank" rel="noopener">
                📖 Imagen API
              </a>
            </div>
          </div>
        </div>
      </div>

      <!-- 使用说明 -->
      <div class="usage-info">
        <h3>💡 使用说明</h3>
        <ul>
          <li><strong>自定义端点</strong>：支持任何 OpenAI 兼容的 API 接口（如 Gemini、Claude、本地模型等）</li>
          <li><strong>测试连接</strong>：输入 URL 和 Key 后，点击测试连接会自动获取可用的模型列表</li>
          <li><strong>选择模型</strong>：从返回的模型列表中选择要使用的模型</li>
          <li><strong>安全存储</strong>：API Key 安全存储在服务器端，前端只显示掩码</li>
        </ul>
      </div>

      <!-- 预设快捷配置 -->
      <div class="presets-section">
        <h3>⚡ 快捷配置</h3>
        <div class="preset-buttons">
          <a-button type="primary" @click="applyPreset('cliproxy')">
            <template #icon><ThunderboltOutlined /></template>
            🚀 CLIProxyAPI
          </a-button>
          <a-button @click="applyPreset('gemini')">
            <template #icon><ThunderboltOutlined /></template>
            Google Gemini
          </a-button>
          <a-button @click="applyPreset('openai')">
            <template #icon><ThunderboltOutlined /></template>
            OpenAI
          </a-button>
          <a-button @click="applyPreset('deepseek')">
            <template #icon><ThunderboltOutlined /></template>
            DeepSeek
          </a-button>
        </div>
      </div>
    </a-spin>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { message } from 'ant-design-vue'
import { QuestionCircleOutlined, ThunderboltOutlined } from '@ant-design/icons-vue'
import { get, post } from '@/utils/request'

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

// 预设配置
const presets: Record<string, { text: { baseUrl: string }, image?: { baseUrl: string } }> = {
  cliproxy: {
    text: { baseUrl: 'http://45.114.126.30:8317/v1' },
    image: { baseUrl: 'http://45.114.126.30:8317/v1' }
  },
  gemini: {
    text: { baseUrl: 'https://generativelanguage.googleapis.com/v1beta' }
  },
  openai: {
    text: { baseUrl: 'https://api.openai.com/v1' },
    image: { baseUrl: 'https://api.openai.com/v1' }
  },
  deepseek: {
    text: { baseUrl: 'https://api.deepseek.com/v1' }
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
  if (!textConfig.baseUrl || !textConfig.apiKey) {
    message.warning('请先输入 URL')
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
  if (!imageConfig.baseUrl || !imageConfig.apiKey) {
    message.warning('请先输入 URL')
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

onMounted(() => {
  fetchConfigs()
})
</script>

<style lang="scss" scoped>
.ai-config-page {
  padding: 24px;
}

.page-header {
  margin-bottom: 32px;

  .page-title {
    font-size: 28px;
    font-weight: 700;
    color: #fff;
    margin: 0 0 8px;
  }

  .page-desc {
    color: rgba(255, 255, 255, 0.6);
    margin: 0;
  }
}

.config-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(450px, 1fr));
  gap: 24px;
  margin-bottom: 32px;
}

.config-card {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 16px;
  overflow: hidden;

  .card-header {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 20px 24px;
    background: rgba(255, 255, 255, 0.03);
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);

    .card-icon {
      width: 48px;
      height: 48px;
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 24px;

      &.text {
        background: linear-gradient(135deg, #667eea, #764ba2);
      }

      &.image {
        background: linear-gradient(135deg, #f093fb, #f5576c);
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
</style>
