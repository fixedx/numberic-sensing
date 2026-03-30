<template>
  <view class="mine-page">
    <!-- 加载中占位 -->
    <view v-if="!dataLoaded" class="loading-placeholder">
      <text class="loading-text">加载中...</text>
    </view>

    <!-- 主要内容：数据加载完成后显示 -->
    <block v-else>
    <!-- 用户信息卡片 -->
    <view class="profile-header">
      <!-- 用户信息 -->
      <view class="user-info" @click="goToEditProfile">
        <AsyncImage :url="userInfo.avatarUrl || '/static/default-avatar.png'" mode="aspectFill" :width="120" :height="120" custom-class="avatar" />
        <text class="nickname">{{ userInfo.nickname || '点击设置昵称' }}</text>
      </view>
      
      <!-- 邀请按钮 -->
      <view class="invite-btn" @click="goToInvite">
        <text class="invite-icon">👥️</text>
        <text class="invite-text">邀请好友</text>
      </view>
    </view>

    <!-- 资产卡片 -->
    <view class="assets-section">
      <view class="asset-card balance-card">
        <view class="balance-header">
          <view class="balance-left">
            <text class="asset-label">我的余额</text>
            <text class="asset-amount">¥{{ userAssets.balance.balance.toFixed(2) }}</text>
            <view class="asset-stats">
              <text class="stat-text">累计收入: ¥{{ userAssets.balance.totalIncome.toFixed(2) }}</text>
            </view>
          </view>
          <view class="balance-right">
            <view class="withdraw-btn" @click="goToWithdraw">
              <text class="withdraw-text">立即提现</text>
            </view>
          </view>
        </view>
        <view class="balance-footer">
          <view class="records-link" @click="goToWithdrawRecords">
            <text class="records-text">提现记录 ›</text>
          </view>
        </view>
      </view>

      <view class="asset-row">
        <view class="asset-card fragment-card">
          <text class="asset-label">我的碎片</text>
          <text class="asset-amount">{{ userAssets.fragments.fragments }} 💎</text>
        </view>

        <view class="asset-card chance-card">
          <text class="asset-label">剩余机会</text>
          <text class="asset-amount">{{ userAssets.lotteryChances.chances }} 🎟️</text>
        </view>
      </view>
    </view>

    <!-- 游戏统计 -->
    <view class="stats-section" @click="goToGameHistory">
      <view class="section-header">
        <text class="section-title">游戏统计</text>
      </view>
      <view class="stats-grid">
        <view class="stat-item">
          <text class="stat-value">{{ gameStats.totalGames }}</text>
          <text class="stat-label">总局数</text>
        </view>
        <view class="stat-item">
          <text class="stat-value">{{ gameStats.winCount }}</text>
          <text class="stat-label">胜利</text>
        </view>
        <view class="stat-item">
          <text class="stat-value">{{ gameStats.loseCount }}</text>
          <text class="stat-label">失败</text>
        </view>
        <view class="stat-item">
          <text class="stat-value">{{ gameStats.winRate }}%</text>
          <text class="stat-label">胜率</text>
        </view>
      </view>
    </view>

    <!-- 福利中心 -->
    <view class="welfare-section">
      <view class="section-header">
        <text class="section-title">福利中心</text>
      </view>

      <!-- 每日签到 -->
      <view class="welfare-card sign-in-card">
        <view class="card-header">
          <view class="card-title-row">
            <text class="card-icon">📅</text>
            <text class="card-title">每日签到</text>
          </view>
          <text class="sign-days">已连续 {{ signInStatus.consecutiveDays }} 天</text>
        </view>

        <view class="sign-calendar">
          <view
            v-for="day in 7"
            :key="day"
            class="calendar-day"
            :class="{
              signed: day <= signInStatus.consecutiveDays % 7 || (signInStatus.consecutiveDays >= 7 && signInStatus.consecutiveDays % 7 === 0)
            }"
          >
            <text class="day-text">{{ day }}</text>
          </view>
        </view>

        <view class="rewards-info">
          <text class="reward-text">今日奖励：{{ todayRewardText }}</text>
        </view>

        <view
          class="welfare-btn"
          :class="{ disabled: signInStatus.hasSigned }"
          @click="handleSignIn"
        >
          <text class="btn-text">{{ signInStatus.hasSigned ? '今日已签到' : '立即签到' }}</text>
        </view>
      </view>

      <!-- 广告激励（只在广告模式下显示） -->
      <view v-if="showAdCard" class="welfare-card ad-card">
        <view class="card-header">
          <view class="card-title-row">
            <text class="card-icon">📺</text>
            <text class="card-title">广告激励</text>
          </view>
          <text class="ad-count">今日已观看 {{ adStatus.watchCount }} 次</text>
        </view>

        <view class="rewards-info">
          <text class="reward-text">单次奖励：碎片 +{{ adRewardConfig.fragmentsPerAd }}、机会 +{{ adRewardConfig.chancesPerAd }}</text>
          <text class="bonus-text">无次数限制，多看多得</text>
        </view>

        <view
          class="welfare-btn"
          @click="handleWatchAd"
        >
          <text class="btn-text">观看视频广告</text>
        </view>
      </view>

      <!-- 碎片兑换 -->
      <view class="welfare-card exchange-card">
        <view class="card-header">
          <view class="card-title-row">
            <text class="card-icon">💎</text>
            <text class="card-title">碎片兑换</text>
          </view>
          <text class="fragment-count">{{ userAssets.fragments.fragments }} 💎</text>
        </view>

        <view class="exchange-desc">
          <text class="desc-text">{{ fragmentExchangeConfig.toChances.fragmentCost }}碎片 = {{ fragmentExchangeConfig.toChances.chances }}次抽奖机会</text>
        </view>

        <!-- 快速兑换按钮组 -->
        <view class="exchange-quick-buttons">
          <view 
            v-for="count in [1, 5, 10]" 
            :key="count"
            class="quick-btn"
            :class="{ disabled: userAssets.fragments.fragments < count * fragmentExchangeConfig.toChances.fragmentCost }"
            @click="quickExchange(count)"
          >
            <text class="btn-count">{{ count }}次</text>
            <text class="btn-cost">{{ count * fragmentExchangeConfig.toChances.fragmentCost }}💎</text>
          </view>
        </view>

        <!-- 自定义兑换 -->
        <view class="custom-exchange">
          <view class="custom-input-wrapper">
            <text class="input-prefix">兑换</text>
            <input
              v-model.number="chanceCount"
              type="number"
              class="custom-input"
              placeholder="输入次数"
            />
            <text class="input-suffix">次</text>
          </view>
          <view
            class="custom-exchange-btn"
            :class="{ disabled: !chanceCount || chanceCount < 1 || userAssets.fragments.fragments < chanceCount * fragmentExchangeConfig.toChances.fragmentCost }"
            @click="handleExchangeChance"
          >
            <text class="btn-text">立即兑换</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 功能列表 -->
    <view class="function-section">
      <view
        v-for="item in filteredFunctionItems"
        :key="item.id"
        class="function-item"
        @click="handleFunction(item)"
      >
        <text class="function-icon">{{ item.icon }}</text>
        <text class="function-name">{{ item.name }}</text>
        <view v-if="item.badge" class="function-badge">{{ item.badge }}</view>
        <text class="function-arrow">›</text>
      </view>
    </view>
    </block>
  </view>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { onShow, onShareAppMessage } from '@dcloudio/uni-app'
