<template>
  <div class="profile-page">
    <!-- 个人信息卡片 -->
    <div class="profile-header glass-card">
      <div class="avatar-section">
        <a-upload
          name="avatar"
          :show-upload-list="false"
          :before-upload="handleAvatarUpload"
          class="avatar-upload"
        >
          <div class="avatar-wrapper">
            <a-avatar :src="userInfo.avatar" :size="120" class="user-avatar">
              {{ userInfo.nickname?.charAt(0) }}
            </a-avatar>
            <div class="avatar-overlay">
              <CameraOutlined />
              <span>更换头像</span>
            </div>
          </div>
        </a-upload>
        <div class="user-meta">
          <h2>{{ userInfo.nickname }}</h2>
          <p class="username">@{{ userInfo.username }}</p>
          <div class="role-tags">
            <a-tag v-for="role in userInfo.roles" :key="role" color="purple">{{ role }}</a-tag>
          </div>
        </div>
      </div>
      <div class="profile-stats">
        <div class="stat-item">
          <span class="value">128</span>
          <span class="label">文章</span>
        </div>
        <div class="stat-item">
          <span class="value">1.2k</span>
          <span class="label">访问</span>
        </div>
        <div class="stat-item">
          <span class="value">56</span>
          <span class="label">天</span>
        </div>
      </div>
    </div>

    <!-- 基本信息 -->
    <a-card title="基本信息" class="info-card">
      <template #extra>
        <a-button type="primary" @click="handleEdit" v-if="!editing">
          <EditOutlined /> 编辑
        </a-button>
        <a-space v-else>
          <a-button @click="handleCancel">取消</a-button>
          <a-button type="primary" :loading="saving" @click="handleSave">保存</a-button>
        </a-space>
      </template>

      <a-form
        ref="formRef"
        :model="formState"
        :label-col="{ span: 4 }"
        :wrapper-col="{ span: 16 }"
        :disabled="!editing"
      >
        <a-form-item label="用户名">
          <a-input v-model:value="formState.username" disabled />
        </a-form-item>
        <a-form-item label="昵称" name="nickname" :rules="[{ required: true, message: '请输入昵称' }]">
          <a-input v-model:value="formState.nickname" placeholder="请输入昵称" />
        </a-form-item>
        <a-form-item label="邮箱" name="email" :rules="[{ type: 'email', message: '请输入有效邮箱' }]">
          <a-input v-model:value="formState.email" placeholder="请输入邮箱" />
        </a-form-item>
        <a-form-item label="手机号" name="phone">
          <a-input v-model:value="formState.phone" placeholder="请输入手机号" />
        </a-form-item>
        <a-form-item label="个人简介" name="bio">
          <a-textarea
            v-model:value="formState.bio"
            placeholder="介绍一下自己..."
            :rows="4"
            :maxlength="200"
            show-count
          />
        </a-form-item>
      </a-form>
    </a-card>

    <!-- 登录日志 -->
    <a-card title="最近登录" class="log-card">
      <a-table :columns="logColumns" :data-source="loginLogs" :pagination="false" size="small">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'status'">
            <a-tag :color="record.status === 'success' ? 'success' : 'error'">
              {{ record.status === 'success' ? '成功' : '失败' }}
            </a-tag>
          </template>
        </template>
      </a-table>
    </a-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { CameraOutlined, EditOutlined } from '@ant-design/icons-vue'
import { message } from 'ant-design-vue'
import type { FormInstance } from 'ant-design-vue'
import { useUserStore } from '@/stores/user'

const userStore = useUserStore()

const formRef = ref<FormInstance>()
const editing = ref(false)
const saving = ref(false)

const userInfo = reactive({
  username: '',
  nickname: '',
  avatar: '',
  email: '',
  phone: '',
  bio: '',
  roles: [] as string[]
})

const formState = reactive({
  username: '',
  nickname: '',
  email: '',
  phone: '',
  bio: ''
})

const logColumns = [
  { title: '登录时间', dataIndex: 'time', key: 'time' },
  { title: 'IP 地址', dataIndex: 'ip', key: 'ip' },
  { title: '登录地点', dataIndex: 'location', key: 'location' },
  { title: '设备', dataIndex: 'device', key: 'device' },
  { title: '状态', key: 'status', width: 80 }
]

