<template>
  <view class="game-page">
    <!-- 阶段1: 参数设置 -->
    <view v-if="gameStage === 'setup'" class="game-setup">
      <!-- 范围选择 -->
      <view class="setting-section">
        <text class="section-title">选择数字范围 (1~N)</text>
        <text class="section-hint">N的取值范围: 100-500</text>

        <view class="range-display">
          <text class="range-text">1 ~ {{ rangeMax }}</text>
        </view>

        <view class="range-selector">
          <slider
            :value="rangeMax"
            :min="100"
            :max="500"
            :step="10"
            :show-value="true"
            @change="onRangeChange"
            activeColor="#52c41a"
          />
        </view>

        <view class="quick-options">
          <view
            v-for="opt in [100, 200, 300, 500]"
            :key="opt"
            class="quick-btn"
            :class="{ active: rangeMax === opt }"
            @click="selectRange(opt)"
          >
            1~{{ opt }}
          </view>
        </view>
      </view>

      <!-- 游戏模式选择 -->
      <view class="setting-section">
        <text class="section-title">选择游戏模式</text>

        <view class="mode-options">
          <view
            class="mode-option"
            :class="{ active: withHint }"
            @click="withHint = true"
          >
            <view class="mode-icon">💡</view>
            <view class="mode-info">
              <text class="mode-name">带提示模式</text>
              <text class="mode-desc">每次猜测后给出"大了"或"小了"的提示</text>
            </view>
            <text v-if="withHint" class="mode-check">✔</text>
          </view>

          <view
            class="mode-option"
            :class="{ active: !withHint }"
            @click="withHint = false"
          >
            <view class="mode-icon">🎯</view>
            <view class="mode-info">
              <text class="mode-name">不带提示模式</text>
              <text class="mode-desc">只告知猜测成功或失败，无方向提示</text>
            </view>
            <text v-if="!withHint" class="mode-check">✔</text>
          </view>
        </view>
      </view>

      <!-- 次数选择（仅带提示模式显示） -->
      <view v-if="withHint" class="setting-section">
        <text class="section-title">选择猜测次数</text>
        <text class="section-hint">根据范围自动计算可选次数</text>

        <!-- 始终显示猜测次数列表，吸引用户 -->
        <view class="attempt-list">
          <view
            v-for="config in gameConfigs"
            :key="config.maxAttempts"
            class="attempt-item"
            :class="{ active: userAttempts === config.maxAttempts }"
            @click="selectAttempts(config.maxAttempts)"
          >
            <radio
              :value="config.maxAttempts"
              :checked="userAttempts === config.maxAttempts"
              color="#52c41a"
            />
            <view class="attempt-content">
              <text class="attempt-text">{{ config.maxAttempts }}次猜测</text>
              <text class="attempt-reward">奖励 ¥{{ Number(config.rewardAmount).toFixed(2) }}</text>
            </view>
          </view>
        </view>
      </view>

      <!-- 不带提示模式说明 -->
      <view v-else class="setting-section">
        <text class="section-title">不带提示模式</text>
        <text class="section-hint">固定使用最大猜测次数，获得最大奖励</text>

        <view class="no-hint-info">
          <view class="info-item">
            <text class="info-label">猜测次数</text>
            <text class="info-value">{{ maxAttempts }}次（最大）</text>
          </view>
          <view class="info-item">
            <text class="info-label">奖励金额</text>
            <text class="info-value">¥{{ maxRewardAmount }}</text>
          </view>
        </view>
      </view>

      <!-- 开始按钮 -->
      <!-- 未登录：显示登录按钮 -->
      <view
        v-if="!isLoggedIn"
        class="action-btn"
        :class="{ loading: isLoginLoading }"
        @click="handleWechatLogin"
      >
        <view class="btn-content login-btn-content">
          <view class="login-btn-main">
            <text v-if="!isLoginLoading" class="btn-icon">📱</text>
            <text class="btn-text">{{ isLoginLoading ? '登录中...' : '微信一键登录' }}</text>
          </view>
          <text v-if="!isLoginLoading" class="btn-hint">登录后即可获得免费游戏机会</text>
        </view>
      </view>
      
      <!-- 已登录 & 有足够机会：显示开始游戏按钮 -->
      <view
        v-else-if="canStartGame"
        class="action-btn"
        @click="startGame()"
      >
        <view class="btn-content">
          <text class="btn-text">确认开始游戏</text>
          <text class="btn-hint">
            总数: {{ userAssets?.lotteryChances?.chances || 0 }}次 | 消耗: {{ consumeChances }}次 | 剩余: {{ remainingChances }}次
          </text>
        </view>
      </view>
      
      <!-- 已登录 & 机会不足 & 分享模式：使用原生button直接打开分享界面 -->
      <button 
        v-else-if="chanceConfig?.primaryMethod === 'share'"
        class="action-btn native-share-btn"
        open-type="share"
      >
        <view class="btn-content">
          <text class="btn-text">分享获取{{ shareRewardChances }}次机会</text>
          <text class="btn-hint">
            总数: {{ userAssets?.lotteryChances?.chances || 0 }}次 | 消耗: {{ consumeChances }}次 | 剩余: {{ remainingChances }}次
          </text>
        </view>
      </button>
      
      <!-- 已登录 & 机会不足 & 广告模式：点击播放广告 -->
      <view
        v-else
        class="action-btn"
        @click="watchAdForChance()"
      >
        <view class="btn-content">
          <text class="btn-text">看广告获取机会</text>
          <text class="btn-hint">
            总数: {{ userAssets?.lotteryChances?.chances || 0 }}次 | 消耗: {{ consumeChances }}次 | 剩余: {{ remainingChances }}次
          </text>
        </view>
      </view>
    </view>

    <!-- 阶段2: 游戏进行中 -->
    <view v-if="gameStage === 'playing'" class="game-playing">
      <!-- 头部栏 -->
      <view class="playing-header">
        <view class="header-left">
          <view class="game-status">
            <text class="status-icon">🎮</text>
            <text class="status-text">游戏中</text>
          </view>
          <view class="game-range">
            <text>猜测范围: {{ gameDetail.rangeMin }} ~ {{ gameDetail.rangeMax }}</text>
          </view>
        </view>
        <view class="abandon-btn" @click="confirmAbandon">
          <text>放弃</text>
        </view>
      </view>

      <!-- 进度信息卡片 -->
      <view class="progress-card">
        <view class="progress-header">
          <view class="attempts-info">
            <text class="attempts-label">剩余次数</text>
            <text class="attempts-value">{{ (Number(gameDetail?.maxAttempts) || 0) - (Number(gameDetail?.currentAttempts) || 0) }}</text>
          </view>
          <view class="reward-info">
            <text class="reward-label">奖励金额</text>
            <text class="reward-value">¥{{ Number(gameDetail?.rewardAmount || 0).toFixed(2) }}</text>
          </view>
        </view>
        
        <!-- 进度条 -->
        <view class="progress-bar-container">
          <view class="progress-bar-bg">
            <view 
              class="progress-bar-fill" 
              :style="{ width: `${((Number(gameDetail?.currentAttempts) || 0) / (Number(gameDetail?.maxAttempts) || 1)) * 100}%` }"
            />
          </view>
          <text class="progress-text">{{ gameDetail?.currentAttempts || 0 }}/{{ gameDetail?.maxAttempts || 0 }}</text>
        </view>
      </view>

      <!-- 输入区域 -->
      <view class="input-section">
        <text class="input-label">🎯 请输入您猜测的数字</text>
        <view class="input-wrapper">
          <input
            v-model.number="guessNumber"
            type="number"
            class="number-input"
            :placeholder="`${gameDetail.rangeMin} - ${gameDetail.rangeMax}`"
            placeholder-class="input-placeholder"
            @confirm="submitGuess"
          />
          <view class="input-suffix">
            <text class="clear-btn" v-if="guessNumber" @click="guessNumber = null">✕</text>
          </view>
        </view>
        
        <!-- 快捷按钮（只在带提示模式下显示） -->
        <view v-if="withHint && gameDetail.guessHistory.length > 0" class="quick-guess">
          <text class="quick-label">快捷猜测:</text>
          <view class="quick-btns">
            <view 
              class="quick-btn"
              @click="quickGuess('min')"
            >
              <text>最小值: {{ currentMin }}</text>
            </view>
            <view 
              class="quick-btn"
              @click="quickGuess('mid')"
            >
              <text>中间值: {{ currentMid }}</text>
            </view>
            <view 
              class="quick-btn"
              @click="quickGuess('max')"
            >
              <text>最大值: {{ currentMax }}</text>
            </view>
          </view>
        </view>
      </view>

      <!-- 提交按钮 -->
      <view 
        class="action-btn submit-btn"
        :class="{ disabled: !guessNumber }"
        @click="submitGuess"
      >
        <text class="btn-text">🚀 提交猜测</text>
      </view>

      <!-- 猜测记录 -->
      <view v-if="gameDetail.guessHistory && gameDetail.guessHistory.length > 0" class="guess-history">
        <view class="history-header">
          <text class="history-title">📊 猜测记录</text>
          <text class="history-count">{{ gameDetail.guessHistory.length }} 次</text>
        </view>
        <view class="history-list">
          <view
            v-for="(guess, index) in gameDetail.guessHistory"
            :key="index"
            class="history-item"
            :class="getHistoryItemClass(guess.hint)"
          >
            <view class="history-left">
              <text class="history-badge">{{ guess.attemptNumber }}</text>
              <text class="history-number">{{ guess.guessedNumber }}</text>
            </view>
            <view class="history-right">
              <text class="history-hint" :class="getHintClass(guess.hint)">
                {{ formatHint(guess.hint) }}
              </text>
              <text class="history-icon">{{ getHintIcon(guess.hint) }}</text>
            </view>
          </view>
        </view>
      </view>
      
      <!-- 提示信息 -->
      <view v-else class="empty-history">
        <text class="empty-icon">🤔</text>
        <text class="empty-text">开始您的第一次猜测吧！</text>
      </view>
    </view>

    <!-- 阶段3: 游戏结果 -->
    <view v-if="gameStage === 'result' && gameResult" class="game-result">
      <view v-if="gameResult.isSuccess" class="result-success">
        <text class="result-icon">🎉</text>
        <text class="result-title">恭喜你！</text>
        <text class="result-desc">
          第{{ gameResult.attemptNumber }}次猜中数字
        </text>
        <view class="target-number-box">
          <text class="target-number">{{ gameResult.targetNumber }}</text>
        </view>

        <view class="reward-panel">
          <view class="reward-item">
            <text class="reward-label">现金奖励</text>
            <text class="reward-value">¥{{ Number(gameResult.cashReward).toFixed(2) }}</text>
          </view>
          <view class="reward-item">
            <text class="reward-label">碎片奖励</text>
            <text class="reward-value">+{{ gameResult.fragmentReward }}</text>
          </view>
          <view class="reward-item">
            <text class="reward-label">经验值</text>
            <text class="reward-value">+{{ gameResult.experienceReward }}</text>
          </view>
        </view>
      </view>

      <view v-else class="result-failed">
        <text class="result-icon">😢</text>
        <text class="result-title">很遗憾</text>
        <text class="result-desc">未能猜中，答案是</text>
        <view class="target-number-box">
          <text class="target-number">{{ gameResult.targetNumber }}</text>
        </view>

        <view class="consolation-reward">
          <text>安慰奖励: 碎片 +{{ gameResult.fragmentReward }}</text>
        </view>
      </view>

      <view class="result-actions">
        <view class="action-btn" @click="playAgain">
          <text class="btn-text">再来一局</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { onLoad, onUnload, onShow, onShareAppMessage } from '@dcloudio/uni-app'