import { gameApi, welfareApi, authApi, systemConfigApi, shareApi, type UserAssets, type GameStats, type SignInStatus, type AdWatchStatus, type SignInRewardItem } from '@/api'
import { showSuccessToast, showErrorToast, showLoadingToast, hideLoadingToast } from '@/utils/toast'
import { adManager } from '@/utils/ad-manager'
import { getShareConfig, cacheShareCode } from '@/utils/share-manager'
import AsyncImage from '@/components/AsyncImage/index.vue'

// 配置分享
onShareAppMessage(() => getShareConfig())

// 数据加载状态
const dataLoaded = ref(false)

// 用户信息
const userInfo = ref({
  id: '',
  avatarUrl: '',
  nickname: '',
  isAdmin: false,
})

// 系统配置（动态加载）
const fragmentExchangeConfig = ref({
  toChances: {
    fragmentCost: 10,
    chances: 1,
  },
})

// 签到奖励配置
const signInRewardConfig = ref<any>(null)

// 机会获取配置
const chanceConfig = ref<any>(null)

// 广告奖励配置
const adRewardConfig = ref<any>({
  fragmentsPerAd: 3,
  chancesPerAd: 1,
})

// 计算属性：是否显示广告激励卡片
const showAdCard = computed(() => {
  return chanceConfig.value?.primaryMethod === 'ad'
})

