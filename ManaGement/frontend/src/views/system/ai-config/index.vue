<template>
  <div class="ai-config-page">
    <div class="page-header">
      <h1 class="page-title">🤖 AI API 配置</h1>
      <p class="page-desc">配置 Gemini 和 Imagen API 密钥用于 AI 图片生成</p>
    </div>

    <a-spin :spinning="loading">
      <div class="config-cards">
        <!-- Gemini API 配置 -->
        <div class="config-card">
          <div class="card-header">
            <div class="card-icon gemini">✨</div>
            <div class="card-title">
              <h3>Gemini API</h3>
              <span class="card-desc">用于生成鸡尾酒图片描述</span>
            </div>
            <a-tag :color="geminiConfig.enabled ? 'success' : 'default'">
              {{ geminiConfig.enabled ? '已启用' : '未配置' }}
            </a-tag>
          </div>
          <div class="card-content">
            <a-form layout="vertical">
              <a-form-item label="API Key">
                <a-input-password 
                  v-model:value="geminiConfig.apiKey" 
                  placeholder="输入 Gemini API Key"
                />
              </a-form-item>
              <a-form-item label="模型">
                <a-select v-model:value="geminiConfig.model">
                  <a-select-option value="gemini-2.0-flash-exp">Gemini 2.0 Flash (推荐)</a-select-option>
                  <a-select-option value="gemini-1.5-pro">Gemini 1.5 Pro</a-select-option>
                  <a-select-option value="gemini-1.5-flash">Gemini 1.5 Flash</a-select-option>
                </a-select>
              </a-form-item>
              <a-form-item>
                <a-space>
                  <a-button type="primary" @click="saveGeminiConfig" :loading="saving">
                    保存配置
                  </a-button>
                  <a-button @click="testGeminiApi" :loading="testing === 'gemini'">
                    测试连接
                  </a-button>
                </a-space>
              </a-form-item>
            </a-form>
          </div>
          <div class="card-footer">
            <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">
              📖 获取 Gemini API Key
            </a>
          </div>
        </div>

        <!-- Imagen API 配置 -->
        <div class="config-card">
          <div class="card-header">
            <div class="card-icon imagen">🎨</div>
            <div class="card-title">
              <h3>Imagen API</h3>
              <span class="card-desc">用于生成鸡尾酒图片</span>
            </div>
            <a-tag :color="imagenConfig.enabled ? 'success' : 'default'">
              {{ imagenConfig.enabled ? '已启用' : '未配置' }}
            </a-tag>
          </div>
          <div class="card-content">
            <a-form layout="vertical">
              <a-form-item label="API Key">
                <a-input-password 
                  v-model:value="imagenConfig.apiKey" 
                  placeholder="输入 Imagen API Key（可选，留空使用占位图）"
                />
              </a-form-item>
              <a-form-item label="模型">
                <a-select v-model:value="imagenConfig.model">
                  <a-select-option value="imagen-3.0-generate-001">Imagen 3.0 (推荐)</a-select-option>
                  <a-select-option value="imagen-2.0-generate-001">Imagen 2.0</a-select-option>
                </a-select>
              </a-form-item>
              <a-form-item>
                <a-space>
                  <a-button type="primary" @click="saveImagenConfig" :loading="saving">
                    保存配置
                  </a-button>
                  <a-button @click="testImagenApi" :loading="testing === 'imagen'">
                    测试连接
                  </a-button>
                </a-space>
              </a-form-item>
            </a-form>
          </div>
          <div class="card-footer">
            <a href="https://cloud.google.com/vertex-ai/generative-ai/docs/image/generate-images" target="_blank" rel="noopener">
              📖 了解 Imagen API
            </a>
          </div>
        </div>
      </div>

      <!-- 使用说明 -->
      <div class="usage-info">
        <h3>💡 使用说明</h3>
        <ul>
          <li><strong>Gemini API</strong>：免费版每分钟 60 次请求，用于生成鸡尾酒的详细描述</li>
          <li><strong>Imagen API</strong>：需要 Google Cloud 账号，用于根据描述生成图片</li>
          <li>如果未配置 Imagen API，系统将使用占位图代替</li>
          <li>API Key 安全存储在服务器端，不会泄露给前端</li>
        </ul>
      </div>
    </a-spin>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { message } from 'ant-design-vue'
import { get, post } from '@/utils/request'

const loading = ref(false)
const saving = ref(false)
const testing = ref<string | null>(null)

const geminiConfig = reactive({
  apiKey: '',
  model: 'gemini-2.0-flash-exp',
  enabled: false
})

const imagenConfig = reactive({
  apiKey: '',
  model: 'imagen-3.0-generate-001',
  enabled: false
})

const fetchConfigs = async () => {
  loading.value = true
  try {
    const res = await get('/system/ai-config')
    const data = (res as any).data || res
    if (data.gemini) {
      geminiConfig.apiKey = data.gemini.apiKey || ''
      geminiConfig.model = data.gemini.model || 'gemini-2.0-flash-exp'
      geminiConfig.enabled = !!data.gemini.apiKey
    }
    if (data.imagen) {
      imagenConfig.apiKey = data.imagen.apiKey || ''
      imagenConfig.model = data.imagen.model || 'imagen-3.0-generate-001'
      imagenConfig.enabled = !!data.imagen.apiKey
    }
  } catch (e) {
    console.error('Failed to fetch AI config', e)
  } finally {
    loading.value = false
  }
}

const saveGeminiConfig = async () => {
  saving.value = true
  try {
    await post('/system/ai-config/gemini', {
      apiKey: geminiConfig.apiKey,
      model: geminiConfig.model
    })
    geminiConfig.enabled = !!geminiConfig.apiKey
    message.success('Gemini 配置已保存')
  } catch (e) {
    console.error(e)
  } finally {
    saving.value = false
  }
}

const saveImagenConfig = async () => {
  saving.value = true
  try {
    await post('/system/ai-config/imagen', {
      apiKey: imagenConfig.apiKey,
      model: imagenConfig.model
    })
    imagenConfig.enabled = !!imagenConfig.apiKey
    message.success('Imagen 配置已保存')
  } catch (e) {
    console.error(e)
  } finally {
    saving.value = false
  }
}

const testGeminiApi = async () => {
  if (!geminiConfig.apiKey) {
    message.warning('请先输入 API Key')
    return
  }
  testing.value = 'gemini'
  try {
    const res = await post('/system/ai-config/test-gemini')
    const data = (res as any).data || res
    if (data.success) {
      message.success('Gemini API 连接成功！')
    } else {
      message.error('连接失败: ' + (data.message || '未知错误'))
    }
  } catch (e: any) {
    message.error('测试失败: ' + (e.message || '未知错误'))
  } finally {
    testing.value = null
  }
}

const testImagenApi = async () => {
  if (!imagenConfig.apiKey) {
    message.warning('请先输入 API Key')
    return
  }
  testing.value = 'imagen'
  try {
    const res = await post('/system/ai-config/test-imagen')
    const data = (res as any).data || res
    if (data.success) {
      message.success('Imagen API 连接成功！')
    } else {
      message.error('连接失败: ' + (data.message || '未知错误'))
    }
  } catch (e: any) {
    message.error('测试失败: ' + (e.message || '未知错误'))
  } finally {
    testing.value = null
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
  grid-template-columns: repeat(auto-fit, minmax(400px, 1fr));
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

      &.gemini {
        background: linear-gradient(135deg, #667eea, #764ba2);
      }

      &.imagen {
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

.usage-info {
  padding: 24px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;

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
</style>
