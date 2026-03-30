<template>
  <view class="profile-edit-page">
    <!-- 头像选择 -->
    <view class="form-section">
      <view class="section-label">头像</view>
      <view class="avatar-container">
        <button class="avatar-btn" open-type="chooseAvatar" @chooseavatar="onChooseAvatar">
          <AsyncImage :url="tempAvatar || userInfo?.avatar || '/static/default-avatar.png'" mode="aspectFill" :width="160" :height="160" custom-class="avatar-preview" />
          <view class="avatar-tip">点击更换头像</view>
        </button>
      </view>
    </view>

    <!-- 昵称输入 -->
    <view class="form-section">
      <view class="section-label">昵称</view>
      <input
        v-model="tempNickname"
        type="nickname"
        class="nickname-input"
        placeholder="请输入昵称"
        placeholder-class="input-placeholder"
      />
    </view>

    <!-- 保存按钮 -->
    <view class="save-container">
      <wd-button type="primary" size="large" @click="saveProfile" block>
        保存
      </wd-button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { onShareAppMessage } from '@dcloudio/uni-app'
import { authApi } from '@/api'
import { showSuccessToast, showErrorToast, showLoadingToast, hideLoadingToast } from '@/utils/toast'
import { getToken } from '@/utils/request'
import { getShareConfig } from '@/utils/share-manager'
import AsyncImage from '@/components/AsyncImage/index.vue'

// 配置分享
onShareAppMessage(() => getShareConfig())

// 用户信息
const userInfo = ref<any>(null)
const tempAvatar = ref('')
const tempNickname = ref('')

// 加载用户信息
onMounted(async () => {
  // 检查 token 是否存在
  const token = getToken()
  if (!token) {
    showErrorToast('请先登录')
    setTimeout(() => {
      uni.reLaunch({ url: '/pages/login/index' })
    }, 1500)
    return
  }

  // 先从本地存储加载
  const userInfoStr = uni.getStorageSync('userInfo')
  if (userInfoStr) {
    try {
      userInfo.value = JSON.parse(userInfoStr)
      tempAvatar.value = userInfo.value.avatar || ''
      tempNickname.value = userInfo.value.nickname || ''
    } catch (e) {
      console.error('解析用户信息失败', e)
    }
  }

  // 从后端获取最新的用户信息
  try {
    showLoadingToast('加载中...')
    const latestUserInfo = await authApi.getUserInfo()
    userInfo.value = latestUserInfo
    tempAvatar.value = latestUserInfo.avatar || ''
    tempNickname.value = latestUserInfo.nickname || ''
    
    // 更新本地存储
    uni.setStorageSync('userInfo', JSON.stringify(latestUserInfo))
    hideLoadingToast()
  } catch (error: any) {
    hideLoadingToast()
    console.error('获取用户信息失败', error)
    // 如果是401错误，会被request拦截器处理
    // 这里只处理其他错误
    if (!error.message?.includes('未授权')) {
      showErrorToast('加载失败，请重试')
    }
  }
})

// 选择头像
const onChooseAvatar = async (e: any) => {
  const tempFilePath = e.detail.avatarUrl
  
  try {
    // 将临时文件转换为 base64
    const fs = uni.getFileSystemManager()
    const base64 = await new Promise<string>((resolve, reject) => {
      fs.readFile({
        filePath: tempFilePath,
        encoding: 'base64',
        success: (res: any) => {
          // 添加 data URI 前缀
          resolve(`data:image/jpeg;base64,${res.data}`)
        },
        fail: reject
      })
    })
    
    tempAvatar.value = base64
  } catch (error) {
    console.error('读取头像文件失败', error)
    showErrorToast('读取图片失败')
  }
}

// 保存个人信息
const saveProfile = async () => {
  try {
    showLoadingToast('保存中...')
    
    // 调用后端API更新
    const data = await authApi.updateProfile({
      nickname: tempNickname.value,
      avatar: tempAvatar.value,
    })

    hideLoadingToast()

    // 更新本地数据为后端返回的数据（path格式）
    userInfo.value = {
      ...userInfo.value,
      nickname: data.nickname,
      avatar: data.avatar, // 这是 OSS path
    }
    
    // 更新显示数据（清除临时的 base64）
    tempAvatar.value = data.avatar // 使用 OSS path 替代 base64
    tempNickname.value = data.nickname
    
    // 更新本地存储
    uni.setStorageSync('userInfo', JSON.stringify(userInfo.value))

    showSuccessToast('更新成功')
    
    // 延迟返回，让用户看到成功提示
    setTimeout(() => {
      uni.navigateBack()
    }, 1000)
  } catch (error: any) {
    hideLoadingToast()
    showErrorToast(error.message || '更新失败')
  }
}
</script>

<style lang="scss" scoped>
.profile-edit-page {
  min-height: 100vh;
  background-color: $uni-bg-color-grey;
  padding: 32rpx;
}

.form-section {
  background-color: $uni-bg-color;
  border-radius: 16rpx;
  padding: 32rpx;
  margin-bottom: 24rpx;

  .section-label {
    font-size: 28rpx;
    color: $uni-text-color;
    font-weight: bold;
    margin-bottom: 24rpx;
  }

  .avatar-container {
    display: flex;
    justify-content: center;
  }

  .avatar-btn {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 32rpx;
    background-color: $uni-bg-color-grey;
    border-radius: 16rpx;
    border: none;

    &::after {
      border: none;
    }

    .avatar-preview {
      width: 160rpx;
      height: 160rpx;
      border-radius: 50%;
      margin-bottom: 16rpx;
    }

    .avatar-tip {
      font-size: 24rpx;
      color: $uni-text-color-secondary;
    }
  }

  .nickname-input {
    width: 100%;
    height: 88rpx;
    padding: 0 24rpx;
    background-color: $uni-bg-color-grey;
    border-radius: 12rpx;
    font-size: 28rpx;
    color: $uni-text-color;
    box-sizing: border-box;
  }

  .input-placeholder {
    color: $uni-text-color-tertiary;
  }
}

.save-container {
  margin-top: 64rpx;
  padding: 0 32rpx;
}
</style>