// 加载碎片兑换配置
const loadFragmentExchangeConfig = async () => {
  try {
    const config = await systemConfigApi.getPublicConfig('fragment_exchange')
    if (config) {
      fragmentExchangeConfig.value = config
    }
  } catch (error: any) {
    console.error('加载碎片兑换配置失败', error)
    // 使用默认值
  }
}

// 加载签到奖励
const loadSignInReward = async () => {
  try {
    const data = await welfareApi.getSignInReward()
    signInReward.value = data
  } catch (error: any) {
    console.error('加载签到奖励失败', error)
  }
}

// 加载机会获取配置
const loadChanceConfig = async () => {
  try {
    const config = await systemConfigApi.getPublicConfig('chance_acquisition')
    if (config) {
      chanceConfig.value = config
    }
  } catch (error: any) {
    console.error('加载机会获取配置失败', error)
  }
}

// 加载广告奖励配置
const loadAdRewardConfig = async () => {
  try {
    const config = await systemConfigApi.getPublicConfig('ad_reward')
    if (config) {
      adRewardConfig.value = config
    }
  } catch (error: any) {
    console.error('加载广告奖励配置失败', error)
    // 使用默认值
  }
}

// 跳转到编辑资料页面
const goToEditProfile = () => {
  uni.navigateTo({ url: '/pages/profile-edit/index' })
}

// 判断是否是管理员（从登录信息中获取）
const isAdmin = computed(() => {
  return userInfo.value.isAdmin || false
})

// 用户资产
const userAssets = ref<UserAssets>({
  balance: { balance: 0, frozenBalance: 0, totalIncome: 0, dailyIncome: 0, dailyWithdraw: 0 },
  fragments: { fragments: 0, totalEarned: 0, dailyEarned: 0 },
  lotteryChances: { chances: 0, totalEarned: 0, totalUsed: 0, dailyEarned: 0 },
})

// 游戏统计
const gameStats = ref<GameStats>({
  totalGames: 0,
  winCount: 0,
  loseCount: 0,
  winRate: '0.00',
})

// 签到状态
const signInStatus = ref<SignInStatus>({
  hasSigned: false,
  consecutiveDays: 0,
})

// 签到奖励
const signInReward = ref<SignInRewardItem[]>([])

// 广告状态
const adStatus = ref<AdWatchStatus>({
  watchCount: 0,
  maxCount: 0,
  remainingCount: 0,
})

// 兑换数量
const chanceCount = ref(1)

// 计算属性
const userLevel = computed(() => {
  // 简单等级计算：每10局升1级
  return Math.floor(gameStats.value.totalGames / 10) + 1
})

// 功能列表
const functionItems: Array<{id: number; icon: string; name: string; path?: string; action?: string; badge?: string; adminOnly?: boolean}> = [
  { id: 5, icon: '⚙️', name: '系统配置', path: '/pages/admin/system-config', adminOnly: true },
  { id: 6, icon: '🚪', name: '退出登录', action: 'logout' },
]

