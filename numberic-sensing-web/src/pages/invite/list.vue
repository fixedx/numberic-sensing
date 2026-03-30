<template>
  <view class="invite-list-page">
    <!-- 统计头部 -->
    <view class="invite-summary">
      <view class="summary-item">
        <text class="summary-label">累计邀请</text>
        <text class="summary-value">{{ inviteData?.total || 0 }}人</text>
      </view>
      <view class="summary-item">
        <text class="summary-label">累计奖励</text>
        <text class="summary-value">
          {{ totalRewards.lotteryChances }}次机会 + {{ totalRewards.fragments }}碎片
        </text>
      </view>
    </view>

    <!-- 筛选标签 -->
    <view class="filter-tabs">
      <view 
        v-for="tab in filterTabs"
        :key="tab.value"
        :class="['tab-item', { active: activeTab === tab.value }]"
        @click="switchTab(tab.value)"
      >
        {{ tab.label }}
      </view>
    </view>

    <!-- 邀请列表 -->
    <scroll-view 
      scroll-y 
      class="invite-list"
      @scrolltolower="loadMore"
    >
      <view 
        v-for="item in inviteList"
        :key="item.id"
        class="invite-item"
      >
        <view class="user-info">
          <image :src="item.avatarUrl || '/static/default-avatar.png'" class="avatar" />
          <view class="user-details">
            <text class="nickname">{{ item.nickname || '新用户' }}</text>
            <text class="register-time">注册: {{ formatTime(item.createdAt) }}</text>
          </view>
        </view>
        
        <view class="reward-status">
          <view :class="['status-item', { completed: item.registerRewarded }]">
            <text class="status-icon">{{ item.registerRewarded ? '✅' : '⏳' }}</text>
            <text class="status-text">
              {{ item.registerRewarded ? `已注册 +${shareRewardConfig.friendRegister.inviterChances}次` : '注册中' }}
            </text>
          </view>
          
          <view :class="['status-item', { completed: item.firstGameRewarded }]">
            <text class="status-icon">{{ item.firstGameRewarded ? '✅' : '❌' }}</text>
            <text class="status-text">
              {{ item.firstGameRewarded ? `已游戏 +${shareRewardConfig.firstGame.inviterChances}次` : '未游戏' }}
            </text>
          </view>
          
          <view :class="['status-item', { completed: item.firstWithdrawRewarded }]">
            <text class="status-icon">{{ item.firstWithdrawRewarded ? '✅' : '❌' }}</text>
            <text class="status-text">
              {{ item.firstWithdrawRewarded ? `已提现 +${shareRewardConfig.firstWithdraw.inviterFragments}碎片` : '未提现' }}
            </text>
          </view>
        </view>
      </view>
      
      <view v-if="loading && !noMore" class="loading-more">加载中...</view>
      <view v-if="!loading && noMore" class="no-more">没有更多了</view>
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { onShareAppMessage } from '@dcloudio/uni-app'
import { shareApi, systemConfigApi, type InviteListResult, type InviteListItem } from '@/api'
import { showErrorToast } from '@/utils/toast'
import { getShareConfig } from '@/utils/share-manager'

// 配置分享
onShareAppMessage(() => getShareConfig())

const filterTabs: Array<{ label: string; value: 'ALL' | 'ACTIVE' | 'INACTIVE' }> = [
  { label: '全部', value: 'ALL' },
  { label: '已激活', value: 'ACTIVE' },
  { label: '未激活', value: 'INACTIVE' }
]

const activeTab = ref<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL')
const inviteList = ref<InviteListItem[]>([])
const inviteData = ref<InviteListResult>()
const totalRewards = reactive({
  lotteryChances: 0,
  fragments: 0
})
const currentPage = ref(1)
const loading = ref(false)
const noMore = ref(false)

// 邀请奖励配置
const shareRewardConfig = ref({
  friendRegister: {
    inviterChances: 5,
  },
  firstGame: {
    inviterChances: 2,
  },
  firstWithdraw: {
    inviterFragments: 50,
  },
})

// 格式化时间
const formatTime = (time: string) => {
  const date = new Date(time)
  return `${date.getMonth() + 1}-${date.getDate()} ${date.getHours()}:${String(date.getMinutes()).padStart(2, '0')}`
}