import { gameApi, systemConfigApi, shareApi, type GameDetail, type GameResult, type UserAssets, type GameConfig } from '@/api'
import { authApi } from '@/api/auth'
import { showSuccessToast, showErrorToast, showLoadingToast, hideLoadingToast } from '@/utils/toast'
import { getShareConfig, cacheShareCode } from '@/utils/share-manager'
import { adManager } from '@/utils/ad-manager'
import { getToken, setToken } from '@/utils/request'

// 游戏阶段: setup-参数设置, playing-进行中, result-结果
const gameStage = ref<'setup' | 'playing' | 'result'>('setup')

// 登录状态
const isLoggedIn = ref(false)
const isLoginLoading = ref(false)

// 参数设置阶段的数据
const rangeMax = ref(100)
const userAttempts = ref(1)
const withHint = ref(true) // 是否带提示
const gameConfigs = ref<GameConfig[]>([]) // 游戏配置列表
const userAssets = ref<UserAssets>({
  balance: { balance: 0, frozenBalance: 0, totalIncome: 0, dailyIncome: 0, dailyWithdraw: 0 },
  fragments: { fragments: 0, totalEarned: 0, dailyEarned: 0 },
  lotteryChances: { chances: 0, totalEarned: 0, totalUsed: 0, dailyEarned: 0 },
})

