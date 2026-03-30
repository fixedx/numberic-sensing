<template>
  <view class="detail-page">
    <view v-if="loading" class="loading-state">
      <text class="loading-text">加载中...</text>
    </view>

    <view v-else-if="gameDetail" class="detail-content">
      <!-- 结果卡片 -->
      <view class="result-card" :class="gameDetail.status">
        <text class="result-icon">{{ getResultIcon(gameDetail.status) }}</text>
        <text class="result-text">{{ getResultText(gameDetail.status) }}</text>
        <view v-if="gameDetail.status === 'WON'" class="reward-info">
          <text class="reward-label">获得奖励</text>
          <text class="reward-value">+¥{{ gameDetail.rewardAmount.toFixed(2) }}</text>
        </view>
      </view>

      <!-- 游戏信息 -->
      <view class="info-section">
        <view class="section-title">
          <text class="title-text">游戏信息</text>
        </view>
        <view class="info-card">
          <view class="info-item">
            <text class="item-label">目标数字</text>
            <text class="item-value">{{ gameDetail.targetNumber || '?' }}</text>
          </view>
          <view class="info-item">
            <text class="item-label">数字范围</text>
            <text class="item-value">{{ gameDetail.rangeMin }} - {{ gameDetail.rangeMax }}</text>
          </view>
          <view class="info-item">
            <text class="item-label">最大尝试次数</text>
            <text class="item-value">{{ gameDetail.maxAttempts }} 次</text>
          </view>
          <view class="info-item">
            <text class="item-label">实际尝试次数</text>
            <text class="item-value">{{ gameDetail.currentAttempts }} 次</text>
          </view>
          <view class="info-item">
            <text class="item-label">开始时间</text>
            <text class="item-value">{{ formatFullTime(gameDetail.startedAt) }}</text>
          </view>
          <view v-if="gameDetail.endedAt" class="info-item">
            <text class="item-label">结束时间</text>
            <text class="item-value">{{ formatFullTime(gameDetail.endedAt) }}</text>
          </view>
        </view>
      </view>

      <!-- 猜测历史 -->
      <view class="history-section">
        <view class="section-title">
          <text class="title-text">猜测历史</text>
        </view>
        <view class="history-list">
          <view
            v-for="(guess, index) in gameDetail.guessHistory"
            :key="index"
            class="guess-item"
          >
            <view class="guess-header">
              <text class="guess-number">第 {{ guess.attemptNumber }} 次</text>
              <text v-if="guess.guessedAt" class="guess-time">{{ formatTime(guess.guessedAt) }}</text>
            </view>
            <view class="guess-body">
              <text class="guess-value">猜测: {{ guess.guessedNumber }}</text>
              <text class="guess-hint" :class="getHintClass(guess.hint)">
                {{ guess.hint }}
              </text>
            </view>
          </view>
        </view>
      </view>

      <!-- 底部按钮 -->
      <view class="bottom-actions">
        <view class="action-button" @click="goBack">
          <text class="button-text">返回</text>
        </view>
        <view class="action-button primary" @click="playAgain">
          <text class="button-text">再玩一局</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { onLoad, onShareAppMessage } from '@dcloudio/uni-app'
import { gameApi, type GameDetail } from '@/api'
import { showErrorToast } from '@/utils/toast'
import { getShareConfig } from '@/utils/share-manager'

// 配置分享
onShareAppMessage(() => getShareConfig())

const gameDetail = ref<GameDetail | null>(null)
const loading = ref(true)
const gameId = ref('')

onLoad((options) => {
  if (options?.id) {
    gameId.value = options.id
  }
})

onMounted(() => {
  if (gameId.value) {
    loadGameDetail()
  }
})

const loadGameDetail = async () => {
  try {
    loading.value = true
    const data = await gameApi.getGameDetail(gameId.value)
    gameDetail.value = data
  } catch (error: any) {
    showErrorToast(error.message || '加载失败')
  } finally {
    loading.value = false
  }
}

const getResultIcon = (status: string) => {
  const map: Record<string, string> = {
    WON: '🏆',
    LOST: '❌',
    ABANDONED: '⏸️',
    PLAYING: '🎮',
  }
  return map[status] || '❓'
}

const getResultText = (status: string) => {
  const map: Record<string, string> = {
    WON: '游戏胜利',
    LOST: '游戏失败',
    ABANDONED: '游戏放弃',
    PLAYING: '进行中',
  }
  return map[status] || '未知'
}

const getHintClass = (hint: string) => {
  if (hint.includes('太大')) return 'too-high'
  if (hint.includes('太小')) return 'too-low'
  if (hint.includes('正确')) return 'correct'
  return ''
}

