<template>
  <view class="withdraw-page">
    <view class="page-header">
      <text class="page-title">申请提现</text>
    </view>

    <!-- 余额信息 -->
    <view class="balance-info">
      <view class="info-item">
        <text class="label">可提现余额</text>
        <text class="value primary">¥{{ balance.toFixed(2) }}</text>
      </view>
      <view class="info-item">
        <text class="label">今日已提现</text>
        <text class="value">¥{{ todayWithdraw.toFixed(2) }}</text>
      </view>
      <view class="info-item">
        <text class="label">今日剩余额度</text>
        <text class="value">¥{{ (dailyWithdrawLimit - todayWithdraw).toFixed(2) }}</text>
      </view>
    </view>

    <!-- 金额输入 -->
    <view class="amount-section">
      <text class="section-title">提现金额</text>
      <view class="amount-input">
        <text class="currency-symbol">¥</text>
        <input
          v-model.number="amount"
          type="digit"
          class="input-field"
          :placeholder="`请输入金额(${minWithdrawAmount}-${maxWithdrawAmount}元)`"
        />
      </view>
      <view class="quick-amounts">
        <view
          v-for="amt in [20, 60, 100]"
          :key="amt"
          class="quick-btn"
          @click="amount = amt"
        >
          {{ amt }}元
        </view>
        <view class="quick-btn" @click="amount = Math.floor(balance)">
          全部
        </view>
      </view>
    </view>

    <!-- 提现方式 -->
    <view class="method-section">
      <text class="section-title">提现方式</text>
      <view class="method-item selected">
        <text class="method-icon">💰</text>
        <text class="method-name">微信零钱</text>
        <text class="method-badge">仅支持</text>
      </view>
    </view>

    <!-- 到账信息 -->
    <view class="arrival-info">
      <view class="info-row">
        <text class="label">实际到账</text>
        <text class="value highlight">¥{{ (amount || 0).toFixed(2) }}</text>
      </view>
      <view class="info-row">
        <text class="label">手续费</text>
        <text class="value">¥0.00</text>
      </view>
    </view>

    <!-- 提示说明 -->
    <view class="tips-section">
      <text class="tips-title">⚠️ 提现说明:</text>
      <text class="tips-item">1. 单次提现{{ minWithdrawAmount }}-{{ maxWithdrawAmount }}元</text>
      <text class="tips-item">2. 每日最多提现{{ dailyWithdrawLimit }}元</text>
      <text class="tips-item">3. 需在微信中确认收款，确认后即时到账</text>
      <text class="tips-item">4. 无手续费，24小时内确认有效</text>
    </view>

    <!-- 提交按钮 -->
    <view class="action-btn" :class="{ disabled: !canWithdraw }" @click="submitWithdraw">
      <text class="btn-text">确认提现</text>
    </view>

    <!-- 查看记录 -->
    <view class="records-link" @click="goToRecords">
      <text class="link-text">查看提现记录 ›</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { onShow, onShareAppMessage } from '@dcloudio/uni-app'
import { withdrawApi, gameApi, systemConfigApi } from '@/api'
import { showSuccessToast, showErrorToast, showLoadingToast, hideLoadingToast } from '@/utils/toast'
import { getShareConfig } from '@/utils/share-manager'

// 配置分享
onShareAppMessage(() => getShareConfig())

const balance = ref(0)
const todayWithdraw = ref(0)
const amount = ref<number>(0)
const withdrawType = ref('WECHAT')

// 系统配置
const minWithdrawAmount = ref(10)
const maxWithdrawAmount = ref(100)
const dailyWithdrawLimit = ref(100)

const canWithdraw = computed(() => {
  return amount.value >= minWithdrawAmount.value && 
         amount.value <= maxWithdrawAmount.value && 
         amount.value <= balance.value && 
         todayWithdraw.value + amount.value <= dailyWithdrawLimit.value
})