// 游戏进行中的数据
const currentGameId = ref('')
const gameDetail = ref<GameDetail>({
  gameId: '',
  status: '',
  rangeMin: 1,
  rangeMax: 100,
  maxAttempts: 1,
  currentAttempts: 0,
  targetNumber: null,
  rewardAmount: 0,
  fragmentReward: 0,
  experienceReward: 0,
  startedAt: '',
  endedAt: null,
  guessHistory: [],
})
const guessNumber = ref<number | null>(null)

// 游戏结果数据
const gameResult = ref<GameResult | null>(null)

// 系统配置
const chanceConfig = ref<any>(null)
const shareRewardConfig = ref<any>({ friendRegister: { inviterChances: 2 } })

// 计算属性
const shareRewardChances = computed(() => {
  return shareRewardConfig.value?.friendRegister?.inviterChances || 2
})

const maxAttempts = computed(() => {
  // 不带提示模式固定使用1次猜测
  return 1
})

const maxRewardAmount = computed(() => {
  // 计算最大奖励金额（1次猜测对应的奖励）
  if (!rangeMax.value) return '0.00'
  return ((0.5 * rangeMax.value) / 1).toFixed(2)
})

const rewardAmount = computed(() => {
  const config = gameConfigs.value.find(c => c.maxAttempts === userAttempts.value)
  return config ? Number(config.rewardAmount).toFixed(2) : '0.00'
})

const consumeChances = computed(() => {
  // 消耗的次数等于用户选择的猜测次数
  if (withHint.value) {
    return userAttempts.value
  }
  // 不带提示模式固定消耗1次
  return 1
})

const remainingChances = computed(() => {
  if (!userAssets.value?.lotteryChances) return 0
  return Math.max(0, userAssets.value.lotteryChances.chances - consumeChances.value)
})

const canStartGame = computed(() => {
  if (!isLoggedIn.value) return false
  if (!userAssets.value?.lotteryChances) return false
  return userAssets.value.lotteryChances.chances >= consumeChances.value
})

// 检查登录状态
const checkLoginStatus = () => {
  const token = getToken()
  isLoggedIn.value = !!token
  return isLoggedIn.value
}

// 微信登录
const handleWechatLogin = () => {
  // #ifdef MP-WEIXIN
  if (isLoginLoading.value) return
  
  isLoginLoading.value = true
  showLoadingToast('登录中...')

  uni.login({
    provider: 'weixin',
    success: async (loginRes) => {
      if (!loginRes.code) {
        hideLoadingToast()
        showErrorToast('获取授权码失败')
        isLoginLoading.value = false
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

        hideLoadingToast()
        showSuccessToast('登录成功 🎉')
        
        // 更新登录状态
        isLoggedIn.value = true
        
        // 加载用户资产
        await loadUserAssets()
      } catch (error: any) {
        hideLoadingToast()
        showErrorToast(error.message || '登录失败')
      } finally {
        isLoginLoading.value = false
      }
    },
    fail: () => {
      hideLoadingToast()
      showErrorToast('微信登录失败')
      isLoginLoading.value = false
    }
  })
  // #endif

  // #ifndef MP-WEIXIN
  showErrorToast('H5环境暂不支持微信登录')
  // #endif
}

