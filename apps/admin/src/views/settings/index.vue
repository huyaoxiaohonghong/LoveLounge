<template>
  <div class="settings-page">
    <div class="settings-container">
      <!-- 侧边菜单 -->
      <div class="settings-menu glass-card">
        <a-menu v-model:selectedKeys="selectedMenu" mode="inline" :items="menuItems" @click="handleMenuClick" />
      </div>

      <!-- 设置内容 -->
      <div class="settings-content glass-card">
        <!-- 安全与账号 -->
        <div v-show="selectedMenu[0] === 'security'">
          <h3>账号安全</h3>

          <div class="setting-item">
            <div class="setting-info">
              <h4>登录密码</h4>
              <p>修改密码后将自动退出当前账号在全部设备上的在线会话</p>
            </div>
            <a-button type="primary" ghost @click="showPasswordModal = true">修改密码</a-button>
          </div>

          <div class="setting-item">
            <div class="setting-info">
              <h4>绑定手机</h4>
              <p>{{ maskedPhone ? `当前已绑定：${maskedPhone}` : '尚未绑定手机号' }}</p>
            </div>
            <a-button type="primary" ghost @click="openPhoneModal">
              {{ maskedPhone ? '更换手机' : '绑定手机' }}
            </a-button>
          </div>

          <div class="setting-item">
            <div class="setting-info">
              <h4>绑定邮箱</h4>
              <p>{{ maskedEmail ? `当前已绑定：${maskedEmail}` : '尚未绑定邮箱' }}</p>
            </div>
            <a-button type="primary" ghost @click="openEmailModal">
              {{ maskedEmail ? '更换邮箱' : '绑定邮箱' }}
            </a-button>
          </div>
        </div>

        <!-- 策展工坊外观偏好（真实持久化并实时生效） -->
        <div v-show="selectedMenu[0] === 'personalization'">
          <h3>界面与工作台偏好</h3>

          <div class="setting-item">
            <div class="setting-info">
              <h4>主题强调色</h4>
              <p>实时切换控制面板主按钮与激活态点缀色（本地持久化保存）</p>
            </div>
            <div class="color-options">
              <a-tooltip v-for="color in colorOptions" :key="color.value" :title="color.name">
                <div
                  class="color-item"
                  :class="{ active: appStore.primaryColor === color.value }"
                  :style="{ background: color.value }"
                  @click="selectAccentColor(color.value)"
                />
              </a-tooltip>
            </div>
          </div>

          <div class="setting-item">
            <div class="setting-info">
              <h4>紧凑密度模式</h4>
              <p>启用 Ant Design 紧凑算法，适合大屏高密度数据表格管理</p>
            </div>
            <a-switch v-model:checked="appStore.compactMode" />
          </div>

          <div class="setting-item">
            <div class="setting-info">
              <h4>减弱界面动效</h4>
              <p>减少页面切换与悬停过渡动画，提升专注度与续航</p>
            </div>
            <a-switch v-model:checked="appStore.reducedMotion" />
          </div>

          <div class="setting-item">
            <div class="setting-info">
              <h4>默认折叠侧边导航</h4>
              <p>为 3D 星河观测台与数据表格留出更宽敞的横向视野</p>
            </div>
            <a-switch v-model:checked="appStore.collapsed" />
          </div>

          <div class="pref-footer">
            <a-button @click="handleResetPrefs">恢复默认工作台偏好</a-button>
          </div>
        </div>
      </div>
    </div>

    <!-- 修改密码弹窗 -->
    <a-modal
      v-model:open="showPasswordModal"
      title="修改登录密码"
      :confirm-loading="passwordLoading"
      @ok="handleChangePassword"
    >
      <a-form ref="passwordFormRef" :model="passwordForm" :label-col="{ span: 6 }" :wrapper-col="{ span: 16 }">
        <a-form-item label="当前密码" name="oldPassword" :rules="[{ required: true, message: '请输入当前密码' }]">
          <a-input-password v-model:value="passwordForm.oldPassword" placeholder="请输入当前密码" />
        </a-form-item>
        <a-form-item label="新密码" name="newPassword" :rules="[{ required: true, min: 6, message: '新密码至少 6 位' }]">
          <a-input-password v-model:value="passwordForm.newPassword" placeholder="请输入新密码" />
        </a-form-item>
        <a-form-item label="确认密码" name="confirmPassword" :rules="[{ required: true, message: '请确认新密码' }]">
          <a-input-password v-model:value="passwordForm.confirmPassword" placeholder="请再次输入新密码" />
        </a-form-item>
      </a-form>
    </a-modal>

    <!-- 绑定/更换手机弹窗 -->
    <a-modal v-model:open="showPhoneModal" title="更新绑定手机号" :confirm-loading="contactSaving" @ok="handleChangePhone">
      <a-form :label-col="{ span: 6 }" :wrapper-col="{ span: 16 }">
        <a-form-item label="手机号">
          <a-input v-model:value="newPhone" placeholder="请输入 11 位手机号" maxlength="20" />
        </a-form-item>
      </a-form>
    </a-modal>

    <!-- 绑定/更换邮箱弹窗 -->
    <a-modal v-model:open="showEmailModal" title="更新绑定邮箱" :confirm-loading="contactSaving" @ok="handleChangeEmail">
      <a-form :label-col="{ span: 6 }" :wrapper-col="{ span: 16 }">
        <a-form-item label="邮箱地址">
          <a-input v-model:value="newEmail" placeholder="例如：curator@lovelounge.app" maxlength="100" />
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, h } from 'vue'
import { message } from 'ant-design-vue'
import type { FormInstance, MenuProps } from 'ant-design-vue'
import { useRouter } from 'vue-router'
import { useUserStore, useAppStore } from '@/stores'
import { changePassword, updateProfile } from '@/api/auth'
import AtelierIcon from '@/components/AtelierIcon.vue'