onMounted(() => {
  loadData()
})

// 页面显示时重新加载数据
onShow(() => {
  loadData()
})

const loadData = async () => {
  await Promise.all([
    loadBalance(),
    loadTodayWithdraw(),
    loadSystemConfig(),
  ])
}

const loadBalance = async () => {
  try {
    const data = await gameApi.getUserAssets()
    balance.value = data.balance.balance
  } catch (error: any) {
    showErrorToast(error.message || '加载余额失败')
  }
}

const loadTodayWithdraw = async () => {
  try {
    const data = await withdrawApi.getTodayWithdrawAmount()
    todayWithdraw.value = data.amount
  } catch (error: any) {
    showErrorToast(error.message || '加载数据失败')
  }
}

const loadSystemConfig = async () => {
  try {
    const configValue = await systemConfigApi.getPublicConfig('withdraw_config')
    if (configValue) {
      minWithdrawAmount.value = configValue.minAmount || 10
      maxWithdrawAmount.value = configValue.maxAmount || 100
      dailyWithdrawLimit.value = configValue.dailyAmountLimit || 100
    }
  } catch (error: any) {
    console.error('加载系统配置失败', error)
    // 使用默认值，不显示错误提示
  }
}

const submitWithdraw = async () => {
  if (!canWithdraw.value) {
    if (amount.value < minWithdrawAmount.value) {
      showErrorToast(`提现金额不能少于${minWithdrawAmount.value}元`)
    } else if (amount.value > maxWithdrawAmount.value) {
      showErrorToast(`单次提现不能超过${maxWithdrawAmount.value}元`)
    } else if (amount.value > balance.value) {
      showErrorToast('余额不足')
    } else if (todayWithdraw.value + amount.value > dailyWithdrawLimit.value) {
      showErrorToast('今日提现额度不足')
    }
    return
  }

  try {
    showLoadingToast('提交中...')
    const result = await withdrawApi.createWithdraw({
      amount: amount.value,
      withdrawType: withdrawType.value,
    })
    hideLoadingToast()

    // 检查是否需要用户确认收款
    if (result.packageInfo) {
      // 新版微信支付：需要用户在微信中确认收款
      // package_info 需要通过微信小程序的按钮组件来调起
      showSuccessToast('提现申请已提交')
      
      // 由于微信新版转账API要求用户主动确认收款，
      // 我们将package_info存储在提现记录中，
      // 用户可以在提现记录页面查看并确认收款
      
      // 直接跳转到记录页面
      setTimeout(() => {
        uni.navigateTo({ url: '/pages/withdraw/records' })
      }, 1500)
      
      // TODO: 在提现记录页面添加"确认收款"按钮，使用 <button open-type="openReceiveMoney" :data-package="packageInfo">
      // 参考文档: https://pay.weixin.qq.com/doc/v3/merchant/4012711988
    } else {
      // 旧版或免密场景：直接成功
      showSuccessToast(result.message || '提现成功')
      // 延迟跳转到记录页面
      setTimeout(() => {
        uni.navigateTo({ url: '/pages/withdraw/records' })
      }, 1500)
    }
  } catch (error: any) {
    hideLoadingToast()
    showErrorToast(error.message || '提现失败')
  }
}

const goToRecords = () => {
  uni.navigateTo({ url: '/pages/withdraw/records' })
}
</script>

<style lang="scss" scoped>
.withdraw-page {
  min-height: 100vh;
  background-color: $uni-bg-color-grey;
  padding: 32rpx;
}

.page-header {
  margin-bottom: 32rpx;
}

.page-title {
  font-size: 36rpx;
  font-weight: bold;
  color: $uni-text-color;
}

// 余额信息
.balance-info {
  background-color: $uni-bg-color;
  padding: 32rpx;
  border-radius: 16rpx;
  margin-bottom: 32rpx;
}