// 带提示模式下的当前范围
const currentMin = computed(() => {
  if (!withHint.value || !gameDetail.value.guessHistory || gameDetail.value.guessHistory.length === 0) {
    return gameDetail.value.rangeMin
  }
  
  let min = gameDetail.value.rangeMin
  for (const record of gameDetail.value.guessHistory) {
    if (record.hint === 'TOO_LOW') {
      min = Math.max(min, record.guessedNumber + 1)
    }
  }
  return min
})

const currentMax = computed(() => {
  if (!withHint.value || !gameDetail.value.guessHistory || gameDetail.value.guessHistory.length === 0) {
    return gameDetail.value.rangeMax
  }
  
  let max = gameDetail.value.rangeMax
  for (const record of gameDetail.value.guessHistory) {
    if (record.hint === 'TOO_HIGH') {
      max = Math.min(max, record.guessedNumber - 1)
    }
  }
  return max
})

const currentMid = computed(() => {
  return Math.floor((currentMin.value + currentMax.value) / 2)
})

// 页面加载
onLoad(async (options) => {
  // 处理邀请码 - 保存到本地，等用户登录时使用
  if (options.inviteCode) {
    console.log('游戏页面接收到邀请码:', options.inviteCode)
    uni.setStorageSync('pendingInviteCode', options.inviteCode)
  }
  
  showLoadingToast('加载中...')
  try {
    checkLoginStatus()
    await loadChanceConfig()
    await loadShareRewardConfig()
    await loadUserAssets()
    await loadGameConfigs(rangeMax.value)
  } finally {
    hideLoadingToast()
  }
})

// 配置分享
onShareAppMessage(() => getShareConfig())

// 页面显示时重新加载数据
onShow(async () => {
  checkLoginStatus()
  await loadUserAssets()
})

// 页面卸载 - 离开页面时自动放弃游戏
onUnload(async () => {
  // 如果游戏正在进行中，则自动放弃
  if (gameStage.value === 'playing' && currentGameId.value) {
    try {
      await gameApi.abandonGame(currentGameId.value)
      console.log('离开页面，自动放弃游戏')
    } catch (error) {
      console.error('自动放弃游戏失败:', error)
    }
  }
})

// 加载系统配置
const loadChanceConfig = async () => {
  try {
    const data = await systemConfigApi.getPublicConfig('chance_acquisition')
    chanceConfig.value = data
  } catch (error: any) {
    console.error('加载系统配置失败:', error)
    // 使用默认配置
    chanceConfig.value = {
      primaryMethod: 'share',
      shareMethod: { enabled: true, chancesPerShare: 1 },
      adMethod: { enabled: false, chancesPerAd: 1 }
    }
  }
}

// 加载分享奖励配置
const loadShareRewardConfig = async () => {
  try {
    const data = await systemConfigApi.getPublicConfig('share_reward')
    if (data) {
      shareRewardConfig.value = data
    }
  } catch (error) {
    console.error('加载分享奖励配置失败:', error)
  }
}

// 加载用户资产
const loadUserAssets = async () => {
  // 未登录时不加载
  if (!isLoggedIn.value) {
    return
  }
  
  try {
    const data = await gameApi.getUserAssets()
    if (data) {
      userAssets.value = data
    }
  } catch (error) {
    console.error('加载用户资产失败:', error)
    // 可能token过期，重新检查登录状态
    checkLoginStatus()
  }
}

// 加载游戏配置（从后端获取）
const loadGameConfigs = async (range: number) => {
  try {
    const data = await gameApi.getGameConfig(range)
    if (data && Array.isArray(data)) {
      gameConfigs.value = data
      
      // 默认选择第一个配置
      if (data.length > 0) {
        userAttempts.value = data[0].maxAttempts
      }
    } else {
      console.error('游戏配置数据格式错误:', data)
      showErrorToast('配置格式错误')
    }
  } catch (error: any) {
    console.error('加载游戏配置失败:', error)
    showErrorToast(error.message || '加载配置失败')
  }
}

// 范围改变
const onRangeChange = async (e: any) => {
  rangeMax.value = e.detail.value
  showLoadingToast('计算中...')
  try {
    await loadGameConfigs(rangeMax.value)
  } finally {
    hideLoadingToast()
  }
}

// 快速选择范围
const selectRange = async (value: number) => {
  rangeMax.value = value
  showLoadingToast('计算中...')
  try {
    await loadGameConfigs(value)
  } finally {
    hideLoadingToast()
  }
}

// 选择次数
const selectAttempts = (attempts: number) => {
  userAttempts.value = attempts
}

// 观看广告获取游戏机会
const watchAdForChance = async () => {
  // 直接播放广告
  try {
    // #ifdef MP-WEIXIN
    if (!adManager.isAvailable()) {
      // 广告未初始化，初始化后播放
      adManager.init('adunit-xxxxxxxxxxxxxxxx')  // TODO: 替换为实际广告ID
      await adManager.preload()
    }
    
    const isCompleted = await adManager.show()
    if (!isCompleted) {
      showErrorToast('请完整观看广告才能获得机会')
      return
    }
    
    // 完整观看后刷新资产
    showSuccessToast('观看完成，已获得游戏机会')
    await loadUserAssets()
    // 预加载下一个广告
    adManager.preload()
    // #endif
    
    // #ifndef MP-WEIXIN
    // 非微信环境，跳转到福利中心
    uni.navigateTo({ url: '/pages/welfare/index' })
    // #endif
  } catch (error: any) {
    // 广告播放失败，跳转到福利中心
    console.error('广告播放失败:', error)
    uni.navigateTo({ url: '/pages/welfare/index' })
  }
}

