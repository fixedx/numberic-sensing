<template>
  <view class="loading-page">
    <view class="loading-container">
      <!-- Logo -->
      <view class="logo-container">
        <image class="logo-image" src="/static/logo.jpeg" mode="aspectFit"></image>
      </view>

      <!-- 加载动画 -->
      <view class="loading-spinner">
        <view class="spinner"></view>
      </view>

      <!-- 加载提示 -->
      <text class="loading-text">正在加载...</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { onLoad, onShareAppMessage } from '@dcloudio/uni-app'
import { systemConfigApi } from '@/api'
import { getShareConfig } from '@/utils/share-manager'

// 配置分享
onShareAppMessage(() => getShareConfig())

let inviteCode = ''

// 接收分享链接中的邀请码
onLoad((options) => {
  if (options.inviteCode) {
    inviteCode = options.inviteCode
    console.log('Loading页面接收到邀请码:', inviteCode)
  }
})

onMounted(async () => {
  try {
    // 请求系统配置
    const reviewConfig = await systemConfigApi.getPublicConfig('review_mode')
    
    // 构建跳转URL，保留邀请码参数
    const targetUrl = reviewConfig?.enabled ? '/pages/game/index' : '/pages/game/review'
    const finalUrl = inviteCode ? `${targetUrl}?inviteCode=${inviteCode}` : targetUrl
    
    console.log('Loading页面跳转到:', finalUrl)
    
    uni.reLaunch({
      url: finalUrl
    })
  } catch (error) {
    console.error('加载配置失败:', error)
    const finalUrl = inviteCode ? `/pages/game/index?inviteCode=${inviteCode}` : '/pages/game/index'
    uni.reLaunch({
      url: finalUrl
    })
  }
})
</script>

<style lang="scss" scoped>
.loading-page {
  width: 100vw;
  height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, $uni-color-primary 0%, $uni-color-primary-dark 100%);
}

.loading-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 60rpx;
}

.logo-container {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.logo-image {
  width: 200rpx;
  height: 200rpx;
  border-radius: 32rpx;
  animation: bounce 1s infinite;
}

.loading-spinner {
  width: 80rpx;
  height: 80rpx;
  position: relative;
}

.spinner {
  width: 100%;
  height: 100%;
  border: 6rpx solid rgba(255, 255, 255, 0.3);
  border-top-color: #ffffff;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

.loading-text {
  font-size: 28rpx;
  color: rgba(255, 255, 255, 0.9);
}

@keyframes spin {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}

@keyframes bounce {
  0%, 100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-20rpx);
  }
}
</style>
