<template>
  <view class="review-game-page">
    <view class="game-container">
      <!-- 标题 -->
      <view class="game-header">
        <text class="game-title">🎮 猜数字游戏</text>
        <text class="game-desc">猜测系统随机生成的数字</text>
      </view>

      <!-- 范围设置 -->
      <view class="setting-section">
        <text class="section-title">选择数字范围</text>
        <view class="range-display">
          <text class="range-text">1 ~ {{ rangeMax }}</text>
        </view>
        <slider
          :value="rangeMax"
          :min="10"
          :max="100"
          :step="10"
          :show-value="false"
          @change="onRangeChange"
          activeColor="#52c41a"
        />
        <view class="range-labels">
          <text>1</text>
          <text>100</text>
        </view>
      </view>

      <!-- 输入区域 -->
      <view class="input-section">
        <text class="input-label">请输入您的猜测</text>
        <view class="input-wrapper">
          <input
            v-model.number="guessNumber"
            type="number"
            class="number-input"
            :placeholder="`1 - ${rangeMax}`"
            placeholder-class="input-placeholder"
          />
        </view>
      </view>

      <!-- 提交按钮 -->
      <view 
        class="submit-btn"
        :class="{ disabled: !canSubmit }"
        @click="submitGuess"
      >
        <text class="btn-text">确认提交</text>
      </view>

      <!-- 重新开始按钮 -->
      <view class="reset-btn" @click="resetGame">
        <text class="btn-text">重新开始</text>
      </view>

      <!-- 猜测记录 -->
      <view v-if="guessHistory.length > 0" class="history-section">
        <text class="history-title">猜测记录</text>
        <view class="history-list">
          <view
            v-for="(item, index) in guessHistory"
            :key="index"
            class="history-item"
          >
            <text class="history-number">{{ item.number }}</text>
            <text class="history-hint" :class="item.hintClass">{{ item.hint }}</text>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { onShareAppMessage } from '@dcloudio/uni-app'
import { getShareConfig } from '@/utils/share-manager'

// 配置分享
onShareAppMessage(() => getShareConfig())

interface GuessRecord {
  number: number
  hint: string
  hintClass: string
}

// 游戏参数
const rangeMax = ref(50)
const targetNumber = ref<number | null>(null)
const guessNumber = ref<number | null>(null)
const guessHistory = ref<GuessRecord[]>([])

// 是否可以提交
const canSubmit = computed(() => {
  return guessNumber.value !== null && 
         guessNumber.value >= 1 && 
         guessNumber.value <= rangeMax.value
})

// 范围改变
const onRangeChange = (e: any) => {
  rangeMax.value = e.detail.value
  // 如果已经开始游戏，重新生成目标数字
  if (targetNumber.value) {
    generateTarget()
  }
}

// 生成目标数字
const generateTarget = () => {
  targetNumber.value = Math.floor(Math.random() * rangeMax.value) + 1
}

// 提交猜测
const submitGuess = () => {
  if (!canSubmit.value) {
    uni.showToast({
      title: '请输入有效数字',
      icon: 'none'
    })
    return
  }

  // 如果还没有目标数字，先生成
  if (!targetNumber.value) {
    generateTarget()
  }

  const guess = guessNumber.value!
  const target = targetNumber.value!

  let hint = ''
  let hintClass = ''
  let title = ''

  if (guess === target) {
    hint = '✅ 恭喜猜中！'
    hintClass = 'hint-correct'
    title = '🎉 恭喜！'
    
    // 显示成功提示
    uni.showModal({
      title: title,
      content: `答案是 ${target}，您猜对了！\n总共猜了 ${guessHistory.value.length + 1} 次`,
      showCancel: false,
      confirmText: '再来一局',
      success: () => {
        setTimeout(() => {
          resetGame()
        }, 500)
      }
    })
  } else if (guess > target) {
    hint = '❌ 猜大了'
    hintClass = 'hint-high'
    title = '提示'
    
    // 显示大了的提示
    uni.showModal({
      title: title,
      content: `数字 ${guess} 大了，请继续猜测`,
      showCancel: false,
      confirmText: '继续'
    })
  } else {
    hint = '❌ 猜小了'
    hintClass = 'hint-low'
    title = '提示'
    
    // 显示小了的提示
    uni.showModal({
      title: title,
      content: `数字 ${guess} 小了，请继续猜测`,
      showCancel: false,
      confirmText: '继续'
    })
  }

  // 添加到历史记录
  guessHistory.value.push({
    number: guess,
    hint,
    hintClass
  })

  // 清空输入框
  guessNumber.value = null
}