// 过滤功能列表（非管理员不显示管理员专属功能）
// 过滤功能列表（非管理员不显示管理员专属功能）
const filteredFunctionItems = computed(() => {
  return functionItems.filter(item => !item.adminOnly || isAdmin.value)
})

// 页面显示时加载数据
onShow(() => {
  loadData()
  
  // 初始化广告SDK（微信小程序）
  // #ifdef MP-WEIXIN
  // TODO: 替换为实际的广告单元ID
  adManager.init('adunit-xxxxxxxxxxxxxxxx')
  // 预加载广告
  adManager.preload()
  // #endif
})

// 加载所有数据
const loadData = async () => {
  showLoadingToast('加载中...')
  try {
    await Promise.all([
      loadUserInfo(),
      loadUserAssets(),
      loadGameStats(),
      loadSignInStatus(),
      loadAdStatus(),
      loadFragmentExchangeConfig(),
      loadSignInReward(),
      loadChanceConfig(),
      loadAdRewardConfig(),
      loadAndCacheShareCode(),
    ])
  } finally {
    hideLoadingToast()
    // 数据加载完成后再标记
    dataLoaded.value = true
  }
}

// 加载并缓存分享码
const loadAndCacheShareCode = async () => {
  try {
    const res = await shareApi.getMyCode()
    if (res.shareCode) {
      cacheShareCode(res.shareCode)
    }
  } catch (error) {
    // 分享码加载失败不影响主流程
    console.error('加载分享码失败:', error)
  }
}

// 加载用户信息
const loadUserInfo = async () => {
  try {
    // 从后端获取最新用户信息
    const info = await authApi.getUserInfo()
    userInfo.value = {
      id: info.id || '',
      avatarUrl: info.avatar || '',
      nickname: info.nickname || '',
      isAdmin: info.isAdmin || false,
    }
    // 同步更新 localStorage
    uni.setStorageSync('userInfo', JSON.stringify({
      id: info.id,
      avatar: info.avatar,
      nickname: info.nickname,
      isAdmin: info.isAdmin,
    }))
  } catch (error) {
    console.error('获取用户信息失败:', error)
    // 如果接口失败，尝试从 localStorage 读取
    try {
      const userInfoStr = uni.getStorageSync('userInfo')
      if (userInfoStr) {
        const info = JSON.parse(userInfoStr)
        userInfo.value = {
          id: info.id || '',
          avatarUrl: info.avatarUrl || info.avatar || '',
          nickname: info.nickname || '',
          isAdmin: info.isAdmin || false,
        }
      }
    } catch (e) {
      console.error('localStorage 读取失败:', e)
    }
  }
}

// 加载用户资产
const loadUserAssets = async () => {
  try {
    const data = await gameApi.getUserAssets()
    userAssets.value = data
  } catch (error: any) {
    showErrorToast(error.message || '加载资产失败')
  }
}

// 加载游戏统计
const loadGameStats = async () => {
  try {
    const data = await gameApi.getUserGameStats()
    gameStats.value = data
  } catch (error: any) {
    showErrorToast(error.message || '加载统计失败')
  }
}

// 加载签到状态
const loadSignInStatus = async () => {
  try {
    const data = await welfareApi.getSignInStatus()
    signInStatus.value = data
  } catch (error) {
    console.error('加载签到状态失败:', error)
  }
}

// 加载广告状态
const loadAdStatus = async () => {
  try {
    const data = await welfareApi.getAdWatchStatus()
    adStatus.value = data
  } catch (error) {
    console.error('加载广告状态失败:', error)
  }
}