const router = useRouter()
const userStore = useUserStore()
const appStore = useAppStore()
const selectedMenu = ref(['security'])

const menuItems: MenuProps['items'] = [
  { key: 'security', icon: () => h(AtelierIcon, { name: 'role', size: 20 }), label: '账号安全' },
  { key: 'personalization', icon: () => h(AtelierIcon, { name: 'palette', size: 20 }), label: '界面偏好' }
]

const maskedPhone = computed(() => {
  const phone = userStore.userInfo?.phone?.trim()
  if (!phone) return ''
  if (phone.length >= 7) return `${phone.slice(0, 3)}****${phone.slice(-4)}`
  return phone
})

const maskedEmail = computed(() => {
  const email = userStore.userInfo?.email?.trim()
  if (!email) return ''
  const [name, domain] = email.split('@')
  if (!domain) return email
  const prefix = name.length <= 2 ? `${name[0] || ''}*` : `${name.slice(0, 2)}***`
  return `${prefix}@${domain}`
})

const showPasswordModal = ref(false)
const showPhoneModal = ref(false)
const showEmailModal = ref(false)
const passwordLoading = ref(false)
const contactSaving = ref(false)
const passwordFormRef = ref<FormInstance>()
const passwordForm = reactive({
  oldPassword: '',
  newPassword: '',
  confirmPassword: ''
})
const newPhone = ref('')
const newEmail = ref('')

const colorOptions = [
  { value: '#D8B27C', name: '拉丝香槟金' },
  { value: '#C95D74', name: '丝绒波尔多' },
  { value: '#E88A58', name: '烟熏琥珀' },
  { value: '#8F8272', name: '古铜灰褐' },
  { value: '#34D399', name: '松针翠绿' },
  { value: '#6AA6C8', name: '夜雾晴青' }
]

function handleMenuClick({ key }: { key: string }) {
  selectedMenu.value = [key]
}

function selectAccentColor(color: string) {
  appStore.primaryColor = color
  message.success('已切换主题强调色')
}