const formatTime = (time: string) => {
  const date = new Date(time)
  return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}:${date.getSeconds().toString().padStart(2, '0')}`
}

const formatFullTime = (time: string) => {
  const date = new Date(time)
  return `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')} ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}:${date.getSeconds().toString().padStart(2, '0')}`
}

const goBack = () => {
  uni.navigateBack()
}

const playAgain = () => {
  uni.switchTab({
    url: '/pages/game/index'
  })
}
</script>

<style lang="scss" scoped>
.detail-page {
  min-height: 100vh;
  background: $uni-bg-color-grey;
}

.loading-state {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
}

.loading-text {
  font-size: 28rpx;
  color: $uni-text-color-secondary;
}

.detail-content {
  padding: 32rpx;
  padding-bottom: 140rpx;
}

.result-card {
  background: $uni-bg-color;
  border-radius: 24rpx;
  padding: 48rpx;
  margin-bottom: 32rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  box-shadow: 0 8rpx 24rpx rgba(0, 0, 0, 0.06);
  
  &.WON {
    background: linear-gradient(135deg, rgba(82, 196, 26, 0.1) 0%, $uni-bg-color 100%);
  }
  
  &.LOST {
    background: linear-gradient(135deg, rgba(245, 34, 45, 0.1) 0%, $uni-bg-color 100%);
  }
}

.result-icon {
  font-size: 120rpx;
  margin-bottom: 24rpx;
}

.result-text {
  font-size: 40rpx;
  font-weight: bold;
  color: $uni-text-color;
  margin-bottom: 16rpx;
}

.reward-info {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-top: 16rpx;
}

.reward-label {
  font-size: 24rpx;
  color: $uni-text-color-secondary;
  margin-bottom: 8rpx;
}

.reward-value {
  font-size: 48rpx;
  font-weight: bold;
  color: $uni-color-primary;
}

.info-section,
.history-section {
  margin-bottom: 32rpx;
}

.section-title {
  margin-bottom: 16rpx;
}

.title-text {
  font-size: 32rpx;
  font-weight: bold;
  color: $uni-text-color;
}

.info-card {
  background: $uni-bg-color;
  border-radius: 16rpx;
  padding: 24rpx;
  box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.04);
}

.info-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16rpx 0;
  border-bottom: 1rpx solid #f0f0f0;
  
  &:last-child {
    border-bottom: none;
    padding-bottom: 0;
  }
  
  &:first-child {
    padding-top: 0;
  }
}

.item-label {
  font-size: 28rpx;
  color: $uni-text-color-secondary;
}

.item-value {
  font-size: 28rpx;
  font-weight: 500;
  color: $uni-text-color;
}

.history-list {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

.guess-item {
  background: $uni-bg-color;
  border-radius: 16rpx;
  padding: 24rpx;
  box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.04);
}

.guess-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12rpx;
}

.guess-number {
  font-size: 26rpx;
  font-weight: 500;
  color: $uni-text-color;
}

.guess-time {
  font-size: 24rpx;
  color: $uni-text-color-tertiary;
}

.guess-body {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.guess-value {
  font-size: 32rpx;
  font-weight: bold;
  color: $uni-text-color;
}

.guess-hint {
  padding: 8rpx 16rpx;
  border-radius: 8rpx;
  font-size: 24rpx;
  font-weight: 500;
  
  &.too-high {
    background: rgba(245, 34, 45, 0.1);
    color: $uni-color-error;
  }
  
  &.too-low {
    background: rgba(24, 144, 255, 0.1);
    color: $uni-color-info;
  }
  
  &.correct {
    background: rgba(82, 196, 26, 0.1);
    color: $uni-color-primary;
  }
}

.bottom-actions {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  display: flex;
  gap: 16rpx;
  padding: 24rpx 32rpx;
  background: $uni-bg-color;
  box-shadow: 0 -4rpx 16rpx rgba(0, 0, 0, 0.04);
  z-index: 10;
}

.action-button {
  flex: 1;
  height: 88rpx;
  border-radius: 44rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  background: $uni-bg-color-grey;
  
  &.primary {
    background: linear-gradient(135deg, $uni-color-primary 0%, $uni-color-primary-dark 100%);
    box-shadow: 0 8rpx 24rpx rgba(82, 196, 26, 0.3);
    
    .button-text {
      color: #ffffff;
    }
  }
}

.button-text {
  font-size: 32rpx;
  font-weight: 500;
  color: $uni-text-color-secondary;
}
</style>
