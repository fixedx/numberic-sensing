<template>
  <view class="history-page">
    <!-- 筛选栏 -->
    <view class="filter-bar">
      <view 
        v-for="tab in filterTabs" 
        :key="tab.value"
        class="filter-tab"
        :class="{ active: currentFilter === tab.value }"
        @click="changeFilter(tab.value)"
      >
        <text class="tab-text">{{ tab.label }}</text>
      </view>
    </view>

    <!-- 记录列表 -->
    <scroll-view
      scroll-y
      class="records-list"
      @scrolltolower="loadMore"
    >
      <view
        v-for="record in records"
        :key="record.gameId"
        class="record-card"
        @click="viewDetail(record)"
      >
        <!-- 卡片头部 -->
        <view class="record-header">
          <view class="result-badge" :class="record.result">
            <text class="badge-icon">{{ record.result === 'WON' ? '🏆' : record.result === 'LOST' ? '❌' : '⏸️' }}</text>
            <text class="badge-text">{{ getResultText(record.result) }}</text>
          </view>
          <text class="time">{{ formatTime(record.createdAt) }}</text>
        </view>

        <!-- 游戏信息 -->
        <view class="record-body">
          <view class="info-row">
            <text class="label">目标数字</text>
            <text class="value">{{ record.targetNumber || '?' }}</text>
          </view>
          <view class="info-row">
            <text class="label">数字范围</text>
            <text class="value">{{ record.minNumber }} - {{ record.maxNumber }}</text>
          </view>
          <view class="info-row">
            <text class="label">尝试次数</text>
            <text class="value">{{ record.attemptCount }} 次</text>
          </view>
          <view v-if="record.result === 'WON'" class="info-row">
            <text class="label">获得奖励</text>
            <text class="value reward">+¥{{ Number(record.reward || 0).toFixed(2) }}</text>
          </view>
        </view>

        <!-- 查看详情提示 -->
        <view class="view-detail">
          <text class="detail-text">查看详情 ›</text>
        </view>
      </view>

      <!-- 空状态 -->
      <view v-if="!loading && (!records || records.length === 0)" class="empty-state">
        <text class="empty-icon">🎮</text>
        <text class="empty-text">暂无游戏记录</text>
        <view class="empty-action" @click="goToGame">
          <text class="action-text">开始游戏</text>
        </view>
      </view>

      <!-- 加载中/已加载全部 -->
      <view v-if="records.length > 0" class="load-status">
        <text v-if="loading" class="status-text">加载中...</text>
        <text v-else-if="!hasMore" class="status-text">已加载全部</text>
      </view>
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { onShareAppMessage } from '@dcloudio/uni-app'
import { gameApi, type GameRecord, type GameStats } from '@/api'
import { showErrorToast, showLoadingToast, hideLoadingToast } from '@/utils/toast'
import { getShareConfig } from '@/utils/share-manager'

// 配置分享
onShareAppMessage(() => getShareConfig())

// 筛选选项
const filterTabs = [
  { label: '全部', value: 'ALL' },
  { label: '胜利', value: 'WON' },
  { label: '失败', value: 'LOST' },
  { label: '未完成', value: 'ABANDONED' },
]

// 当前筛选
const currentFilter = ref('ALL')

// 游戏记录
const records = ref<GameRecord[]>([])

// 统计数据
const stats = ref<GameStats>({
  total: 0,
  won: 0,
  lost: 0,
  winRate: '0.00',
})

// 分页
const page = ref(1)
const pageSize = ref(20)
const total = ref(0)
const hasMore = ref(false)
const loading = ref(false)

onMounted(() => {
  loadData()
})

// 加载数据
const loadData = async () => {
  await Promise.all([
    loadRecords(),
    loadStats(),
  ])
}

// 加载游戏记录
const loadRecords = async (showToast = true) => {
  if (loading.value) return
  
  try {
    loading.value = true
    if (showToast && page.value === 1) {
      showLoadingToast('加载中...')
    }
    
    const response = await gameApi.getGameRecords(
      page.value,
      pageSize.value,
      currentFilter.value === 'ALL' ? undefined : currentFilter.value
    )
    
    if (!response || !response.data) {
      if (page.value === 1) {
        records.value = []
      }
      total.value = 0
      hasMore.value = false
      if (showToast) hideLoadingToast()
      loading.value = false
      return
    }
    
    if (page.value === 1) {
      records.value = response.data
    } else {
      records.value.push(...response.data)
    }
    
    total.value = response.total || 0
    hasMore.value = records.value.length < total.value
    
    if (showToast) hideLoadingToast()
    loading.value = false
  } catch (error: any) {
    if (showToast) hideLoadingToast()
    if (page.value === 1) {
      records.value = []
    }
    loading.value = false
    showErrorToast(error.message || '加载失败')
  }
}

// 加载统计数据
const loadStats = async () => {
  try {
    const data = await gameApi.getUserGameStats()
    stats.value = data
  } catch (error) {
    console.error('加载统计失败:', error)
  }
}

// 切换筛选
const changeFilter = (value: string) => {
  if (currentFilter.value === value) return
  currentFilter.value = value
  page.value = 1
  loadRecords()
}