// 开始游戏
const startGame = async () => {
  if (!userAssets.value?.lotteryChances || userAssets.value.lotteryChances.chances < 1) {
    showErrorToast('抽奖机会不足')
    return
  }

  try {
    showLoadingToast('创建游戏中...')
    
    // 构造请求参数
    const createGameDto: any = {
      rangeMax: rangeMax.value,
      withHint: withHint.value,
    }
    
    // 带提示模式需要传入maxAttempts
    if (withHint.value) {
      createGameDto.maxAttempts = userAttempts.value
    }
    // 不带提示模式不传maxAttempts，后端自动使用最大次数
    
    const data = await gameApi.createGame(createGameDto)
    
    currentGameId.value = data.gameId
    
    // 加载游戏详情
    await loadGameDetail(data.gameId)
    
    // 切换到游戏进行中阶段
    gameStage.value = 'playing'
    
    hideLoadingToast()
    showSuccessToast('游戏创建成功')
  } catch (error: any) {
    hideLoadingToast()
    showErrorToast(error.message || '创建游戏失败')
  }
}

// 加载游戏详情
const loadGameDetail = async (gameId: string) => {
  try {
    const data = await gameApi.getGameDetail(gameId)
    gameDetail.value = data
  } catch (error) {
    console.error('加载游戏详情失败:', error)
  }
}

// 提交猜测
const submitGuess = async () => {
  if (!guessNumber.value) {
    showErrorToast('请输入猜测的数字')
    return
  }

  const num = Number(guessNumber.value)
  if (isNaN(num)) {
    showErrorToast('请输入有效的数字')
    return
  }

  if (
    num < gameDetail.value.rangeMin ||
    num > gameDetail.value.rangeMax
  ) {
    showErrorToast(`请输入 ${gameDetail.value.rangeMin}-${gameDetail.value.rangeMax} 之间的数字`)
    return
  }

  try {
    showLoadingToast('提交中...')
    const data = await gameApi.guessNumber(currentGameId.value, {
      guessedNumber: num,
    })
    
    hideLoadingToast()
    
    // 更新游戏详情
    gameDetail.value.currentAttempts = data.attemptNumber || data.currentAttempts || 0
    if (data.guessHistory) {
      gameDetail.value.guessHistory = data.guessHistory
    }
    
    // 如果游戏结束，显示结果
    if (data.status === 'WON' || data.status === 'LOST') {
      gameResult.value = {
        gameId: data.gameId,
        status: data.status,
        isSuccess: data.status === 'WON',
        attemptNumber: data.attemptNumber || data.currentAttempts || 0,
        targetNumber: data.targetNumber,
        maxAttempts: data.maxAttempts,
        cashReward: data.cashReward || 0,
        fragmentReward: data.fragmentReward || 0,
        experienceReward: data.experienceReward || 0,
        guessHistory: data.guessHistory || [],
      }
      gameStage.value = 'result'
      
      // 更新用户资产
      await loadUserAssets()
    } else {
      // 显示提示
      if (data.hint === 'TOO_HIGH') {
        showSuccessToast('太大了，再小一点试试')
      } else if (data.hint === 'TOO_LOW') {
        showSuccessToast('太小了，再大一点试试')
      }
    }
    
    // 清空输入
    guessNumber.value = null
  } catch (error: any) {
    hideLoadingToast()
    showErrorToast(error.message || '提交失败')
  }
}

// 快捷猜测
const quickGuess = (type: 'min' | 'mid' | 'max') => {
  if (type === 'min') {
    guessNumber.value = currentMin.value
  } else if (type === 'mid') {
    guessNumber.value = currentMid.value
  } else {
    guessNumber.value = currentMax.value
  }
}

// 格式化提示文本
const formatHint = (hint: string) => {
  const hintMap: Record<string, string> = {
    'TOO_HIGH': '太大了',
    'TOO_LOW': '太小了',
    'CORRECT': '正确',
  }
  return hintMap[hint] || hint
}

// 获取提示图标
const getHintIcon = (hint: string) => {
  const iconMap: Record<string, string> = {
    'TOO_HIGH': '⬆️',
    'TOO_LOW': '⬇️',
    'CORRECT': '✅',
  }
  return iconMap[hint] || ''
}

// 获取提示样式类
const getHintClass = (hint: string) => {
  const classMap: Record<string, string> = {
    'TOO_HIGH': 'hint-high',
    'TOO_LOW': 'hint-low',
    'CORRECT': 'hint-correct',
  }
  return classMap[hint] || ''
}

// 获取历史记录项样式类
const getHistoryItemClass = (hint: string) => {
  const classMap: Record<string, string> = {
    'TOO_HIGH': 'item-high',
    'TOO_LOW': 'item-low',
    'CORRECT': 'item-correct',
  }
  return classMap[hint] || ''
}

