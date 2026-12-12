<template>
  <div class="profile-page">
    <!-- 个人信息卡片 -->
    <div class="profile-header glass-card">
      <div class="avatar-section">
        <a-upload
          name="avatar"
          accept="image/*"
          :show-upload-list="false"
          :before-upload="handleAvatarUpload"
          class="avatar-upload"
        >
          <div class="avatar-wrapper">
            <a-avatar :src="resolveAssetUrl(userInfo.avatar)" :size="120" class="user-avatar">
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
          <span class="value">{{ stats.loveCardCount }}</span>
          <span class="label">恋爱卡片</span>
        </div>
        <div class="stat-item">
          <span class="value">{{ stats.cocktailCount }}</span>
          <span class="label">鸡尾酒</span>
        </div>
        <div class="stat-item">
          <span class="value">{{ stats.joinedDays }}</span>
          <span class="label">相伴天数</span>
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

    <!-- 最近操作记录 -->
    <a-card title="最近活动记录" class="log-card">
      <a-table :columns="logColumns" :data-source="loginLogs" :pagination="false" :scroll="{ x: 640 }" row-key="id" size="small">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'status'">
            <a-tag :color="record.status === 1 ? 'success' : 'error'">
              {{ record.status === 1 ? '成功' : '失败' }}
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
import { getPersonalStats, updateProfile, uploadAvatar } from '@/api/auth'
import { resolveAssetUrl } from '@/utils/request'
import type { SysLog } from '@/types'

const userStore = useUserStore()

const formRef = ref<FormInstance>()
const editing = ref(false)
const saving = ref(false)

const stats = reactive({
  loveCardCount: 0,
  cocktailCount: 0,
  totalLikes: 0,
  totalViews: 0,
  joinedDays: 1
})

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
  { title: '时间', dataIndex: 'createTime', key: 'createTime', width: 180 },
  { title: '操作', dataIndex: 'operation', key: 'operation' },
  { title: 'IP 地址', dataIndex: 'ip', key: 'ip', width: 140 },
  { title: '耗时(ms)', dataIndex: 'duration', key: 'duration', width: 100 },
  { title: '状态', key: 'status', width: 80 }
]

const loginLogs = ref<SysLog[]>([])

async function loadUserInfo() {
  const info = userStore.userInfo || (await userStore.getUserInfo())
  userInfo.username = info.username || ''
  userInfo.nickname = info.nickname || ''
  userInfo.avatar = info.avatar || ''
  userInfo.email = info.email || ''
  userInfo.phone = info.phone || ''
  userInfo.bio = info.bio || ''
  userInfo.roles = info.roles || []

  Object.assign(formState, {
    username: userInfo.username,
    nickname: userInfo.nickname,
    email: userInfo.email,
    phone: userInfo.phone,
    bio: userInfo.bio
  })

  try {
    const res = await getPersonalStats()
    Object.assign(stats, res.data)
    loginLogs.value = res.data.recentLogs || []
  } catch (e) {
    console.error(e)
  }
}

function handleEdit() {
  editing.value = true
}

function handleCancel() {
  editing.value = false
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
    await updateProfile({
      nickname: formState.nickname,
      email: formState.email,
      phone: formState.phone,
      bio: formState.bio
    })
    await userStore.getUserInfo()
    Object.assign(userInfo, formState)
    message.success('个人信息保存成功')
    editing.value = false
  } catch (error) {
    console.error(error)
  } finally {
    saving.value = false
  }
}

async function handleAvatarUpload(file: File) {
  try {
    const res = await uploadAvatar(file)
    userInfo.avatar = res.data.url
    await userStore.getUserInfo()
    message.success('头像已上传至 Cloudflare R2')
  } catch (e) {
    console.error(e)
  }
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

@media (max-width: 768px) {
  .profile-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 20px;
    padding: 24px 20px;
  }

  .avatar-section {
    flex-wrap: wrap;
    gap: 16px;
  }

  .profile-stats {
    width: 100%;
    justify-content: space-around;
    gap: 16px;
  }
}
</style>