// 重新开始
const resetGame = () => {
  targetNumber.value = null
  guessNumber.value = null
  guessHistory.value = []
}
</script>

<style lang="scss" scoped>
.review-game-page {
  min-height: 100vh;
  background: linear-gradient(135deg, $uni-color-primary-lighter 0%, #ffffff 100%);
  padding: 32rpx;
}

.game-container {
  max-width: 750rpx;
  margin: 0 auto;
}

.game-header {
  text-align: center;
  margin-bottom: 48rpx;
}

.game-title {
  font-size: 48rpx;
  font-weight: bold;
  color: $uni-text-color;
  display: block;
  margin-bottom: 16rpx;
}

.game-desc {
  font-size: 28rpx;
  color: $uni-text-color-secondary;
  display: block;
}

.setting-section {
  background-color: $uni-bg-color;
  border-radius: 16rpx;
  padding: 32rpx;
  margin-bottom: 24rpx;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.05);
}

.section-title {
  font-size: 28rpx;
  font-weight: 500;
  color: $uni-text-color;
  display: block;
  margin-bottom: 24rpx;
}

.range-display {
  text-align: center;
  margin-bottom: 24rpx;
}

.range-text {
  font-size: 56rpx;
  font-weight: bold;
  color: $uni-color-primary;
}

.range-labels {
  display: flex;
  justify-content: space-between;
  margin-top: 8rpx;
  
  text {
    font-size: 24rpx;
    color: $uni-text-color-tertiary;
  }
}

.target-hint {
  background-color: rgba(82, 196, 26, 0.1);
  padding: 16rpx;
  border-radius: 8rpx;
  margin-bottom: 24rpx;
  text-align: center;
}

.hint-text {
  font-size: 24rpx;
  color: $uni-color-primary;
}

.input-section {
  background-color: $uni-bg-color;
  border-radius: 16rpx;
  padding: 32rpx;
  margin-bottom: 24rpx;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.05);
}

.input-label {
  font-size: 28rpx;
  font-weight: 500;
  color: $uni-text-color;
  display: block;
  margin-bottom: 16rpx;
}

.input-wrapper {
  position: relative;
}

.number-input {
  width: 100%;
  height: 120rpx;
  line-height: 120rpx;
  padding: 0 24rpx;
  font-size: 48rpx;
  font-weight: bold;
  text-align: center;
  color: $uni-text-color;
  background-color: $uni-bg-color-grey;
  border-radius: 12rpx;
  border: 2rpx solid transparent;
  transition: all 0.3s;
  
  &:focus {
    border-color: $uni-color-primary;
    background-color: #ffffff;
  }
}

.input-placeholder {
  color: $uni-text-color-tertiary;
  font-size: 32rpx;
}

.submit-btn {
  width: 100%;
  height: 96rpx;
  background: linear-gradient(135deg, $uni-color-primary 0%, $uni-color-primary-dark 100%);
  border-radius: 48rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 16rpx;
  box-shadow: 0 4rpx 16rpx rgba(82, 196, 26, 0.3);
  transition: all 0.3s;

  &.disabled {
    opacity: 0.5;
    box-shadow: none;
  }

  &:active:not(.disabled) {
    transform: scale(0.98);
  }
}

.reset-btn {
  width: 100%;
  height: 96rpx;
  background-color: $uni-bg-color;
  border-radius: 48rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 24rpx;
  border: 2rpx solid $uni-border-color;

  &:active {
    background-color: $uni-bg-color-grey;
  }
}

.btn-text {
  font-size: 32rpx;
  font-weight: 500;
  color: $uni-text-color-inverse;
  
  .reset-btn & {
    color: $uni-text-color;
  }
}

.history-section {
  background-color: $uni-bg-color;
  border-radius: 16rpx;
  padding: 32rpx;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.05);
}

.history-title {
  font-size: 28rpx;
  font-weight: 500;
  color: $uni-text-color;
  display: block;
  margin-bottom: 24rpx;
}

.history-list {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

.history-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 24rpx;
  background-color: $uni-bg-color-grey;
  border-radius: 12rpx;
}

.history-number {
  font-size: 36rpx;
  font-weight: bold;
  color: $uni-text-color;
}

.history-hint {
  font-size: 28rpx;
  font-weight: 500;
  
  &.hint-high {
    color: $uni-color-error;
  }
  
  &.hint-low {
    color: $uni-color-warning;
  }
  
  &.hint-correct {
    color: $uni-color-success;
  }
}
</style>