// 确认放弃
const confirmAbandon = () => {
  uni.showModal({
    title: '放弃游戏',
    content: `确定要放弃本局游戏吗？\n\n⚠️ 放弃后将扣除本局使用的 ${gameDetail.value?.maxAttempts || 0} 次抽奖机会，且不会返还。`,
    confirmText: '确定放弃',
    cancelText: '继续游戏',
    success: async (res) => {
      if (res.confirm) {
        await abandonGame()
      }
    },
  })
}

// 放弃游戏
const abandonGame = async () => {
  try {
    showLoadingToast('放弃中...')
    await gameApi.abandonGame(currentGameId.value)
    hideLoadingToast()
    showSuccessToast('游戏已放弃')
    
    // 返回设置阶段
    gameStage.value = 'setup'
    resetGame()
  } catch (error: any) {
    hideLoadingToast()
    showErrorToast(error.message || '操作失败')
  }
}

// 再来一局
const playAgain = () => {
  gameStage.value = 'setup'
  resetGame()
  loadUserAssets()
}

// 返回首页（登录页）
const goHome = () => {
  uni.reLaunch({ url: '/pages/login/index' })
}

// 重置游戏
const resetGame = () => {
  currentGameId.value = ''
  guessNumber.value = null
  gameResult.value = null
  gameDetail.value = {
    gameId: '',
    status: '',
    rangeMin: 1,
    rangeMax: 100,
    maxAttempts: 1,
    currentAttempts: 0,
    targetNumber: null,
    rewardAmount: 0,
    fragmentReward: 0,
    experienceReward: 0,
    startedAt: '',
    endedAt: null,
    guessHistory: [],
  }
}
</script>

<style lang="scss" scoped>
.game-page {
  min-height: 100vh;
  background-color: $uni-bg-color-grey;
  padding: 32rpx;
  box-sizing: border-box;
}

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 32rpx;
}

.page-title {
  font-size: 36rpx;
  font-weight: bold;
  color: $uni-text-color;
}

.abandon-btn {
  font-size: 28rpx;
  color: $uni-color-error;
}

// 设置区域
.setting-section {
  background-color: $uni-bg-color;
  padding: 32rpx;
  border-radius: 16rpx;
  margin-bottom: 32rpx;
}

.section-title {
  font-size: 32rpx;
  font-weight: bold;
  color: $uni-text-color;
  display: block;
  margin-bottom: 8rpx;
}

.section-hint {
  font-size: 24rpx;
  color: $uni-text-color-tertiary;
  display: block;
  margin-bottom: 24rpx;
}

.range-display {
  text-align: center;
  margin-bottom: 24rpx;
}

.range-text {
  font-size: 44rpx;
  font-weight: bold;
  color: $uni-color-primary;
}

.range-selector {
  margin-bottom: 24rpx;
}

.quick-options {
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
  
  &.active {
    background-color: $uni-color-primary;
    color: #ffffff;
  }
}

// 次数选择
.attempt-option {
  display: flex;
  align-items: center;
  padding: 24rpx 0;
  border-bottom: 1rpx solid $uni-bg-color-grey;
  
  &:last-child {
    border-bottom: none;
  }
}

.option-content {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-left: 16rpx;
}

.option-text {
  font-size: 28rpx;
  color: $uni-text-color;
}

.option-reward {
  font-size: 32rpx;
  font-weight: bold;
  color: $uni-color-primary;
}

.option-difficulty {
  font-size: 24rpx;
}

// 模式选择
.mode-options {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

.mode-option {
  display: flex;
  align-items: center;
  padding: 24rpx;
  background-color: $uni-bg-color-grey;
  border-radius: 12rpx;
  border: 2rpx solid transparent;
  transition: all 0.3s;
  
  &.active {
    background-color: $uni-color-primary-lighter;
    border-color: $uni-color-primary;
  }
}

.mode-icon {
  font-size: 48rpx;
  margin-right: 16rpx;
}

.mode-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8rpx;
}

.mode-name {
  font-size: 28rpx;
  font-weight: bold;
  color: $uni-text-color;
}

.mode-desc {
  font-size: 24rpx;
  color: $uni-text-color-secondary;
}

.mode-check {
  font-size: 56rpx;
  color: $uni-color-primary;
  font-weight: bold;
  line-height: 1;

  svg {
    width: 100%;
    height: 100%;
  }
}

// 次数选择
.insufficient-notice {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 32rpx;
  background-color: #fff4e5;
  border-radius: 12rpx;
  gap: 16rpx;
}

.notice-icon {
  font-size: 48rpx;
}

.notice-text {
  font-size: 28rpx;
  color: $uni-color-warning;
  text-align: center;
}

.attempt-list {
  display: flex;
  flex-direction: column;
  gap: 12rpx;
}

.attempt-item {
  display: flex;
  align-items: center;
  padding: 20rpx 24rpx;
  background-color: $uni-bg-color-grey;
  border-radius: 12rpx;
  border: 2rpx solid transparent;
  transition: all 0.3s;
  
  &.active {
    background-color: $uni-color-primary-lighter;
    border-color: $uni-color-primary;
  }
}

.attempt-content {
  flex: 1;
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-left: 16rpx;
}

.attempt-text {
  font-size: 28rpx;
  color: $uni-text-color;
  font-weight: 500;
}

.attempt-reward {
  font-size: 28rpx;
  font-weight: bold;
  color: $uni-color-primary;
}

.get-chance-btn {
  padding: 12rpx 24rpx;
  background-color: $uni-color-primary;
  border-radius: 20rpx;
}

