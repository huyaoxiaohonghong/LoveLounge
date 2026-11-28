<template>
  <div class="settings-page">
    <div class="settings-container">
      <!-- 侧边菜单 -->
      <div class="settings-menu glass-card">
        <a-menu
          v-model:selectedKeys="selectedMenu"
          mode="inline"
          :items="menuItems"
          @click="handleMenuClick"
        />
      </div>

      <!-- 设置内容 -->
      <div class="settings-content glass-card">
        <!-- 安全设置 -->
        <div v-show="selectedMenu[0] === 'security'">
          <h3>安全设置</h3>
          
          <div class="setting-item">
            <div class="setting-info">
              <h4>账号密码</h4>
              <p>定期更改密码可以使账号更安全</p>
            </div>
            <a-button type="primary" ghost @click="showPasswordModal = true">
              修改密码
            </a-button>
          </div>

          <div class="setting-item">
            <div class="setting-info">
              <h4>绑定手机</h4>
              <p>已绑定手机：138****8000</p>
            </div>
            <a-button type="primary" ghost @click="showPhoneModal = true">
              更换手机
            </a-button>
          </div>

          <div class="setting-item">
            <div class="setting-info">
              <h4>绑定邮箱</h4>
              <p>已绑定邮箱：ad***@lovelonge.com</p>
            </div>
            <a-button type="primary" ghost @click="showEmailModal = true">
              更换邮箱
            </a-button>
          </div>

          <div class="setting-item">
            <div class="setting-info">
              <h4>两步验证</h4>
              <p>未开启，开启后登录需额外验证</p>
            </div>
            <a-switch v-model:checked="twoFactorEnabled" @change="handleTwoFactorChange" />
          </div>
        </div>

        <!-- 通知设置 -->
        <div v-show="selectedMenu[0] === 'notification'">
          <h3>通知设置</h3>
          
          <div class="setting-item">
            <div class="setting-info">
              <h4>系统通知</h4>
              <p>系统更新、维护等通知</p>
            </div>
            <a-switch v-model:checked="notifySettings.system" />
          </div>

          <div class="setting-item">
            <div class="setting-info">
              <h4>内容通知</h4>
              <p>文章、评论等内容更新通知</p>
            </div>
            <a-switch v-model:checked="notifySettings.content" />
          </div>

          <div class="setting-item">
            <div class="setting-info">
              <h4>邮件通知</h4>
              <p>重要消息通过邮件发送</p>
            </div>
            <a-switch v-model:checked="notifySettings.email" />
          </div>

          <div class="setting-item">
            <div class="setting-info">
              <h4>浏览器推送</h4>
              <p>允许浏览器推送通知</p>
            </div>
            <a-switch v-model:checked="notifySettings.push" />
          </div>
        </div>

        <!-- 个性化 -->
        <div v-show="selectedMenu[0] === 'personalization'">
          <h3>个性化设置</h3>
          
          <div class="setting-item">
            <div class="setting-info">
              <h4>主题模式</h4>
              <p>选择系统外观主题</p>
            </div>
            <a-segmented v-model:value="themeMode" :options="['深色', '浅色', '跟随系统']" />
          </div>

          <div class="setting-item">
            <div class="setting-info">
              <h4>主题色</h4>
              <p>选择主题配色</p>
            </div>
            <div class="color-options">
              <div
                v-for="color in colorOptions"
                :key="color.value"
                class="color-item"
                :class="{ active: primaryColor === color.value }"
                :style="{ background: color.value }"
                @click="primaryColor = color.value"
              />
            </div>
          </div>

          <div class="setting-item">
            <div class="setting-info">
              <h4>紧凑模式</h4>
              <p>减少界面间距，显示更多内容</p>
            </div>
            <a-switch v-model:checked="compactMode" />
          </div>

          <div class="setting-item">
            <div class="setting-info">
              <h4>动画效果</h4>
              <p>启用界面过渡动画</p>
            </div>
            <a-switch v-model:checked="animationEnabled" />
          </div>
        </div>

        <!-- 隐私设置 -->
        <div v-show="selectedMenu[0] === 'privacy'">
          <h3>隐私设置</h3>
          
          <div class="setting-item">
            <div class="setting-info">
              <h4>个人资料可见性</h4>
              <p>控制谁可以查看你的个人资料</p>
            </div>
            <a-select v-model:value="privacySettings.profileVisibility" style="width: 150px">
              <a-select-option value="public">公开</a-select-option>
              <a-select-option value="friends">仅朋友</a-select-option>
              <a-select-option value="private">私密</a-select-option>
            </a-select>
          </div>

          <div class="setting-item">
            <div class="setting-info">
              <h4>在线状态</h4>
              <p>显示你的在线状态</p>
            </div>
            <a-switch v-model:checked="privacySettings.showOnline" />
          </div>

          <div class="setting-item">
            <div class="setting-info">
              <h4>活动记录</h4>
              <p>保存你的操作记录</p>
            </div>
            <a-switch v-model:checked="privacySettings.activityLog" />
          </div>

          <a-button type="primary" danger class="mt-lg">
            <DeleteOutlined /> 清除所有数据
          </a-button>
        </div>
      </div>
    </div>

    <!-- 修改密码弹窗 -->
    <a-modal
      v-model:open="showPasswordModal"
      title="修改密码"
      @ok="handleChangePassword"
      :confirm-loading="passwordLoading"
    >
      <a-form
        ref="passwordFormRef"
        :model="passwordForm"
        :label-col="{ span: 6 }"
        :wrapper-col="{ span: 16 }"
      >
        <a-form-item label="当前密码" name="oldPassword" :rules="[{ required: true, message: '请输入当前密码' }]">
          <a-input-password v-model:value="passwordForm.oldPassword" placeholder="请输入当前密码" />
        </a-form-item>
        <a-form-item label="新密码" name="newPassword" :rules="[{ required: true, min: 6, message: '密码至少6位' }]">
          <a-input-password v-model:value="passwordForm.newPassword" placeholder="请输入新密码" />
        </a-form-item>
        <a-form-item label="确认密码" name="confirmPassword" :rules="[{ required: true, message: '请确认密码' }]">
          <a-input-password v-model:value="passwordForm.confirmPassword" placeholder="请再次输入新密码" />
        </a-form-item>
      </a-form>
    </a-modal>

    <!-- 更换手机弹窗 -->
    <a-modal v-model:open="showPhoneModal" title="更换手机" @ok="handleChangePhone">
      <a-form :label-col="{ span: 6 }" :wrapper-col="{ span: 16 }">
        <a-form-item label="新手机号">
          <a-input v-model:value="newPhone" placeholder="请输入新手机号" />
        </a-form-item>
        <a-form-item label="验证码">
          <a-input-search v-model:value="phoneCode" placeholder="请输入验证码" enter-button="获取验证码" />
        </a-form-item>
      </a-form>
    </a-modal>

    <!-- 更换邮箱弹窗 -->
    <a-modal v-model:open="showEmailModal" title="更换邮箱" @ok="handleChangeEmail">
      <a-form :label-col="{ span: 6 }" :wrapper-col="{ span: 16 }">
        <a-form-item label="新邮箱">
          <a-input v-model:value="newEmail" placeholder="请输入新邮箱" />
        </a-form-item>
        <a-form-item label="验证码">
          <a-input-search v-model:value="emailCode" placeholder="请输入验证码" enter-button="获取验证码" />
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, h } from 'vue'
import {
  SafetyCertificateOutlined,
  BellOutlined,
  SkinOutlined,
  LockOutlined,
  DeleteOutlined
} from '@ant-design/icons-vue'
import { message } from 'ant-design-vue'
import type { FormInstance, MenuProps } from 'ant-design-vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { changePassword, updateProfile } from '@/api/auth'