// 获取今日奖励文案
const todayRewardText = computed(() => {
  // 如果signInReward还没有加载完成，显示加载中
  if (!signInReward.value || signInReward.value.length === 0) {
    return '加载中...'
  }
  
  // 计算今日是第几天（7天轮回）
  // 如果已签到，显示明天的奖励；如果未签到，显示今天的奖励
  const nextDay = signInStatus.value.hasSigned 
    ? ((signInStatus.value.consecutiveDays % 7) || 7) 
    : ((signInStatus.value.consecutiveDays % 7) + 1) || 1
  
  // 找到对应天数的奖励
  const todayReward = signInReward.value.find(r => r.dayInCycle === nextDay)
  
  if (!todayReward) {
    return '暂无奖励'
  }
  
  const parts = []
  if (todayReward.fragments > 0) {
    parts.push(`碎片 +${todayReward.fragments}`)
  }
  if (todayReward.chances > 0) {
    parts.push(`机会 +${todayReward.chances}`)
  }
  
  return parts.length > 0 ? parts.join('、') : '无奖励'
})

// 处理签到
const handleSignIn = async () => {
  if (signInStatus.value.hasSigned) {
    return
  }

  try {
    showLoadingToast('签到中...')
    const data = await welfareApi.dailySignIn()
    hideLoadingToast()

    // 构建奖励文案
    const rewards = []
    if (data.fragmentReward > 0) {
      rewards.push(`碎片 +${data.fragmentReward}`)
    }
    if (data.lotteryChanceReward > 0) {
      rewards.push(`机会 +${data.lotteryChanceReward}`)
    }
    const rewardText = rewards.length > 0 ? rewards.join('、') : ''

    showSuccessToast(`签到成功！获得${rewardText}`)

    // 刷新数据
    await loadData()
  } catch (error: any) {
    hideLoadingToast()
    showErrorToast(error.message || '签到失败')
  }
}

// 处理观看广告
const handleWatchAd = async () => {
  try {
    // #ifdef MP-WEIXIN
    // 检查广告是否可用
    if (!adManager.isAvailable()) {
      showErrorToast('广告功能未初始化')
      return
    }

    // 显示广告
    const isCompleted = await adManager.show()
    
    if (!isCompleted) {
      showErrorToast('请完整观看广告才能获得奖励')
      return
    }
    // #endif

    // #ifndef MP-WEIXIN
    // 非微信小程序环境，模拟广告播放（用于调试）
    showLoadingToast('观看广告中...')
    await new Promise(resolve => setTimeout(resolve, 2000))
    hideLoadingToast()
    // #endif
    
    // 完整观看广告后，调用后端接口发放奖励
    showLoadingToast('领取奖励中...')
    const data = await welfareApi.watchAdReward()
    hideLoadingToast()

    showSuccessToast(`获得碎片 +${data.fragmentReward}、机会 +${data.lotteryChanceReward}`)

    // 刷新数据
    await loadData()
    
    // #ifdef MP-WEIXIN
    // 预加载下一个广告
    adManager.preload()
    // #endif
  } catch (error: any) {
    hideLoadingToast()
    
    // 广告相关错误特殊处理
    if (error.name === 'AdError') {
      if (error.code === 2004) {
        showErrorToast('广告加载中，请稍后再试')
      } else if (error.code === 1002) {
        showErrorToast('广告正在播放中')
      } else {
        showErrorToast(`广告播放失败: ${error.message}`)
      }
    } else {
      showErrorToast(error.message || '观看失败')
    }
  }
}

// 快速兑换
const quickExchange = async (count: number) => {
  const requiredFragments = count * fragmentExchangeConfig.value.toChances.fragmentCost
  if (userAssets.value.fragments.fragments < requiredFragments) {
    showErrorToast('碎片不足')
    return
  }

  try {
    showLoadingToast('兑换中...')
    const data = await welfareApi.exchangeFragmentToChance(count)
    hideLoadingToast()

    showSuccessToast(`兑换成功！获得 ${data.gainedChances} 次抽奖机会`)

    // 刷新数据
    await loadUserAssets()
  } catch (error: any) {
    hideLoadingToast()
    showErrorToast(error.message || '兑换失败')
  }
}