.get-chance-text {
  font-size: 24rpx;
  color: #ffffff;
  font-weight: bold;
}

// 原生分享按钮样式重置（同时保留必要的样式）
.native-share-btn {
  border: none;
  outline: none;
  padding: 0;
  margin: 0;
  line-height: inherit;
  
  &::after {
    border: none;
  }
  
  // 当作为.get-chance-btn使用时，保留背景色
  &.get-chance-btn {
    padding: 12rpx 24rpx;
    background-color: $uni-color-primary;
    border-radius: 20rpx;
  }
  
  // 当作为.action-btn使用时，保留渐变背景
  &.action-btn {
    width: 100%;
    height: 96rpx;
    background: linear-gradient(135deg, $uni-color-primary 0%, $uni-color-primary-light 100%);
    border-radius: 48rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 8rpx 24rpx rgba($uni-color-primary, 0.3);
  }
}


// 不带提示模式信息
.no-hint-info {
  padding: 24rpx;
  background-color: $uni-bg-color-grey;
  border-radius: 12rpx;
  border: 2rpx solid $uni-color-primary;
}

.no-hint-info .info-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12rpx 0;
  
  &:not(:last-child) {
    border-bottom: 1rpx solid #e5e5e5;
  }
}

.no-hint-info .info-label {
  font-size: 28rpx;
  color: $uni-text-color-secondary;
}

.no-hint-info .info-value {
  font-size: 32rpx;
  font-weight: bold;
  color: $uni-color-primary;
}

// 操作按钮
.action-btn {
  width: 100%;
  height: 96rpx;
  background: linear-gradient(135deg, $uni-color-primary 0%, $uni-color-primary-light 100%);
  border-radius: 48rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8rpx 24rpx rgba($uni-color-primary, 0.3);
  transition: all 0.3s;
  
  &:active {
    transform: scale(0.98);
  }
  
  &.disabled {
    background: linear-gradient(135deg, #999999 0%, #777777 100%);
    box-shadow: none;
    opacity: 0.8;
  }
  
  &.loading {
    opacity: 0.7;
    pointer-events: none;
  }
  
  &.secondary {
    background: $uni-bg-color-grey;
    box-shadow: none;
    
    .btn-text {
      color: $uni-text-color;
    }
  }
}

.btn-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4rpx;
}

// 登录按钮内容
.login-btn-content {
  .login-btn-main {
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 8rpx;
  }
}

.btn-icon {
  font-size: 40rpx;
}

.btn-text {
  font-size: 32rpx;
  font-weight: bold;
  color: #ffffff;
}

.btn-hint {
  font-size: 20rpx;
  color: rgba(255, 255, 255, 0.8);
}

// 游戏进行中页面
.game-playing {
  padding: 32rpx;
  display: flex;
  flex-direction: column;
  gap: 24rpx;
}

.playing-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 24rpx;
  background: linear-gradient(135deg, $uni-color-primary 0%, $uni-color-primary-light 100%);
  border-radius: 16rpx;
}

.header-left {
  display: flex;
  flex-direction: column;
  gap: 8rpx;
}

.game-status {
  display: flex;
  align-items: center;
  gap: 8rpx;
}

.status-icon {
  font-size: 28rpx;
}

.status-text {
  font-size: 32rpx;
  font-weight: bold;
  color: #ffffff;
}

.game-range {
  font-size: 24rpx;
  color: rgba(255, 255, 255, 0.9);
}

.abandon-btn {
  padding: 12rpx 24rpx;
  background-color: rgba(255, 255, 255, 0.2);
  border-radius: 20rpx;
  font-size: 24rpx;
  color: #ffffff;
  font-weight: 500;
  
  &:active {
    background-color: rgba(255, 255, 255, 0.3);
  }
}

// 进度卡片
.progress-card {
  background-color: $uni-bg-color;
  padding: 24rpx;
  border-radius: 16rpx;
  box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.05);
}

.progress-header {
  display: flex;
  justify-content: space-around;
  margin-bottom: 24rpx;
}

.attempts-info,
.reward-info {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8rpx;
}

.attempts-label,
.reward-label {
  font-size: 24rpx;
  color: $uni-text-color-secondary;
}

.attempts-value {
  font-size: 44rpx;
  font-weight: bold;
  color: $uni-color-primary;
}

.reward-value {
  font-size: 36rpx;
  font-weight: bold;
  color: $uni-color-warning;
}

.progress-bar-container {
  display: flex;
  align-items: center;
  gap: 16rpx;
}

.progress-bar-bg {
  flex: 1;
  height: 16rpx;
  background-color: $uni-bg-color-grey;
  border-radius: 8rpx;
  overflow: hidden;
}

.progress-bar-fill {
  height: 100%;
  background: linear-gradient(90deg, $uni-color-primary 0%, $uni-color-primary-light 100%);
  border-radius: 8rpx;
  transition: width 0.3s ease;
}

.progress-text {
  font-size: 24rpx;
  color: $uni-text-color-secondary;
  white-space: nowrap;
}

// 输入区域
.input-section {
  background-color: $uni-bg-color;
  padding: 32rpx;
  border-radius: 16rpx;
  box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.05);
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
  display: flex;
  align-items: center;
}

.number-input {
  flex: 1;
  height: 120rpx;
  line-height: 120rpx;
  padding: 0 60rpx 0 24rpx;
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
  font-size: 28rpx;
}

