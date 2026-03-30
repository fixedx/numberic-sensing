<template>
  <view class="login-page">
    <!-- 背景装饰 -->
    <view class="bg-decoration">
      <view class="number-float n1">7</view>
      <view class="number-float n2">42</view>
      <view class="number-float n3">88</view>
      <view class="number-float n4">365</view>
      <view class="number-float n5">99</view>
    </view>

    <!-- Logo 和标题 -->
    <view class="logo-section">
      <image 
        class="logo"
        src="/static/logo.jpeg"
        mode="aspectFill"
      />
      <text class="app-slogan">感应数字，猜中赢奖</text>
      
      <!-- 特色标签 -->
      <view class="feature-tags">
        <view class="tag">
          <text class="tag-icon">🎲</text>
          <text class="tag-text">简单有趣</text>
        </view>
        <view class="tag">
          <text class="tag-icon">💰</text>
          <text class="tag-text">真实奖励</text>
        </view>
        <view class="tag">
          <text class="tag-icon">⚡</text>
          <text class="tag-text">即玩即得</text>
        </view>
      </view>
    </view>

    <!-- 登录按钮 -->
    <view class="login-section">
      <view
        class="login-button"
        :class="{ loading: isLoading }"
        @click="handleWechatLogin"
      >
        <text v-if="!isLoading" class="wechat-icon">📱</text>
        <text class="button-text">{{ isLoading ? '登录中...' : '微信一键登录' }}</text>
      </view>

      <!-- 用户协议勾选 -->
      <view class="agreement-section">
        <view class="checkbox-wrapper" @click="toggleAgreement">
          <view class="checkbox" :class="{ checked: agreedToTerms }">
            <text v-if="agreedToTerms" class="check-icon">✓</text>
          </view>
          <view class="agreement-text">
            <text class="text-normal">我已阅读并同意</text>
            <text class="text-link" @click.stop="goToAgreement">《用户协议》</text>
            <text class="text-normal">和</text>
            <text class="text-link" @click.stop="goToPrivacy">《隐私政策》</text>
          </view>
        </view>
      </view>

      <!-- 管理员入口 -->
      <view class="admin-entry" @click="goToAdminLogin">
        <text>管理员登录</text>
      </view>

      <!-- 取消登录 -->
      <view class="cancel-entry" @click="handleCancelLogin">
        <text>取消登录</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { onLoad, onShareAppMessage } from '@dcloudio/uni-app'
import { authApi } from '@/api/auth'
import { shareApi } from '@/api'
import { setToken } from '@/utils/request'
import { getShareConfig, cacheShareCode } from '@/utils/share-manager'

// 配置分享
onShareAppMessage(() => getShareConfig())

const isLoading = ref(false)
const agreedToTerms = ref(false)
const inviteCode = ref('')

// 接收分享链接中的邀请码
onLoad((options) => {
  if (options.inviteCode) {
    inviteCode.value = options.inviteCode
    console.log('登录页面接收到邀请码:', options.inviteCode)
    // 将邀请码保存到本地，登录成功后使用
    uni.setStorageSync('pendingInviteCode', options.inviteCode)
  }
})

/**
 * 切换协议勾选状态
 */
const toggleAgreement = () => {
  agreedToTerms.value = !agreedToTerms.value
}

/**
 * 微信登录
 */
const handleWechatLogin = () => {
  // 检查是否已勾选协议
  if (!agreedToTerms.value) {
    uni.showModal({
      title: '提示',
      content: '请先阅读并同意《用户协议》和《隐私政策》',
      confirmText: '同意',
      cancelText: '取消',
      success: (res) => {
        if (res.confirm) {
          // 用户点击同意，仅自动勾选，不执行登录
          agreedToTerms.value = true
          uni.showToast({
            title: '请再次点击登录按钮',
            icon: 'none',
            duration: 2000
          })
        }
      }
    })
    return
  }

  // 已勾选，直接登录
  performWechatLogin()
}

/**
 * 执行微信登录
 */
const performWechatLogin = () => {
  // #ifdef MP-WEIXIN
  isLoading.value = true

  uni.login({
    provider: 'weixin',
    success: async (loginRes) => {
      if (!loginRes.code) {
        uni.showToast({
          title: '获取授权码失败',
          icon: 'none'
        })
        isLoading.value = false
        return
      }

      try {
        // 获取待处理的邀请码
        const savedInviteCode = uni.getStorageSync('pendingInviteCode')
        
        const loginData = await authApi.wechatLogin({
          code: loginRes.code,
          shareCode: savedInviteCode || undefined  // 使用shareCode参数名（后端用的是这个名称）
        })

        // 清除已使用的邀请码
        if (savedInviteCode) {
          uni.removeStorageSync('pendingInviteCode')
          console.log('登录时使用了邀请码:', savedInviteCode)
        }

        // 保存 token
        setToken(loginData.token)
        
        // 保存用户信息到 localStorage
        uni.setStorageSync('userInfo', JSON.stringify({
          id: loginData.userInfo.id,
          openid: loginData.userInfo.openid,
          nickname: loginData.userInfo.nickname,
          avatarUrl: loginData.userInfo.avatar || '/static/default-avatar.png',
          isAdmin: loginData.userInfo.isAdmin || false,
        }))

        // 获取并缓存分享码
        try {
          const shareCodeInfo = await shareApi.getMyCode()
          if (shareCodeInfo.shareCode) {
            cacheShareCode(shareCodeInfo.shareCode)
          }
        } catch (e) {
          console.error('获取分享码失败:', e)
        }

        uni.showToast({
          title: '登录成功 🎉',
          icon: 'success'
        })

        setTimeout(() => {
          uni.reLaunch({
            url: '/pages/game/index'
          })
        }, 1500)
      } catch (error: any) {
        uni.showToast({
          title: error.message || '登录失败',
          icon: 'none'
        })
      } finally {
        isLoading.value = false
      }
    },
    fail: () => {
      uni.showToast({
        title: '微信登录失败',
        icon: 'none'
      })
      isLoading.value = false
    }
  })
  // #endif

  // #ifdef H5
  uni.showToast({
    title: 'H5环境暂不支持微信登录',
    icon: 'none'
  })
  // #endif
}