// 兑换抽奖机会
const handleExchangeChance = async () => {
  if (!chanceCount.value || chanceCount.value < 1) {
    showErrorToast('请输入兑换数量')
    return
  }

  const requiredFragments = chanceCount.value * fragmentExchangeConfig.value.toChances.fragmentCost
  if (userAssets.value.fragments.fragments < requiredFragments) {
    showErrorToast('碎片不足')
    return
  }

  try {
    showLoadingToast('兑换中...')
    const data = await welfareApi.exchangeFragmentToChance(chanceCount.value)
    hideLoadingToast()

    showSuccessToast(`兑换成功！获得 ${data.gainedChances} 次抽奖机会`)

    // 刷新数据
    await loadUserAssets()
    chanceCount.value = 1
  } catch (error: any) {
    hideLoadingToast()
    showErrorToast(error.message || '兑换失败')
  }
}

// 跳转到提现页面
const goToWithdraw = () => {
  uni.navigateTo({ url: '/pages/withdraw/index' })
}

// 跳转到提现记录页面
const goToWithdrawRecords = () => {
  uni.navigateTo({ url: '/pages/withdraw/records' })
}

// 跳转到游戏页面
const goToGame = () => {
  uni.switchTab({ url: '/pages/game/index' })
}

// 跳转到邀请页面
const goToInvite = () => {
  uni.navigateTo({ url: '/pages/invite/index' })
}

// 跳转到游戏记录页面
const goToGameHistory = () => {
  uni.navigateTo({ url: '/pages/game/history' })
}

// 处理功能项点击
const handleFunction = (item: any) => {
  if (item.action === 'logout') {
    handleLogout()
  } else if (item.path) {
    uni.navigateTo({ url: item.path })
  } else {
    showErrorToast('功能开发中')
  }
}

// 退出登录
const handleLogout = () => {
  uni.showModal({
    title: '提示',
    content: '确定要退出登录吗？',
    success: (res) => {
      if (res.confirm) {
        // 清除token
        uni.removeStorageSync('token')
        // 清除用户信息
        uni.removeStorageSync('userInfo')
        // 跳转到登录页
        uni.reLaunch({
          url: '/pages/login/index'
        })
        showSuccessToast('已退出登录')
      }
    }
  })
}
</script>

<style lang="scss">

  .avatar {
    width: 120rpx;
    height: 120rpx;
    border-radius: 50%;
    border: 4rpx solid rgba(255, 255, 255, 0.3);
  }
</style>

<style lang="scss" scoped>
.mine-page {
  min-height: 100vh;
  background-color: $uni-bg-color-grey;
}

// 加载占位
.loading-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 400rpx;
  padding: 100rpx 0;
}

.loading-text {
  font-size: 28rpx;
  color: $uni-text-color-tertiary;
}

// 用户信息头部
.profile-header {
  background: linear-gradient(135deg, $uni-color-primary 0%, $uni-color-primary-light 100%);
  padding: 32rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

// 用户信息
.user-info {
  display: flex;
  align-items: center;
  gap: 24rpx;
  flex: 1;
}

.nickname {
  font-size: 36rpx;
  font-weight: bold;
  color: #ffffff;
}

// 邀请按钮
.invite-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8rpx;
  padding: 16rpx 24rpx;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 16rpx;
  backdrop-filter: blur(10rpx);
  
  &:active {
    background: rgba(255, 255, 255, 0.3);
  }
}

.invite-icon {
  font-size: 36rpx;
  color: #ffffff;
}

.invite-text {
  font-size: 22rpx;
  color: rgba(255, 255, 255, 0.95);
  font-weight: 500;
}

// 资产区域
.assets-section {
  padding: 32rpx;
  display: flex;
  flex-direction: column;
  gap: 24rpx;
}

.asset-row {
  display: flex;
  gap: 24rpx;
  
  .asset-card {
    flex: 1;
  }
}

.asset-card {
  background-color: $uni-bg-color;
  padding: 32rpx;
  border-radius: 16rpx;
  position: relative;
}