const router = useRouter()
const userStore = useUserStore()
const selectedMenu = ref(['security'])

const menuItems: MenuProps['items'] = [
  { key: 'security', icon: () => h(SafetyCertificateOutlined), label: '安全设置' },
  { key: 'notification', icon: () => h(BellOutlined), label: '通知设置' },
  { key: 'personalization', icon: () => h(SkinOutlined), label: '个性化' },
  { key: 'privacy', icon: () => h(LockOutlined), label: '隐私设置' }
]

// 安全设置
const twoFactorEnabled = ref(false)
const showPasswordModal = ref(false)
const showPhoneModal = ref(false)
const showEmailModal = ref(false)
const passwordLoading = ref(false)
const passwordFormRef = ref<FormInstance>()
const passwordForm = reactive({
  oldPassword: '',
  newPassword: '',
  confirmPassword: ''
})
const newPhone = ref('')
const phoneCode = ref('')
const newEmail = ref('')
const emailCode = ref('')

// 通知设置
const notifySettings = reactive({
  system: true,
  content: true,
  email: false,
  push: false
})

// 个性化设置
const themeMode = ref('深色')
const primaryColor = ref('#6366F1')
const compactMode = ref(false)
const animationEnabled = ref(true)

const colorOptions = [
  { value: '#6366F1', name: 'Indigo' },
  { value: '#8B5CF6', name: 'Purple' },
  { value: '#EC4899', name: 'Pink' },
  { value: '#EF4444', name: 'Red' },
  { value: '#F97316', name: 'Orange' },
  { value: '#22D3EE', name: 'Cyan' },
  { value: '#10B981', name: 'Green' },
  { value: '#3B82F6', name: 'Blue' }
]

