<template>
  <view class="leaderboard-page">
    <!-- 榜单切换 -->
    <view class="leaderboard-tabs">
      <view 
        :class="['tab-btn', { active: period === 'WEEK' }]"
        @click="switchPeriod('WEEK')"
      >
        本周榜
      </view>
      <view 
        :class="['tab-btn', { active: period === 'MONTH' }]"
        @click="switchPeriod('MONTH')"
      >
        本月榜
      </view>
    </view>

    <!-- 奖励说明 -->
    <view class="reward-rules-section">
      <text class="section-title">🏆 榜单奖励</text>
      <view class="reward-rule">
        <text class="rank-range">第1名:</text>
        <text class="reward-amount">50元现金</text>
      </view>
      <view class="reward-rule">
        <text class="rank-range">第2-3名:</text>
        <text class="reward-amount">20元现金</text>
      </view>
      <view class="reward-rule">
        <text class="rank-range">第4-10名:</text>
        <text class="reward-amount">10元现金</text>
      </view>
    </view>

    <!-- 排行榜列表 -->
    <scroll-view scroll-y class="leaderboard-list">
      <view 
        v-for="(item, index) in leaderboardData"
        :key="item.userId"
        :class="['rank-item', { top: index < 3 }]"
      >
        <view class="rank-number">
          <text v-if="index === 0" class="medal">🥇</text>
          <text v-else-if="index === 1" class="medal">🥈</text>
          <text v-else-if="index === 2" class="medal">🥉</text>
          <text v-else>{{ index + 1 }}</text>
        </view>
        
        <image :src="item.avatarUrl || '/static/default-avatar.png'" class="user-avatar" />
        
        <view class="user-info">
          <text class="nickname">{{ item.nickname }}</text>
        </view>
        
        <view class="invite-count">
          <text class="count-number">{{ item.inviteCount }}</text>
          <text class="count-unit">人</text>
        </view>
      </view>
      
      <view v-if="leaderboardData.length === 0 && !loading" class="empty-tip">
        暂无数据
      </view>
    </scroll-view>

    <!-- 我的排名 -->
    <view class="my-rank-section">
      <text class="my-rank-label">我的排名:</text>
      <text class="my-rank-value">
        {{ myRank > 0 ? `第${myRank}名` : '未上榜' }}
      </text>
      <text class="my-invite-count">邀请{{ myInviteCount }}人</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { onShareAppMessage } from '@dcloudio/uni-app'
import { shareApi, type LeaderboardItem } from '@/api'
import { showErrorToast, showLoadingToast, hideLoadingToast } from '@/utils/toast'
import { getShareConfig } from '@/utils/share-manager'

// 配置分享
onShareAppMessage(() => getShareConfig())

const period = ref<'WEEK' | 'MONTH'>('WEEK')
const leaderboardData = ref<LeaderboardItem[]>([])
const myRank = ref(0)
const myInviteCount = ref(0)
const loading = ref(false)

// 切换榜单周期
const switchPeriod = async (newPeriod: 'WEEK' | 'MONTH') => {
  period.value = newPeriod
  await loadLeaderboard()
}

// 加载排行榜数据
const loadLeaderboard = async () => {
  if (loading.value) return
  
  loading.value = true
  showLoadingToast('加载中...')
  
  try {
    const res = await shareApi.getLeaderboard({
      period: period.value,
      limit: 100
    })
    
    leaderboardData.value = res.list
    myRank.value = res.myRank
    myInviteCount.value = res.myInviteCount
    
  } catch (error: any) {
    showErrorToast(error.message || '加载失败')
  } finally {
    loading.value = false
    hideLoadingToast()
  }
}

onMounted(() => {
  loadLeaderboard()
})
</script>

<style lang="scss" scoped>
.leaderboard-page {
  min-height: 100vh;
  background-color: $uni-bg-color-grey;
  display: flex;
  flex-direction: column;
}

.leaderboard-tabs {
  display: flex;
  background-color: $uni-bg-color;
  padding: 16rpx 32rpx;
  gap: 16rpx;
  
  .tab-btn {
    flex: 1;
    text-align: center;
    padding: 20rpx;
    border-radius: 8rpx;
    font-size: 28rpx;
    color: $uni-text-color-secondary;
    background-color: $uni-bg-color-grey;
    
    &.active {
      background-color: $uni-color-primary;
      color: white;
      font-weight: bold;
    }
  }
}

.reward-rules-section {
  background-color: $uni-bg-color;
  padding: 32rpx;
  margin: 16rpx;
  border-radius: 16rpx;
  
  .section-title {
    display: block;
    font-size: 32rpx;
    font-weight: bold;
    color: $uni-text-color;
    margin-bottom: 16rpx;
  }
  
  .reward-rule {
    display: flex;
    justify-content: space-between;
    padding: 12rpx 0;
    
    .rank-range {
      font-size: 28rpx;
      color: $uni-text-color-secondary;
    }
    
    .reward-amount {
      font-size: 28rpx;
      font-weight: bold;
      color: $uni-color-primary;
    }
  }
}

.leaderboard-list {
  flex: 1;
  padding: 0 16rpx;
}

.rank-item {
  display: flex;
  align-items: center;
  background-color: $uni-bg-color;
  border-radius: 16rpx;
  padding: 24rpx;
  margin-bottom: 16rpx;
  
  &.top {
    background: linear-gradient(135deg, #FFF9E6 0%, #FFFFFF 100%);
  }
  
  .rank-number {
    width: 80rpx;
    text-align: center;
    font-size: 32rpx;
    font-weight: bold;
    color: $uni-text-color-secondary;
    
    .medal {
      font-size: 48rpx;
    }
  }
  
  .user-avatar {
    width: 80rpx;
    height: 80rpx;
    border-radius: 50%;
    margin: 0 16rpx;
  }
  
  .user-info {
    flex: 1;
    
    .nickname {
      font-size: 32rpx;
      color: $uni-text-color;
    }
  }
  
  .invite-count {
    text-align: right;
    
    .count-number {
      font-size: 36rpx;
      font-weight: bold;
      color: $uni-color-primary;
    }
    
    .count-unit {
      font-size: 24rpx;
      color: $uni-text-color-secondary;
      margin-left: 4rpx;
    }
  }
}

.empty-tip {
  text-align: center;
  padding: 64rpx;
  font-size: 28rpx;
  color: $uni-text-color-secondary;
}

.my-rank-section {
  background-color: $uni-bg-color;
  padding: 32rpx;
  text-align: center;
  border-top: 1rpx solid $uni-bg-color-grey;
  
  .my-rank-label {
    font-size: 28rpx;
    color: $uni-text-color-secondary;
    margin-right: 16rpx;
  }
  
  .my-rank-value {
    font-size: 36rpx;
    font-weight: bold;
    color: $uni-color-primary;
    margin-right: 16rpx;
  }
  
  .my-invite-count {
    font-size: 24rpx;
    color: $uni-text-color-secondary;
  }
}
</style>