/**
 * 跳转到管理员登录
 */
const goToAdminLogin = () => {
  uni.navigateTo({
    url: '/pages/admin/login'
  })
}

/**
 * 取消登录，返回首页
 */
const handleCancelLogin = () => {
  uni.switchTab({
    url: '/pages/game/index'
  })
}

/**
 * 跳转到用户协议
 */
const goToAgreement = () => {
  uni.navigateTo({
    url: '/pages/agreement'
  })
}

/**
 * 跳转到隐私政策
 */
const goToPrivacy = () => {
  uni.navigateTo({
    url: '/pages/privacy'
  })
}
</script>

<style lang="scss" scoped>
.login-page {
  position: relative;
  height: 100vh;
  background: linear-gradient(180deg, #f6ffed 0%, #ffffff 50%, #d9f7be 100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 80rpx 48rpx;
  overflow: hidden;
  box-sizing: border-box;
}

// 背景装饰
.bg-decoration {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  pointer-events: none;
  overflow: hidden;
}

.number-float {
  position: absolute;
  font-size: 80rpx;
  font-weight: bold;
  color: rgba(82, 196, 26, 0.1);
  animation: float 6s ease-in-out infinite;
  
  &.n1 {
    top: 10%;
    left: 10%;
    animation-delay: 0s;
  }
  
  &.n2 {
    top: 20%;
    right: 15%;
    animation-delay: 1s;
  }
  
  &.n3 {
    top: 50%;
    left: 5%;
    animation-delay: 2s;
  }
  
  &.n4 {
    bottom: 30%;
    right: 10%;
    animation-delay: 3s;
  }
  
  &.n5 {
    bottom: 15%;
    left: 20%;
    animation-delay: 4s;
  }
}

@keyframes float {
  0%, 100% {
    transform: translateY(0) rotate(0deg);
  }
  50% {
    transform: translateY(-30rpx) rotate(5deg);
  }
}

// Logo 区域
.logo-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  z-index: 1;
  margin-bottom: 80rpx;
}

.logo {
  width: 160rpx;
  height: 160rpx;
  border-radius: 40rpx;
  margin-bottom: 32rpx;
  box-shadow: 0 16rpx 48rpx rgba(82, 196, 26, 0.3);
}

.app-name {
  font-size: 52rpx;
  font-weight: bold;
  color: $uni-text-color;
  margin-bottom: 16rpx;
}

.app-slogan {
  font-size: 28rpx;
  color: $uni-text-color-secondary;
  margin-bottom: 48rpx;
}

.feature-tags {
  display: flex;
  gap: 24rpx;
}

.tag {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 16rpx 24rpx;
  background: rgba(255, 255, 255, 0.8);
  border-radius: 16rpx;
  backdrop-filter: blur(10rpx);
}

.tag-icon {
  font-size: 40rpx;
  margin-bottom: 8rpx;
}

.tag-text {
  font-size: 24rpx;
  color: $uni-text-color-secondary;
}

// 登录区域
.login-section {
  width: 100%;
  z-index: 1;
}

.login-button {
  width: 100%;
  height: 96rpx;
  background: linear-gradient(135deg, $uni-color-primary 0%, $uni-color-primary-dark 100%);
  border-radius: 48rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16rpx;
  box-shadow: 0 8rpx 24rpx rgba(82, 196, 26, 0.4);
  transition: all 0.3s;
  
  &:active {
    transform: scale(0.98);
  }
  
  &.loading {
    opacity: 0.7;
  }
}

.wechat-icon {
  font-size: 48rpx;
}

.button-text {
  font-size: 32rpx;
  font-weight: 500;
  color: #ffffff;
}

// 用户协议勾选
.agreement-section {
  margin-top: 32rpx;
  display: flex;
  justify-content: center;
}

.checkbox-wrapper {
  display: flex;
  align-items: center;
  gap: 16rpx;
  cursor: pointer;
}

.checkbox {
  width: 36rpx;
  height: 36rpx;
  border: 2rpx solid $uni-color-primary;
  border-radius: 8rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #ffffff;
  flex-shrink: 0;
  transition: all 0.3s;
  
  &.checked {
    background-color: $uni-color-primary;
    border-color: $uni-color-primary;
  }
}

.check-icon {
  font-size: 24rpx;
  color: #ffffff;
  font-weight: bold;
}

.agreement-text {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  line-height: 1.6;
}

.text-normal {
  font-size: 24rpx;
  color: $uni-text-color-tertiary;
}

.text-link {
  font-size: 24rpx;
  color: $uni-color-primary;
  margin: 0 4rpx;
}

.admin-entry {
  margin-top: 32rpx;
  text-align: center;
  padding: 16rpx;
  font-size: 28rpx;
  color: $uni-text-color-secondary;
  
  text {
    position: relative;
    
    &::after {
      content: '';
      position: absolute;
      bottom: -4rpx;
      left: 0;
      right: 0;
      height: 2rpx;
      background-color: $uni-text-color-tertiary;
    }
  }
}

.cancel-entry {
  margin-top: 24rpx;
  text-align: center;
  padding: 16rpx;
  font-size: 28rpx;
  color: $uni-text-color-tertiary;
}
</style>