.info-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16rpx 0;
  border-bottom: 1rpx solid $uni-bg-color-grey;

  &:last-child {
    border-bottom: none;
  }

  .label {
    font-size: 28rpx;
    color: $uni-text-color-secondary;
  }

  .value {
    font-size: 28rpx;
    color: $uni-text-color;

    &.primary {
      font-size: 36rpx;
      font-weight: bold;
      color: $uni-color-primary;
    }
  }
}

// 金额输入
.amount-section,
.method-section {
  background-color: $uni-bg-color;
  padding: 32rpx;
  border-radius: 16rpx;
  margin-bottom: 32rpx;
}

.section-title {
  font-size: 28rpx;
  font-weight: bold;
  color: $uni-text-color;
  display: block;
  margin-bottom: 24rpx;
}

.amount-input {
  display: flex;
  align-items: center;
  padding: 24rpx 32rpx;
  background-color: $uni-bg-color-grey;
  border-radius: 12rpx;
  margin-bottom: 24rpx;
}

.currency-symbol {
  font-size: 44rpx;
  font-weight: bold;
  color: $uni-text-color;
  margin-right: 16rpx;
}

.input-field {
  flex: 1;
  font-size: 44rpx;
  font-weight: bold;
  color: $uni-text-color;
}

.quick-amounts {
  display: flex;
  gap: 16rpx;
}

.quick-btn {
  flex: 1;
  padding: 16rpx;
  text-align: center;
  font-size: 28rpx;
  color: $uni-text-color;
  background-color: $uni-bg-color-grey;
  border-radius: 8rpx;
}

// 提现方式
.method-item {
  display: flex;
  align-items: center;
  padding: 24rpx 32rpx;
  background-color: $uni-bg-color-grey;
  border-radius: 12rpx;

  &.selected {
    background-color: $uni-color-primary-lighter;
  }

  .method-icon {
    font-size: 40rpx;
    margin-right: 16rpx;
  }

  .method-name {
    flex: 1;
    font-size: 28rpx;
    color: $uni-text-color;
  }

  .method-badge {
    padding: 4rpx 12rpx;
    background-color: $uni-color-primary;
    color: #ffffff;
    font-size: 20rpx;
    border-radius: 8rpx;
  }
}

// 到账信息
.arrival-info {
  background-color: $uni-color-primary-lighter;
  padding: 24rpx 32rpx;
  border-radius: 16rpx;
  margin-bottom: 32rpx;
}

.info-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8rpx 0;

  .label {
    font-size: 28rpx;
    color: $uni-text-color-secondary;
  }

  .value {
    font-size: 28rpx;
    color: $uni-text-color;

    &.highlight {
      font-size: 36rpx;
      font-weight: bold;
      color: $uni-color-primary;
    }
  }
}

// 提示说明
.tips-section {
  padding: 24rpx 32rpx;
  background-color: $uni-bg-color;
  border-radius: 16rpx;
  margin-bottom: 32rpx;
}

.tips-title {
  font-size: 28rpx;
  font-weight: bold;
  color: $uni-text-color;
  display: block;
  margin-bottom: 16rpx;
}

.tips-item {
  font-size: 24rpx;
  color: $uni-text-color-secondary;
  display: block;
  margin-bottom: 8rpx;
  padding-left: 20rpx;

  &:last-child {
    margin-bottom: 0;
  }
}

// 按钮
.action-btn {
  background-color: $uni-color-primary;
  padding: 28rpx;
  border-radius: 16rpx;
  text-align: center;
  margin-bottom: 24rpx;

  &.disabled {
    background-color: #999999;
    opacity: 0.8;

    .btn-text {
      color: #ffffff;
    }
  }
}

.btn-text {
  font-size: 32rpx;
  font-weight: bold;
  color: #ffffff;
}

// 记录链接
.records-link {
  text-align: center;
  padding: 24rpx 0;
}

.link-text {
  font-size: 28rpx;
  color: $uni-color-primary;
}
</style>