.input-suffix {
  position: absolute;
  right: 20rpx;
}

.clear-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40rpx;
  height: 40rpx;
  font-size: 24rpx;
  color: $uni-text-color-tertiary;
  background-color: rgba(0, 0, 0, 0.05);
  border-radius: 50%;
  
  &:active {
    background-color: rgba(0, 0, 0, 0.1);
  }
}

// 快捷按钮
.quick-guess {
  margin-top: 24rpx;
  padding-top: 24rpx;
  border-top: 1rpx solid $uni-bg-color-grey;
}

.quick-label {
  font-size: 24rpx;
  color: $uni-text-color-secondary;
  display: block;
  margin-bottom: 12rpx;
}

.quick-btns {
  display: flex;
  gap: 12rpx;
}

.quick-btn {
  flex: 1;
  padding: 16rpx 12rpx;
  background-color: $uni-color-primary-lighter;
  border-radius: 8rpx;
  text-align: center;
  font-size: 24rpx;
  color: $uni-color-primary-dark;
  font-weight: 500;
  
  &:active {
    background-color: $uni-color-primary-light;
  }
}

// 提交按钮
.submit-btn {
  margin-top: 8rpx;
}

// 猜测记录
.guess-history {
  background-color: $uni-bg-color;
  padding: 24rpx;
  border-radius: 16rpx;
  box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.05);
}

.history-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16rpx;
}

.history-title {
  font-size: 28rpx;
  font-weight: bold;
  color: $uni-text-color;
}

.history-count {
  font-size: 24rpx;
  color: $uni-text-color-secondary;
  padding: 4rpx 12rpx;
  background-color: $uni-bg-color-grey;
  border-radius: 12rpx;
}

.history-list {
  display: flex;
  flex-direction: column;
  gap: 8rpx;
}

.history-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16rpx;
  border-radius: 12rpx;
  border-left: 4rpx solid transparent;
  background-color: $uni-bg-color-grey;
  transition: all 0.3s;
  
  &.item-high {
    border-left-color: $uni-color-error;
    background-color: rgba($uni-color-error, 0.05);
  }
  
  &.item-low {
    border-left-color: $uni-color-warning;
    background-color: rgba($uni-color-warning, 0.05);
  }
  
  &.item-correct {
    border-left-color: $uni-color-success;
    background-color: rgba($uni-color-success, 0.05);
  }
}

.history-left {
  display: flex;
  align-items: center;
  gap: 12rpx;
}

.history-badge {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44rpx;
  height: 44rpx;
  font-size: 20rpx;
  font-weight: bold;
  color: #ffffff;
  background-color: $uni-color-primary;
  border-radius: 50%;
}

.history-number {
  font-size: 32rpx;
  font-weight: bold;
  color: $uni-text-color;
}

.history-right {
  display: flex;
  align-items: center;
  gap: 8rpx;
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

.history-icon {
  font-size: 24rpx;
}

// 空状态
.empty-history {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60rpx 32rpx;
  background-color: $uni-bg-color;
  border-radius: 16rpx;
}

.empty-icon {
  font-size: 80rpx;
  margin-bottom: 16rpx;
}

.empty-text {
  font-size: 28rpx;
  color: $uni-text-color-secondary;
}

// 结果区域
.result-success,
.result-failed {
  background-color: $uni-bg-color;
  padding: 64rpx 32rpx;
  border-radius: 16rpx;
  text-align: center;
  margin-bottom: 32rpx;
}

.result-icon {
  font-size: 120rpx;
  display: block;
  margin-bottom: 24rpx;
}

.result-title {
  font-size: 44rpx;
  font-weight: bold;
  color: $uni-text-color;
  display: block;
  margin-bottom: 16rpx;
}

.result-desc {
  font-size: 28rpx;
  color: $uni-text-color-secondary;
  display: block;
  margin-bottom: 16rpx;
}

// 目标数字显示
.target-number-box {
  display: inline-block;
  padding: 20rpx 56rpx;
  margin-bottom: 32rpx;
  background: linear-gradient(135deg, $uni-color-primary-lighter 0%, $uni-color-primary-light 100%);
  border-radius: 20rpx;
  border: 4rpx solid $uni-color-primary;
  box-shadow: 0 8rpx 24rpx rgba($uni-color-primary, 0.4);
}

.target-number {
  font-size: 96rpx;
  font-weight: bold;
  color: $uni-color-primary-dark;
  text-shadow: 2rpx 2rpx 6rpx rgba(0, 0, 0, 0.15);
}

// 奖励面板
.reward-panel {
  display: flex;
  gap: 24rpx;
}

.reward-item {
  flex: 1;
  padding: 24rpx;
  background-color: $uni-color-primary-lighter;
  border-radius: 12rpx;
}

.reward-label {
  font-size: 24rpx;
  color: $uni-text-color-secondary;
  display: block;
  margin-bottom: 8rpx;
}

.reward-value {
  font-size: 32rpx;
  font-weight: bold;
  color: $uni-color-primary;
  display: block;
}

// 安慰奖励
.consolation-reward {
  padding: 24rpx;
  background-color: $uni-bg-color-grey;
  border-radius: 12rpx;
  font-size: 28rpx;
  color: $uni-text-color-secondary;
}

// 结果操作
.result-actions {
  display: flex;
  justify-content: center;
  
  .action-btn {
    flex: none;
    width: 400rpx;
    margin-bottom: 0;
  }
}

</style>