function handleResetPrefs() {
  appStore.resetPrefs()
  message.success('已恢复默认工作台偏好')
}

function openPhoneModal() {
  newPhone.value = userStore.userInfo?.phone || ''
  showPhoneModal.value = true
}

function openEmailModal() {
  newEmail.value = userStore.userInfo?.email || ''
  showEmailModal.value = true
}

async function handleChangePassword() {
  try {
    await passwordFormRef.value?.validate()
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      message.error('两次输入的新密码不一致')
      return
    }
    passwordLoading.value = true
    await changePassword({
      oldPassword: passwordForm.oldPassword,
      newPassword: passwordForm.newPassword
    })
    message.success('密码修改成功，请重新登录')
    showPasswordModal.value = false
    userStore.resetState()
    router.push('/login')
  } catch (error) {
    console.error(error)
  } finally {
    passwordLoading.value = false
  }
}

async function handleChangePhone() {
  const val = newPhone.value.trim()
  if (!val || !/^[+\d\s-]{6,20}$/.test(val)) {
    message.error('请输入有效的手机号')
    return
  }
  contactSaving.value = true
  try {
    await updateProfile({ phone: val })
    await userStore.getUserInfo()
    message.success('手机号更新成功')
    showPhoneModal.value = false
  } finally {
    contactSaving.value = false
  }
}

async function handleChangeEmail() {
  const val = newEmail.value.trim()
  if (!val || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
    message.error('请输入有效的邮箱地址')
    return
  }
  contactSaving.value = true
  try {
    await updateProfile({ email: val })
    await userStore.getUserInfo()
    message.success('邮箱更新成功')
    showEmailModal.value = false
  } finally {
    contactSaving.value = false
  }
}
</script>

<style lang="scss" scoped>
@use '@/styles/variables' as *;

.settings-page {
  animation: fadeIn 0.35s ease-out;
}

.settings-container {
  display: flex;
  gap: 24px;
  max-width: 980px;
  margin: 0 auto;
}

.settings-menu {
  width: 220px;
  flex-shrink: 0;
  padding: 16px 0;

  :deep(.ant-menu) {
    background: transparent;
    border: none;

    .ant-menu-item {
      display: flex;
      align-items: center;
      margin: 4px 12px;
      border-radius: 8px;
      color: $text-secondary;

      :deep(.ant-menu-title-content) {
        margin-inline-start: 10px;
      }

      &:hover {
        background: rgba(255, 255, 255, 0.05);
        color: $text-primary;
      }

      &.ant-menu-item-selected {
        background: rgba($primary-color, 0.18);
        color: $text-primary;
      }
    }
  }
}

.settings-content {
  flex: 1;
  padding: 24px 32px;

  h3 {
    font-family: $font-serif;
    font-size: 20px;
    font-weight: 600;
    margin-bottom: 20px;
    color: $text-primary;
    padding-bottom: 14px;
    border-bottom: 1px solid $glass-border;
  }
}

.setting-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  padding: 18px 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);

  &:last-of-type {
    border-bottom: none;
  }

  .setting-info {
    h4 {
      font-size: 15px;
      font-weight: 500;
      color: $text-primary;
      margin: 0 0 4px;
    }

    p {
      font-size: 13px;
      color: $text-muted;
      margin: 0;
    }
  }
}

.color-options {
  display: flex;
  gap: 12px;

  .color-item {
    width: 28px;
    height: 28px;
    border-radius: 50%;
    cursor: pointer;
    transition: all $transition-fast;
    border: 2px solid transparent;

    &:hover {
      transform: scale(1.12);
    }

    &.active {
      border-color: #fff;
      box-shadow: 0 0 0 3px rgba($accent-color, 0.35);
    }
  }
}

.pref-footer {
  margin-top: 20px;
  padding-top: 16px;
  border-top: 1px solid rgba(255, 255, 255, 0.05);
}

@media (max-width: 768px) {
  .settings-container {
    flex-direction: column;
  }

  .settings-menu {
    width: 100%;
  }
}
</style>