// 隐私设置
const privacySettings = reactive({
  profileVisibility: 'public',
  showOnline: true,
  activityLog: true
})

function handleMenuClick({ key }: { key: string }) {
  selectedMenu.value = [key]
}

function handleTwoFactorChange(checked: boolean) {
  if (checked) {
    message.info('两步验证功能开发中...')
    twoFactorEnabled.value = false
  }
}

async function handleChangePassword() {
  try {
    await passwordFormRef.value?.validate()

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      message.error('两次输入的密码不一致')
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
  if (!newPhone.value) {
    message.error('请输入新手机号')
    return
  }
  await updateProfile({ phone: newPhone.value })
  await userStore.getUserInfo()
  message.success('手机号更新成功')
  showPhoneModal.value = false
}

async function handleChangeEmail() {
  if (!newEmail.value) {
    message.error('请输入新邮箱')
    return
  }
  await updateProfile({ email: newEmail.value })
  await userStore.getUserInfo()
  message.success('邮箱更新成功')
  showEmailModal.value = false
}
</script>

<style lang="scss" scoped>
@use '@/styles/variables' as *;

.settings-page {
  animation: fadeIn 0.4s ease-out;
}

.settings-container {
  display: flex;
  gap: 24px;
  max-width: 1000px;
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
      margin: 4px 12px;
      border-radius: 8px;
      color: $text-secondary;

      &:hover {
        background: rgba(255, 255, 255, 0.05);
        color: $text-primary;
      }

      &.ant-menu-item-selected {
        background: rgba($primary-color, 0.2);
        color: $primary-light;
      }
    }
  }
}

.settings-content {
  flex: 1;
  padding: 24px 32px;

  h3 {
    font-size: 20px;
    font-weight: 600;
    margin-bottom: 24px;
    color: $text-primary;
    padding-bottom: 16px;
    border-bottom: 1px solid $glass-border;
  }
}

.setting-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 0;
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
      transform: scale(1.1);
    }

    &.active {
      border-color: #fff;
      box-shadow: 0 0 10px currentColor;
    }
  }
}

.mt-lg {
  margin-top: 24px;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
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