const loginLogs = ref([
  { id: 1, time: '2026-01-06 21:30:00', ip: '192.168.1.100', location: '北京市', device: 'Chrome / Windows', status: 'success' },
  { id: 2, time: '2026-01-06 18:20:00', ip: '192.168.1.100', location: '北京市', device: 'Chrome / Windows', status: 'success' },
  { id: 3, time: '2026-01-05 09:15:00', ip: '10.0.0.5', location: '上海市', device: 'Safari / macOS', status: 'success' },
  { id: 4, time: '2026-01-04 14:30:00', ip: '172.16.0.1', location: '深圳市', device: 'Edge / Windows', status: 'fail' }
])

function loadUserInfo() {
  // 从 store 获取用户信息
  userInfo.username = userStore.username || 'admin'
  userInfo.nickname = userStore.nickname || '超级管理员'
  userInfo.avatar = userStore.avatar || ''
  userInfo.email = 'admin@lovelonge.com'
  userInfo.phone = '138****8000'
  userInfo.bio = '热爱编程，专注于 Web 开发技术。'
  userInfo.roles = ['超级管理员']

  // 初始化表单
  Object.assign(formState, {
    username: userInfo.username,
    nickname: userInfo.nickname,
    email: userInfo.email,
    phone: userInfo.phone,
    bio: userInfo.bio
  })
}

function handleEdit() {
  editing.value = true
}

function handleCancel() {
  editing.value = false
  // 重置表单
  Object.assign(formState, {
    username: userInfo.username,
    nickname: userInfo.nickname,
    email: userInfo.email,
    phone: userInfo.phone,
    bio: userInfo.bio
  })
}

async function handleSave() {
  try {
    await formRef.value?.validate()
    saving.value = true
    
    // TODO: 调用 API 保存
    await new Promise(resolve => setTimeout(resolve, 500))
    
    // 更新本地数据
    Object.assign(userInfo, formState)
    
    message.success('保存成功')
    editing.value = false
  } catch (error) {
    console.error(error)
  } finally {
    saving.value = false
  }
}

function handleAvatarUpload(file: File) {
  // TODO: 上传头像
  const reader = new FileReader()
  reader.onload = (e) => {
    userInfo.avatar = e.target?.result as string
    message.success('头像更新成功')
  }
  reader.readAsDataURL(file)
  return false
}

onMounted(() => {
  loadUserInfo()
})
</script>

<style lang="scss" scoped>
@use '@/styles/variables' as *;

.profile-page {
  max-width: 900px;
  margin: 0 auto;
  animation: fadeIn 0.4s ease-out;
}

.profile-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 32px;
  margin-bottom: 24px;
}

.avatar-section {
  display: flex;
  align-items: center;
  gap: 24px;

  .avatar-upload {
    cursor: pointer;
  }

  .avatar-wrapper {
    position: relative;

    .user-avatar {
      background: linear-gradient(135deg, $primary-color 0%, $secondary-color 100%);
      font-size: 48px;
      font-weight: 600;
      box-shadow: 0 0 30px rgba($primary-color, 0.4);
    }

    .avatar-overlay {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      border-radius: 50%;
      background: rgba(0, 0, 0, 0.6);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 4px;
      color: #fff;
      font-size: 14px;
      opacity: 0;
      transition: opacity $transition-fast;

      .anticon {
        font-size: 24px;
      }
    }

    &:hover .avatar-overlay {
      opacity: 1;
    }
  }

  .user-meta {
    h2 {
      font-size: 24px;
      font-weight: 600;
      margin: 0 0 4px;
      color: $text-primary;
    }

    .username {
      font-size: 14px;
      color: $text-muted;
      margin: 0 0 12px;
    }

    .role-tags {
      display: flex;
      gap: 8px;
    }
  }
}

.profile-stats {
  display: flex;
  gap: 48px;

  .stat-item {
    text-align: center;

    .value {
      display: block;
      font-size: 28px;
      font-weight: 700;
      font-family: $font-heading;
      color: $accent-color;
      text-shadow: 0 0 10px rgba($accent-color, 0.5);
    }

    .label {
      font-size: 13px;
      color: $text-muted;
    }
  }
}

.info-card,
.log-card {
  margin-bottom: 24px;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}
</style>