// 加载更多（触底自动触发）
const loadMore = () => {
  if (hasMore.value && !loading.value) {
    page.value++
    loadRecords(false)
  }
}

// 查看详情
const viewDetail = (record: GameRecord) => {
  uni.navigateTo({
    url: `/pages/game/detail?id=${record.gameId}`
  })
}

// 去游戏页面
const goToGame = () => {
  uni.switchTab({
    url: '/pages/game/index'
  })
}

// 获取结果文本
const getResultText = (result: string) => {
  const map: Record<string, string> = {
    WON: '胜利',
    LOST: '失败',
    ABANDONED: '未完成',
    PLAYING: '进行中',
  }
  return map[result] || '未知'
}

// 格式化时间
const formatTime = (time: string) => {
  const date = new Date(time)
  const now = new Date()
  const diff = now.getTime() - date.getTime()
  
  // 1分钟内
  if (diff < 60 * 1000) {
    return '刚刚'
  }
  
  // 1小时内
  if (diff < 60 * 60 * 1000) {
    return `${Math.floor(diff / (60 * 1000))}分钟前`
  }
  
  // 今天
  if (date.toDateString() === now.toDateString()) {
    return `今天 ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`
  }
  
  // 昨天
  const yesterday = new Date(now)
  yesterday.setDate(yesterday.getDate() - 1)
  if (date.toDateString() === yesterday.toDateString()) {
    return `昨天 ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`
  }
  
  // 其他
  return `${date.getMonth() + 1}月${date.getDate()}日`
}
</script>

<style lang="scss" scoped>
.history-page {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: $uni-bg-color-grey;
  padding: 32rpx;
}

.filter-bar {
  display: flex;
  background: $uni-bg-color;
  border-radius: 16rpx;
  padding: 8rpx;
  margin-bottom: 24rpx;
  box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.04);
}

.filter-tab {
  flex: 1;
  height: 64rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 12rpx;
  transition: all 0.3s;
  
  &.active {
    background: $uni-color-primary;
    
    .tab-text {
      color: #ffffff;
      font-weight: 500;
    }
  }
}

.tab-text {
  font-size: 28rpx;
  color: $uni-text-color-secondary;
}

.stats-card {
  display: flex;
  background: $uni-bg-color;
  border-radius: 16rpx;
  padding: 32rpx;
  margin-bottom: 24rpx;
  box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.04);
}

.stat-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.stat-value {
  font-size: 40rpx;
  font-weight: bold;
  color: $uni-color-primary;
  margin-bottom: 8rpx;
}

.stat-label {
  font-size: 24rpx;
  color: $uni-text-color-secondary;
}

.records-list {
  flex: 1;
  height: 0;
  display: flex;
  flex-direction: column;
  gap: 32rpx;
  padding-bottom: 48rpx;
}

.record-card {
  background: $uni-bg-color;
  border-radius: 16rpx;
  padding: 24rpx;
  margin-bottom: 16rpx;
  box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.04);
  transition: all 0.3s;
  
  &:active {
    transform: scale(0.98);
  }
}

.record-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20rpx;
}

.result-badge {
  display: flex;
  align-items: center;
  gap: 8rpx;
  padding: 8rpx 16rpx;
  border-radius: 8rpx;
  
  &.WON {
    background: rgba(82, 196, 26, 0.1);
    
    .badge-text {
      color: $uni-color-primary;
    }
  }
  
  &.LOST {
    background: rgba(245, 34, 45, 0.1);
    
    .badge-text {
      color: $uni-color-error;
    }
  }
  
  &.ABANDONED {
    background: rgba(250, 173, 20, 0.1);
    
    .badge-text {
      color: $uni-color-warning;
    }
  }
}

.badge-icon {
  font-size: 28rpx;
}

.badge-text {
  font-size: 24rpx;
  font-weight: 500;
}

.time {
  font-size: 24rpx;
  color: $uni-text-color-tertiary;
}

.record-body {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

.info-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.label {
  font-size: 26rpx;
  color: $uni-text-color-secondary;
}

.value {
  font-size: 28rpx;
  font-weight: 500;
  color: $uni-text-color;
  
  &.cost {
    color: $uni-color-error;
  }
  
  &.reward {
    color: $uni-color-primary;
  }
}

.view-detail {
  margin-top: 16rpx;
  padding-top: 16rpx;
  border-top: 1rpx solid #f0f0f0;
  display: flex;
  justify-content: flex-end;
}

.detail-text {
  font-size: 26rpx;
  color: $uni-color-primary;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 120rpx 32rpx;
}

.empty-icon {
  font-size: 120rpx;
  margin-bottom: 24rpx;
  opacity: 0.3;
}

.empty-text {
  font-size: 28rpx;
  color: $uni-text-color-secondary;
  margin-bottom: 32rpx;
}

.empty-action {
  padding: 16rpx 48rpx;
  background: $uni-color-primary;
  border-radius: 48rpx;
}

.action-text {
  font-size: 28rpx;
  color: #ffffff;
}

.load-status {
  display: flex;
  justify-content: center;
  padding: 32rpx;
}

.status-text {
  font-size: 28rpx;
  color: $uni-color-primary;
}
</style>
