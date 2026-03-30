<template>
  <view class="admin-mine-page">
    <!-- 管理员信息卡片 -->
    <view class="admin-header">
      <view class="admin-badge">👑</view>
      <view class="admin-info">
        <text class="admin-username">{{ adminInfo.username }}</text>
        <text class="admin-role">系统管理员</text>
      </view>
      <view class="logout-btn" @click="handleLogout">
        <text>退出登录</text>
      </view>
    </view>

    <!-- 快速统计 -->
    <view class="stats-section">
      <view class="stat-card">
        <text class="stat-value">{{ stats.totalUsers }}</text>
        <text class="stat-label">总用户数</text>
      </view>
      <view class="stat-card">
        <text class="stat-value">{{ stats.todayActiveUsers }}</text>
        <text class="stat-label">今日活跃</text>
      </view>
      <view class="stat-card">
        <text class="stat-value">¥{{ stats.totalRevenue }}</text>
        <text class="stat-label">总收益</text>
      </view>
    </view>

    <!-- 管理功能列表 -->
    <view class="function-section">
      <text class="section-title">管理功能</text>
      <view
        v-for="item in adminFunctions"
        :key="item.id"
        class="function-item"
        @click="handleFunction(item)"
      >
        <view class="function-left">
          <text class="function-icon">{{ item.icon }}</text>
          <text class="function-name">{{ item.name }}</text>
        </view>
        <text class="function-arrow">›</text>
      </view>
    </view>

    <!-- 系统功能 -->
    <view class="function-section">
      <text class="section-title">系统设置</text>
      <view
        v-for="item in systemFunctions"
        :key="item.id"
        class="function-item"
        @click="handleFunction(item)"
      >
        <view class="function-left">
          <text class="function-icon">{{ item.icon }}</text>
          <text class="function-name">{{ item.name }}</text>
        </view>
        <text class="function-arrow">›</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { onShareAppMessage } from '@dcloudio/uni-app'
import { removeToken } from '@/utils/request'
import { showSuccessToast, showErrorToast } from '@/utils/toast'
import { getShareConfig } from '@/utils/share-manager'

// 配置分享
onShareAppMessage(() => getShareConfig())

// 管理员信息
const adminInfo = ref({
  username: '',
})

// 统计数据
const stats = ref({
  totalUsers: 0,
  todayActiveUsers: 0,
  totalRevenue: '0.00',
})

// 管理功能列表
const adminFunctions = [
  { id: 1, icon: '⚙️', name: '系统配置', path: '/pages/admin/system-config' },
  { id: 2, icon: '👥', name: '用户管理', path: '/pages/admin/users' },
  { id: 3, icon: '💰', name: '提现审核', path: '/pages/admin/withdrawals' },
  { id: 4, icon: '📊', name: '数据统计', path: '/pages/admin/statistics' },
  { id: 5, icon: '🎮', name: '游戏记录', path: '/pages/admin/game-records' },
  { id: 6, icon: '🎯', name: '任务管理', path: '/pages/admin/tasks' },
]

// 系统功能列表
const systemFunctions = [
  { id: 7, icon: '📝', name: '操作日志', path: '/pages/admin/logs' },
  { id: 8, icon: '🔔', name: '系统通知', path: '/pages/admin/notifications' },
  { id: 9, icon: '🛠️', name: '系统维护', path: '/pages/admin/maintenance' },
]

// 加载管理员信息
const loadAdminInfo = () => {
  try {
    const userInfoStr = uni.getStorageSync('userInfo')
    if (userInfoStr) {
      const info = JSON.parse(userInfoStr)
      adminInfo.value.username = info.username || info.nickname || '管理员'
    }
  } catch (error) {
    console.error('获取管理员信息失败:', error)
  }
}

// 加载统计数据
const loadStats = async () => {
  // TODO: 调用后端接口获取统计数据
  stats.value = {
    totalUsers: 0,
    todayActiveUsers: 0,
    totalRevenue: '0.00',
  }
}

// 功能点击
const handleFunction = (item: any) => {
  if (!item.path) {
    showErrorToast('功能开发中')
    return
  }
  
  uni.navigateTo({
    url: item.path,
  })
}

// 退出登录
const handleLogout = () => {
  uni.showModal({
    title: '确认退出',
    content: '确定要退出管理员账号吗？',
    success: (res) => {
      if (res.confirm) {
        // 清除登录信息
        removeToken()
        uni.removeStorageSync('userInfo')
        
        showSuccessToast('已退出登录')
        
        // 跳转到登录页
        setTimeout(() => {
          uni.reLaunch({
            url: '/pages/login/index',
          })
        }, 1000)
      }
    },
  })
}

// 页面加载
onMounted(() => {
  loadAdminInfo()
  loadStats()
})
</script>

<style lang="scss" scoped>
.admin-mine-page {
  min-height: 100vh;
  background-color: $uni-bg-color-grey;
  padding-bottom: 32rpx;
}

.admin-header {
  background: linear-gradient(135deg, $uni-color-primary 0%, $uni-color-primary-dark 100%);
  padding: 48rpx 32rpx;
  display: flex;
  align-items: center;
  gap: 24rpx;
  position: relative;
}

.admin-badge {
  width: 120rpx;
  height: 120rpx;
  background-color: rgba(255, 255, 255, 0.2);
  border-radius: 60rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 64rpx;
  backdrop-filter: blur(10rpx);
}

.admin-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8rpx;
}

.admin-username {
  font-size: 36rpx;
  font-weight: bold;
  color: white;
}

.admin-role {
  font-size: 24rpx;
  color: rgba(255, 255, 255, 0.8);
  padding: 4rpx 12rpx;
  background-color: rgba(255, 255, 255, 0.2);
  border-radius: 4rpx;
  align-self: flex-start;
}

.logout-btn {
  padding: 16rpx 24rpx;
  background-color: rgba(255, 255, 255, 0.2);
  border-radius: 8rpx;
  backdrop-filter: blur(10rpx);

  text {
    font-size: 24rpx;
    color: white;
  }
}

.stats-section {
  display: flex;
  gap: 16rpx;
  padding: 32rpx;
  margin-top: -40rpx;
  position: relative;
  z-index: 1;
}

.stat-card {
  flex: 1;
  background-color: $uni-bg-color;
  border-radius: 16rpx;
  padding: 32rpx 24rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8rpx;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.05);
}

.stat-value {
  font-size: 32rpx;
  font-weight: bold;
  color: $uni-text-color;
}

.stat-label {
  font-size: 24rpx;
  color: $uni-text-color-tertiary;
}

.function-section {
  margin: 24rpx 32rpx;
  background-color: $uni-bg-color;
  border-radius: 16rpx;
  padding: 24rpx 0;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.05);
}

.section-title {
  font-size: 28rpx;
  font-weight: bold;
  color: $uni-text-color-secondary;
  padding: 0 32rpx 16rpx;
  display: block;
}

.function-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 24rpx 32rpx;
  border-bottom: 1rpx solid #f0f0f0;

  &:last-child {
    border-bottom: none;
  }

  &:active {
    background-color: #f5f5f5;
  }
}

.function-left {
  display: flex;
  align-items: center;
  gap: 16rpx;
}

.function-icon {
  font-size: 40rpx;
}

.function-name {
  font-size: 28rpx;
  color: $uni-text-color;
}

.function-arrow {
  font-size: 40rpx;
  color: $uni-text-color-tertiary;
}
</style>
