<template>
  <view class="records-page">
    <scroll-view
      class="scroll-container"
      scroll-y
      refresher-enabled
      :refresher-triggered="refreshing"
      @refresherrefresh="onRefresh"
      @scrolltolower="onScrollToLower"
    >

      <!-- 记录列表 -->
      <view class="records-list">
      <view
        v-for="record in records"
        :key="record.withdrawId"
        class="record-card"
      >
        <view class="record-header">
          <text class="record-amount">¥{{ record.amount.toFixed(2) }}</text>
          <view
            class="record-status"
            :class="{
              pending: record.status === 'PENDING',
              processing: record.status === 'PROCESSING',
              success: record.status === 'SUCCESS',
              failed: record.status === 'FAILED'
            }"
          >
            {{ getStatusText(record.status) }}
          </view>
        </view>

        <view class="record-info">
          <view class="info-row">
            <text class="label">提现方式</text>
            <text class="value">{{ getTypeText(record.withdrawType) }}</text>
          </view>
          <view class="info-row">
            <text class="label">申请时间</text>
            <text class="value">{{ formatDate(record.createdAt) }}</text>
          </view>
          <view v-if="record.completedAt" class="info-row">
            <text class="label">到账时间</text>
            <text class="value">{{ formatDate(record.completedAt) }}</text>
          </view>
          <view v-if="record.failureReason" class="info-row">
            <text class="label">失败原因</text>
            <text class="value error">{{ record.failureReason }}</text>
          </view>
        </view>
        
        <!-- 确认收款按钮 -->
        <button
          v-if="record.status === 'PROCESSING' && record.metadata?.package_info"
          class="confirm-btn"
          @tap="() => confirmReceive(record.metadata?.package_info || '')"
        >
          确认收款
        </button>
      </view>

      <!-- 加载中 -->
      <view v-if="loading && (!records || records.length === 0)" class="empty-state">
        <text class="empty-icon">⏳</text>
        <text class="empty-text">加载中...</text>
      </view>

      <!-- 空状态 -->
      <view v-else-if="!loading && (!records || records.length === 0)" class="empty-state">
        <text class="empty-icon">💰</text>
        <text class="empty-text">暂无提现记录</text>
        <view class="empty-action" @click="goToWithdraw">
          <text class="action-text">去提现</text>
        </view>
      </view>
    </view>

    <!-- 加载更多 -->
    <view v-if="records.length > 0 && hasMore && !loading" class="load-more">
      <text class="load-text">上拉加载更多</text>
    </view>
    
    <view v-if="records.length > 0 && loading" class="load-more">
      <text class="load-text">加载中...</text>
    </view>
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { onShareAppMessage } from '@dcloudio/uni-app'
import { withdrawApi, type WithdrawRecord } from '@/api'
import { showErrorToast, showSuccessToast } from '@/utils/toast'
import { getShareConfig } from '@/utils/share-manager'

// 配置分享
onShareAppMessage(() => getShareConfig())

const records = ref<WithdrawRecord[]>([])
const page = ref(1)
const pageSize = ref(20)
const total = ref(0)
const hasMore = ref(false)
const loading = ref(false)
const refreshing = ref(false)

onMounted(() => {
  loadRecords()
})

// 下拉刷新
const onRefresh = async () => {
  refreshing.value = true
  page.value = 1
  try {
    await loadRecords(true)
    showSuccessToast('刷新成功')
  } catch (error) {
    // 错误已在 loadRecords 中处理
  } finally {
    // 延迟一点再关闭刷新状态，让用户看到刷新动画
    setTimeout(() => {
      refreshing.value = false
    }, 500)
  }
}

// 滚动到底部
const onScrollToLower = () => {
  if (hasMore.value && !loading.value) {
    page.value++
    loadRecords()
  }
}

const loadRecords = async (isRefresh = false) => {
  if (loading.value) return
  
  try {
    loading.value = true
    const data = await withdrawApi.getWithdrawRecords(page.value, pageSize.value)
    
    // 确保数据有效
    if (!data || !data.data) {
      records.value = []
      total.value = 0
      hasMore.value = false
      return
    }
    
    if (isRefresh || page.value === 1) {
      records.value = data.data
    } else {
      records.value.push(...data.data)
    }
    
    total.value = data.total || 0
    hasMore.value = records.value.length < total.value
  } catch (error: any) {
    if (page.value === 1) {
      records.value = []  // 错误时重置为空数组
    }
    showErrorToast(error.message || '加载失败')
  } finally {
    loading.value = false
  }
}

const getStatusText = (status: string) => {
  const map: Record<string, string> = {
    PENDING: '待审核',
    PROCESSING: '处理中',
    SUCCESS: '已到账',
    FAILED: '失败',
  }
  return map[status] || status
}

const getTypeText = (type: string) => {
  const map: Record<string, string> = {
    WECHAT: '微信零钱',
    ALIPAY: '支付宝',
  }
  return map[type] || type
}

const formatDate = (dateStr: string) => {
  const date = new Date(dateStr)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hour = String(date.getHours()).padStart(2, '0')
  const minute = String(date.getMinutes()).padStart(2, '0')
  return `${year}-${month}-${day} ${hour}:${minute}`
}