.asset-label {
  font-size: 24rpx;
  color: $uni-text-color-secondary;
  display: block;
  margin-bottom: 12rpx;
}

.asset-amount {
  font-size: 44rpx;
  font-weight: bold;
  color: $uni-color-primary;
  display: block;
  margin-bottom: 16rpx;
}

// 余额卡片特殊布局
.balance-card {
  padding: 0;
}

.balance-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: 32rpx;
  padding-bottom: 24rpx;
  align-items: center;
}

.balance-left {
  flex: 1;
}

.balance-right {
  display: flex;
  align-items: center;
  height: 100%;
}

.withdraw-btn {
  padding: 16rpx 32rpx;
  background: linear-gradient(135deg, $uni-color-primary 0%, $uni-color-primary-light 100%);
  border-radius: 24rpx;
  box-shadow: 0 4rpx 12rpx rgba($uni-color-primary, 0.3);
  
  &:active {
    transform: scale(0.95);
  }
}

.withdraw-text {
  font-size: 28rpx;
  font-weight: bold;
  color: #ffffff;
}

.balance-footer {
  padding: 0 32rpx 24rpx;
  border-top: 1rpx solid $uni-bg-color-grey;
  padding-top: 16rpx;
  margin-top: 8rpx;
  display: flex;
  justify-content: flex-end;
}

.records-link {
  display: inline-block;
  
  &:active {
    opacity: 0.7;
  }
}

.records-text {
  font-size: 24rpx;
  color: $uni-color-primary;
}

.asset-stats {
  display: flex;
  flex-direction: column;
  gap: 8rpx;
  margin-bottom: 12rpx;
}

.stat-text {
  font-size: 24rpx;
  color: $uni-text-color-tertiary;
}

// 统计区域
.stats-section {
  padding: 0 32rpx 32rpx;
  cursor: pointer;
  
  &:active {
    opacity: 0.8;
  }
}

.section-header {
  margin-bottom: 24rpx;
}

.section-title {
  font-size: 32rpx;
  font-weight: bold;
  color: $uni-text-color;
}

.stats-grid {
  background-color: $uni-bg-color;
  padding: 32rpx;
  border-radius: 16rpx;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 24rpx;
}

.stat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.stat-value {
  font-size: 32rpx;
  font-weight: bold;
  color: $uni-color-primary;
  margin-bottom: 8rpx;
}

.stat-label {
  font-size: 24rpx;
  color: $uni-text-color-secondary;
}

// 福利区域
.welfare-section {
  padding: 0 32rpx 32rpx;
}

.welfare-card {
  background-color: $uni-bg-color;
  padding: 32rpx;
  border-radius: 16rpx;
  margin-bottom: 24rpx;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24rpx;
}

.card-title-row {
  display: flex;
  align-items: center;
}

.card-icon {
  font-size: 32rpx;
  margin-right: 12rpx;
}

.card-title {
  font-size: 28rpx;
  font-weight: bold;
  color: $uni-text-color;
}

.sign-days,
.ad-count,
.fragment-count {
  font-size: 24rpx;
  color: $uni-text-color-secondary;
}

// 签到日历
.sign-calendar {
  display: flex;
  gap: 12rpx;
  margin-bottom: 24rpx;
}

.calendar-day {
  flex: 1;
  aspect-ratio: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: $uni-bg-color-grey;
  border-radius: 8rpx;

  &.signed {
    background-color: $uni-color-primary;

    .day-text {
      color: #ffffff;
    }
  }
}

.day-text {
  font-size: 24rpx;
  color: $uni-text-color-secondary;
}

// 奖励信息
.rewards-info {
  padding: 16rpx;
  background-color: $uni-color-primary-lighter;
  border-radius: 8rpx;
  margin-bottom: 24rpx;
}

.reward-text {
  font-size: 28rpx;
  color: $uni-color-primary;
  display: block;
}

.bonus-text {
  font-size: 24rpx;
  color: $uni-color-primary-dark;
  display: block;
  margin-top: 8rpx;
}