// 加载邀请奖励配置
const loadShareRewardConfig = async () => {
  try {
    const data = await systemConfigApi.getPublicConfig('share_reward')
    if (data) {
      shareRewardConfig.value = data
    }
  } catch (error) {
    console.error('加载邀请奖励配置失败:', error)
  }
}

// 加载邀请列表
const loadInviteList = async (loadMore = false) => {
  if (loading.value) return
  
  loading.value = true
  
  try {
    const res = await shareApi.getMyInvites({
      page: currentPage.value,
      pageSize: 20,
      status: activeTab.value === 'ALL' ? undefined : activeTab.value
    })
    
    if (loadMore) {
      inviteList.value = [...inviteList.value, ...res.data]
    } else {
      inviteList.value = res.data
    }
    
    inviteData.value = res
    totalRewards.lotteryChances = res.totalRewards.lotteryChances
    totalRewards.fragments = res.totalRewards.fragments
    noMore.value = inviteList.value.length >= res.total
    
  } catch (error: any) {
    showErrorToast(error.message || '加载失败')
  } finally {
    loading.value = false
  }
}

// 切换标签
const switchTab = (tab: 'ALL' | 'ACTIVE' | 'INACTIVE') => {
  activeTab.value = tab
  currentPage.value = 1
  loadInviteList(false)
}

// 加载更多
const loadMore = () => {
  if (loading.value || noMore.value) return
  currentPage.value++
  loadInviteList(true)
}

onMounted(() => {
  loadShareRewardConfig()
  loadInviteList()
})
</script>

<style lang="scss" scoped>
.invite-list-page {
  min-height: 100vh;
  background-color: $uni-bg-color-grey;
}

.invite-summary {
  background-color: $uni-bg-color;
  padding: 32rpx;
  display: flex;
  justify-content: space-around;
  
  .summary-item {
    text-align: center;
    
    .summary-label {
      display: block;
      font-size: 24rpx;
      color: $uni-text-color-secondary;
      margin-bottom: 8rpx;
    }
    
    .summary-value {
      display: block;
      font-size: 28rpx;
      font-weight: bold;
      color: $uni-color-primary;
    }
  }
}

.filter-tabs {
  display: flex;
  background-color: $uni-bg-color;
  padding: 16rpx 32rpx;
  gap: 16rpx;
  
  .tab-item {
    flex: 1;
    text-align: center;
    padding: 16rpx;
    border-radius: 8rpx;
    font-size: 28rpx;
    color: $uni-text-color-secondary;
    
    &.active {
      background-color: $uni-color-primary-lighter;
      color: $uni-color-primary;
      font-weight: bold;
    }
  }
}

.invite-list {
  height: calc(100vh - 280rpx);
  padding: 16rpx;
}

.invite-item {
  background-color: $uni-bg-color;
  border-radius: 16rpx;
  padding: 24rpx;
  margin-bottom: 16rpx;
  
  .user-info {
    display: flex;
    align-items: center;
    margin-bottom: 16rpx;
    
    .avatar {
      width: 80rpx;
      height: 80rpx;
      border-radius: 50%;
      margin-right: 16rpx;
    }
    
    .user-details {
      flex: 1;
      
      .nickname {
        display: block;
        font-size: 32rpx;
        font-weight: bold;
        color: $uni-text-color;
        margin-bottom: 8rpx;
      }
      
      .register-time {
        font-size: 24rpx;
        color: $uni-text-color-secondary;
      }
    }
  }
  
  .reward-status {
    display: flex;
    flex-direction: column;
    gap: 8rpx;
    
    .status-item {
      display: flex;
      align-items: center;
      padding: 8rpx 0;
      
      .status-icon {
        font-size: 24rpx;
        margin-right: 8rpx;
      }
      
      .status-text {
        font-size: 24rpx;
        color: $uni-text-color-secondary;
      }
      
      &.completed .status-text {
        color: $uni-color-success;
      }
    }
  }
}

.loading-more,
.no-more {
  text-align: center;
  padding: 32rpx;
  font-size: 24rpx;
  color: $uni-text-color-secondary;
}
</style>