const goToWithdraw = () => {
  uni.navigateTo({ url: '/pages/withdraw/index' })
}

// 确认收款
const confirmReceive = (packageInfo: string) => {
  console.log('调用 wx.requestMerchantTransfer')
  console.log('package:', packageInfo)
  
  // @ts-ignore
  if (typeof wx !== 'undefined' && wx.requestMerchantTransfer) {
    // @ts-ignore
    const accountInfo = wx.getAccountInfoSync()
    const appId = accountInfo.miniProgram.appId
    const mchId = import.meta.env.VITE_WECHAT_MCH_ID || '1720283035'
    console.log(import.meta.env.VITE_WECHAT_MCH_ID)
    console.log('mchId:', mchId)
    console.log('appId:', appId)
    
    // @ts-ignore
    wx.requestMerchantTransfer({
      mchId: mchId,         // 商户号（从环境变量读取）
      appId: appId,         // 小程序appId
      package: packageInfo, // package_info
      success: (res: any) => {
        console.log('requestMerchantTransfer success', res)
        uni.showToast({
          title: '确认成功',
          icon: 'success'
        })
        setTimeout(() => {
          page.value = 1
          loadRecords()
        }, 2000)
      },
      fail: (err: any) => {
        console.error('requestMerchantTransfer fail', err)
        
        let errorTitle = '确认失败'
        let errorDetail = ''
        
        if (err.errMsg?.includes('商户号')) {
          errorTitle = '商户号配置错误'
          errorDetail = '请联系客服处理'
        } else if (err.errMsg?.includes('permission')) {
          errorTitle = '权限不足'
          errorDetail = '请检查小程序配置'
        } else if (err.errMsg?.includes('invalid')) {
          errorTitle = '收款已过期'
          errorDetail = '该提现申请已超过24小时，请重新提现'
        } else if (err.errMsg?.includes('cancel')) {
          // 用户主动取消，不显示错误
          return
        } else {
          errorDetail = err.errMsg || '未知错误'
        }
        
        uni.showModal({
          title: errorTitle,
          content: errorDetail,
          showCancel: false
        })
      }
    })
  } else {
    uni.showModal({
      title: '功能不支持',
      content: '当前环境不支持该功能\n请确保微信版本为最新版本',
      showCancel: false
    })
  }
}
</script>

<style lang="scss" scoped>
.records-page {
  width: 100%;
  height: 100vh;
  background-color: $uni-bg-color-grey;
}

.scroll-container {
  width: 100%;
  height: 100%;
}

.page-header {
  background-color: $uni-bg-color;
  padding: 32rpx;
  border-bottom: 1rpx solid $uni-bg-color-grey;
}

.page-title {
  font-size: 36rpx;
  font-weight: bold;
  color: $uni-text-color;
}

// 记录列表
.records-list {
  padding: 32rpx;
}

.record-card {
  background-color: $uni-bg-color;
  padding: 32rpx;
  border-radius: 16rpx;
  margin-bottom: 24rpx;
}

.record-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24rpx;
  padding-bottom: 24rpx;
  border-bottom: 1rpx solid $uni-bg-color-grey;
}

.record-amount {
  font-size: 44rpx;
  font-weight: bold;
  color: $uni-text-color;
}

.record-status {
  padding: 8rpx 16rpx;
  border-radius: 8rpx;
  font-size: 24rpx;

  &.pending {
    background-color: $uni-color-warning;
    color: #ffffff;
  }

  &.processing {
    background-color: $uni-color-info;
    color: #ffffff;
  }

  &.success {
    background-color: $uni-color-success;
    color: #ffffff;
  }

  &.failed {
    background-color: $uni-color-error;
    color: #ffffff;
  }
}

.record-info {
  display: flex;
  flex-direction: column;
  gap: 12rpx;
}

.info-row {
  display: flex;
  justify-content: space-between;
  align-items: center;

  .label {
    font-size: 24rpx;
    color: $uni-text-color-secondary;
  }

  .value {
    font-size: 24rpx;
    color: $uni-text-color;

    &.error {
      color: $uni-color-error;
    }
  }
}

// 确认收款按钮
.confirm-btn {
  margin-top: 24rpx;
  width: 100%;
  height: 72rpx;
  background: linear-gradient(135deg, $uni-color-primary 0%, $uni-color-primary-light 100%);
  color: #ffffff;
  font-size: 28rpx;
  font-weight: bold;
  border-radius: 12rpx;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  
  &::after {
    border: none;
  }
}

// 空状态
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 120rpx 0;
}

.empty-icon {
  font-size: 120rpx;
  margin-bottom: 24rpx;
  opacity: 0.3;
}

.empty-text {
  font-size: 28rpx;
  color: $uni-text-color-tertiary;
  margin-bottom: 32rpx;
}

.empty-action {
  padding: 16rpx 48rpx;
  background-color: $uni-color-primary;
  border-radius: 48rpx;
}

.action-text {
  font-size: 28rpx;
  color: #ffffff;
}

// 加载更多
.load-more {
  padding: 32rpx;
  text-align: center;
}

.load-text {
  font-size: 28rpx;
  color: $uni-text-color-secondary;
}
</style>