// 碎片兑换描述
.exchange-desc {
  padding: 16rpx;
  background: linear-gradient(135deg, rgba($uni-color-primary, 0.1) 0%, rgba($uni-color-primary, 0.05) 100%);
  border-radius: 12rpx;
  margin-bottom: 24rpx;
  text-align: center;
}

.desc-text {
  font-size: 26rpx;
  color: $uni-color-primary;
  font-weight: 500;
}

// 快速兑换按钮
.exchange-quick-buttons {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16rpx;
  margin-bottom: 24rpx;
}

.quick-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 24rpx 16rpx;
  background: linear-gradient(135deg, $uni-color-primary 0%, $uni-color-primary-light 100%);
  border-radius: 12rpx;
  box-shadow: 0 4rpx 12rpx rgba($uni-color-primary, 0.2);
  transition: all 0.3s;
  
  &:active:not(.disabled) {
    transform: scale(0.95);
    box-shadow: 0 2rpx 8rpx rgba($uni-color-primary, 0.3);
  }
  
  &.disabled {
    background: linear-gradient(135deg, #d9d9d9 0%, #bfbfbf 100%);
    box-shadow: none;
    opacity: 0.6;
  }
}

.btn-count {
  font-size: 32rpx;
  font-weight: bold;
  color: #ffffff;
  margin-bottom: 8rpx;
}

.btn-cost {
  font-size: 22rpx;
  color: rgba(255, 255, 255, 0.9);
}

// 自定义兑换
.custom-exchange {
  display: flex;
  align-items: center;
  gap: 16rpx;
}

.custom-input-wrapper {
  flex: 1;
  display: flex;
  align-items: center;
  background-color: $uni-bg-color-grey;
  border-radius: 12rpx;
  padding: 16rpx 20rpx;
  gap: 8rpx;
}

.input-prefix,
.input-suffix {
  font-size: 26rpx;
  color: $uni-text-color-secondary;
  white-space: nowrap;
}

.custom-input {
  flex: 1;
  font-size: 28rpx;
  text-align: center;
  color: $uni-text-color;
  font-weight: bold;
}

.custom-exchange-btn {
  padding: 20rpx 32rpx;
  background: linear-gradient(135deg, $uni-color-primary 0%, $uni-color-primary-light 100%);
  border-radius: 12rpx;
  box-shadow: 0 4rpx 12rpx rgba($uni-color-primary, 0.3);
  white-space: nowrap;
  
  &:active:not(.disabled) {
    transform: scale(0.95);
  }
  
  &.disabled {
    background: #d9d9d9;
    box-shadow: none;
    opacity: 0.6;
  }
  
  .btn-text {
    font-size: 28rpx;
    font-weight: bold;
    color: #ffffff;
  }
}

// 福利按钮
.welfare-btn {
  background-color: $uni-color-primary;
  padding: 24rpx;
  border-radius: 12rpx;
  text-align: center;

  &.disabled {
    background-color: #999999;
    opacity: 0.8;
  }
}

.btn-text {
  font-size: 28rpx;
  font-weight: bold;
  color: #ffffff;
}

// 功能列表
.function-section {
  padding: 0 32rpx 32rpx;
}

.function-item {
  background-color: $uni-bg-color;
  padding: 32rpx;
  margin-bottom: 16rpx;
  border-radius: 16rpx;
  display: flex;
  align-items: center;
}

.function-icon {
  font-size: 40rpx;
  margin-right: 16rpx;
}

.function-name {
  flex: 1;
  font-size: 28rpx;
  color: $uni-text-color;
}

.function-badge {
  padding: 4rpx 12rpx;
  background-color: $uni-color-error;
  border-radius: 12rpx;
  font-size: 20rpx;
  color: #ffffff;
  margin-right: 16rpx;
}

.function-arrow {
  font-size: 32rpx;
  color: $uni-text-color-tertiary;
}
</style>
