<template>
  <view class="admin-login-page">
    <view class="login-container">
      <!-- Logo 区域 -->
      <view class="logo-section">
        <text class="logo-icon">🔐</text>
        <text class="logo-title">管理员登录</text>
      </view>

      <!-- 表单区域 -->
      <view class="form-section">
        <view class="form-item">
          <view class="form-label">
            <text class="label-icon">👤</text>
            <text>用户名</text>
          </view>
          <input
            v-model="form.username"
            class="form-input"
            placeholder="请输入管理员用户名"
            :focus="usernameFocus"
            @confirm="handleUsernameConfirm"
          />
        </view>

        <view class="form-item">
          <view class="form-label">
            <text class="label-icon">🔑</text>
            <text>密码</text>
          </view>
          <input
            v-model="form.password"
            class="form-input"
            type="text"
            password
            placeholder="请输入管理员密码"
            @confirm="handleLogin"
          />
        </view>

        <view class="login-button" :class="{ disabled: !canSubmit }" @click="handleLogin">
          <text>登录</text>
        </view>

        <view class="back-button" @click="handleBack">
          <text>← 返回普通登录</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { onShareAppMessage } from '@dcloudio/uni-app'
import { adminApi } from '@/api'
import { setToken } from '@/utils/request'
import { showSuccessToast, showErrorToast, showLoadingToast, hideLoadingToast } from '@/utils/toast'
import { getShareConfig } from '@/utils/share-manager'

// 配置分享
onShareAppMessage(() => getShareConfig())

// 表单数据
const form = ref({
  username: '',
  password: '',
})

// 用户名输入框焦点
const usernameFocus = ref(true)

// 是否可以提交
const canSubmit = computed(() => {
  return form.value.username.trim() !== '' && form.value.password.trim() !== ''
})

// 用户名输入完成，聚焦到密码框
const handleUsernameConfirm = () => {
  // uni-app 中需要通过其他方式聚焦，这里仅作示例
}

// 登录
const handleLogin = async () => {
  if (!canSubmit.value) {
    showErrorToast('请输入用户名和密码')
    return
  }

  try {
    showLoadingToast('登录中...')

    const response = await adminApi.login({
      username: form.value.username.trim(),
      password: form.value.password.trim(),
    })

    hideLoadingToast()

    // 保存 token 和用户信息
    setToken(response.token)
    uni.setStorageSync('userInfo', JSON.stringify({
      username: response.userInfo.username,
      isAdmin: response.userInfo.isAdmin,
      nickname: response.userInfo.username, // 兼容字段
      avatar: '', // 管理员没有头像
    }))

    showSuccessToast('登录成功')

    // 跳转到管理员个人中心
    setTimeout(() => {
      uni.reLaunch({
        url: '/pages/admin/mine',
      })
    }, 1000)
  } catch (error: any) {
    hideLoadingToast()
    showErrorToast(error.message || '登录失败')
  }
}

// 返回普通登录
const handleBack = () => {
  uni.navigateBack()
}
</script>

<style lang="scss" scoped>
.admin-login-page {
  min-height: 100vh;
  background: linear-gradient(135deg, $uni-color-primary 0%, $uni-color-primary-dark 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 32rpx;
}

.login-container {
  width: 100%;
  max-width: 600rpx;
}

.logo-section {
  text-align: center;
  margin-bottom: 80rpx;
}

.logo-icon {
  font-size: 120rpx;
  display: block;
  margin-bottom: 24rpx;
}

.logo-title {
  font-size: 48rpx;
  font-weight: bold;
  color: white;
  display: block;
}

.form-section {
  background-color: white;
  border-radius: 24rpx;
  padding: 48rpx;
  box-shadow: 0 8rpx 32rpx rgba(0, 0, 0, 0.1);
}

.form-item {
  margin-bottom: 32rpx;
}

.form-label {
  display: flex;
  align-items: center;
  gap: 8rpx;
  font-size: 28rpx;
  color: $uni-text-color-secondary;
  margin-bottom: 16rpx;
}

.label-icon {
  font-size: 32rpx;
}

.form-input {
  width: 100%;
  height: 88rpx;
  padding: 0 24rpx;
  background-color: #f5f5f5;
  border-radius: 12rpx;
  font-size: 28rpx;
  color: $uni-text-color;
}

.login-button {
  width: 100%;
  height: 88rpx;
  background: linear-gradient(135deg, $uni-color-primary 0%, $uni-color-primary-dark 100%);
  color: white;
  border-radius: 12rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 32rpx;
  font-weight: bold;
  margin-top: 48rpx;
  box-shadow: 0 4rpx 16rpx rgba(82, 196, 26, 0.4);

  &.disabled {
    opacity: 0.5;
  }
}

.back-button {
  margin-top: 24rpx;
  text-align: center;
  font-size: 28rpx;
  color: $uni-text-color-secondary;
  padding: 16rpx;
}
</style>
