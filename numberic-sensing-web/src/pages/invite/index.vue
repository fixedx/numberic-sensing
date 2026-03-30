<template>
  <view class="invite-page">
    <view class="invite-header">
      <text class="header-title">🎁 邀请好友，双方得奖励</text>
    </view>

    <!-- 邀请码卡片 -->
    <view class="invite-code-card">
      <view class="card-header">
        <text class="card-title">我的邀请码</text>
      </view>
      <view class="code-display">
        <text class="invite-code">{{ shareData?.shareCode || '加载中...' }}</text>
      </view>
      <view class="code-actions">
        <wd-button 
          type="success" 
          size="small" 
          plain
          @click="copyInviteCode"
        >
          复制邀请码
        </wd-button>
      </view>
    </view>

    <!-- 邀请统计 -->
    <view class="invite-stats">
      <view class="stat-item">
        <text class="stat-value">{{ shareData?.inviteCount || 0 }}</text>
        <text class="stat-label">邀请人数</text>
      </view>
      <view class="stat-item">
        <text class="stat-value">{{ shareData?.inviteActiveCount || 0 }}</text>
        <text class="stat-label">激活人数</text>
      </view>
      <view class="stat-item">
        <text class="stat-value">{{ shareData?.todayInviteCount || 0 }}</text>
        <text class="stat-label">今日新增</text>
      </view>
    </view>

    <!-- 奖励说明 -->
    <view class="reward-rules">
      <text class="section-title">邀请奖励说明</text>
      <view class="rule-item">
        <text class="rule-icon">✓</text>
        <text class="rule-text">好友注册成功: +{{ shareRewardConfig.friendRegister.inviterChances }}次免费游戏机会</text>
      </view>
    </view>

    <!-- 分享按钮组 -->
    <view class="share-buttons">
      <!-- 分享给好友/群聊 -->
      <button 
        class="share-btn primary-btn"
        open-type="share"
        @click="handleShareClick"
      >
        <text class="btn-icon">💬</text>
        <text class="btn-text">分享给好友/群聊</text>
      </button>
      
      <!-- 生成海报 -->
      <button 
        class="share-btn secondary-btn"
        @click="generatePoster"
      >
        <text class="btn-icon">🖼️</text>
        <text class="btn-text">生成海报</text>
      </button>
    </view>

    <!-- 海报弹窗 -->
    <wd-popup
      v-model="showPosterDialog"
      position="center"
      :close-on-click-modal="true"
      custom-style="background: transparent; box-shadow: none;"
    >
      <view class="poster-container">
        <image 
          v-if="posterUrl"
          :src="posterUrl" 
          mode="widthFix"
          class="poster-image"
          @error="handleImageError"
          @load="handleImageLoad"
        />
        <view v-else class="poster-loading">
          <text>加载中...</text>
        </view>
        
        <view class="poster-actions">
          <wd-button 
            type="success" 
            block
            @click="savePosterToAlbum"
          >
            保存到相册
          </wd-button>
        </view>
      </view>
    </wd-popup>

    <!-- 隐藏的 Canvas 用于绘制海报 -->
    <canvas 
      canvas-id="posterCanvas" 
      :style="{ width: '375px', height: '667px', position: 'fixed', left: '-9999px', top: '0' }"
    ></canvas>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { onShareAppMessage, onShow } from '@dcloudio/uni-app'
import { shareApi, systemConfigApi, type ShareCodeInfo } from '@/api'
import { showSuccessToast, showErrorToast, showLoadingToast, hideLoadingToast } from '@/utils/toast'
import { getShareConfig, cacheShareCode } from '@/utils/share-manager'

const shareData = ref<ShareCodeInfo>()
const posterUrl = ref('')
const showPosterDialog = ref(false)

// 邀请奖励配置
const shareRewardConfig = ref({
  friendRegister: {
    inviterChances: 5,  // 好友注册后邀请人获得5次机会
  },
})

// 加载分享数据
const loadShareData = async () => {
  try {
    const res = await shareApi.getMyCode()
    shareData.value = res
    // 缓存分享码，供其他页面分享时使用
    cacheShareCode(res.shareCode)
    console.log('当前用户分享码:', res.shareCode)
    console.log('分享链接:', `/pages/loading/index?inviteCode=${res.shareCode}`)
  } catch (error: any) {
    showErrorToast(error.message || '加载失败')
  }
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

// 复制邀请码
const copyInviteCode = () => {
  if (!shareData.value?.shareCode) return
  
  console.log('复制邀请码:', shareData.value.shareCode)
  console.log('完整分享链接:', `/pages/loading/index?inviteCode=${shareData.value.shareCode}`)
  
  uni.setClipboardData({
    data: shareData.value.shareCode,
    success: () => {
      showSuccessToast('邀请码已复制')
    }
  })
}

// 处理分享按钮点击（记录分享行为）
const handleShareClick = async () => {
  if (!shareData.value?.shareCode) return
  // 记录分享行为（区分好友和群聊在后端通过分享回调判断）
  try {
    await shareApi.recordShare({ shareType: 'FRIEND' })
  } catch (error) {
    console.error('记录分享失败:', error)
  }
}

// 微信小程序API类型声明
declare const wx: any

// 生成海报
const generatePoster = async () => {
  try {
    showLoadingToast('生成中...')
    
    const res = await shareApi.generatePoster()
    console.log('海报数据:', res)
    
    // 使用 Canvas 绘制海报
    await drawPoster(res.posterUrl)
    
    hideLoadingToast()
    showPosterDialog.value = true
    
    // 记录分享行为
    await shareApi.recordShare({ shareType: 'POSTER' })
    
  } catch (error: any) {
    console.error('生成海报失败:', error)
    hideLoadingToast()
    showErrorToast(error.message || '生成失败')
  }
}

// 使用 Canvas 绘制海报
const drawPoster = async (qrcodeBase64: string) => {
  return new Promise((resolve, reject) => {
    const ctx = uni.createCanvasContext('posterCanvas')
    
    // 画布尺寸
    const canvasWidth = 375
    const canvasHeight = 667
    
    // 背景渐变
    const gradient = ctx.createLinearGradient(0, 0, 0, canvasHeight)
    gradient.addColorStop(0, '#52c41a')
    gradient.addColorStop(0.5, '#73d13d')
    gradient.addColorStop(1, '#95de64')
    ctx.setFillStyle(gradient)
    ctx.fillRect(0, 0, canvasWidth, canvasHeight)
    
    // 标题 - 数字感应
    ctx.setFillStyle('#ffffff')
    ctx.setFontSize(40)
    ctx.setTextAlign('center')
    ctx.fillText('数字感应', canvasWidth / 2, 80)
    
    // 副标题
    ctx.setFontSize(24)
    ctx.setFillStyle('rgba(255, 255, 255, 0.9)')
    ctx.fillText('猜对数字，赢取奖励', canvasWidth / 2, 120)
    
    // 邀请文案 - 更吸引人
    ctx.setFontSize(28)
    ctx.setFillStyle('#ffffff')
    ctx.fillText('🎁 邀请好友一起玩', canvasWidth / 2, 180)
    
    ctx.setFontSize(22)
    ctx.setFillStyle('rgba(255, 255, 255, 0.95)')
    ctx.fillText(`好友注册立得 ${shareRewardConfig.value.friendRegister.inviterChances} 次免费机会`, canvasWidth / 2, 215)
    
    // 白色卡片背景
    ctx.setFillStyle('#ffffff')
    ctx.setShadow(0, 4, 20, 'rgba(0, 0, 0, 0.1)')
    const cardX = 37.5
    const cardY = 260
    const cardWidth = 300
    const cardHeight = 320
    const radius = 16
    
    ctx.beginPath()
    ctx.arc(cardX + radius, cardY + radius, radius, Math.PI, Math.PI * 1.5)
    ctx.arc(cardX + cardWidth - radius, cardY + radius, radius, Math.PI * 1.5, Math.PI * 2)
    ctx.arc(cardX + cardWidth - radius, cardY + cardHeight - radius, radius, 0, Math.PI * 0.5)
    ctx.arc(cardX + radius, cardY + cardHeight - radius, radius, Math.PI * 0.5, Math.PI)
    ctx.closePath()
    ctx.fill()
    ctx.setShadow(0, 0, 0, 'rgba(0, 0, 0, 0)')
    
    // 绘制小程序码
    const qrSize = 200
    const qrX = (canvasWidth - qrSize) / 2
    const qrY = cardY + 30
    
    // 将 base64 转换为临时文件路径
    const base64Data = qrcodeBase64.replace(/^data:image\/\w+;base64,/, '')
    const fsm = uni.getFileSystemManager()
    const tempPath = `${wx.env.USER_DATA_PATH}/qrcode_${Date.now()}.png`
    const buffer = uni.base64ToArrayBuffer(base64Data)
    
    fsm.writeFile({
      filePath: tempPath,
      data: buffer,
      encoding: 'binary',
      success: () => {
        ctx.drawImage(tempPath, qrX, qrY, qrSize, qrSize)
        
        // 小程序码下方提示文字
        ctx.setFontSize(18)
        ctx.setFillStyle('#52c41a')
        ctx.setTextAlign('center')
        ctx.fillText('长按识别小程序码', canvasWidth / 2, qrY + qrSize + 35)
        
        ctx.setFontSize(16)
        ctx.setFillStyle('#999999')
        ctx.fillText('立即参与游戏，赢取奖励', canvasWidth / 2, qrY + qrSize + 60)
        
        // 底部装饰文字
        ctx.setFontSize(20)
        ctx.setFillStyle('#ffffff')
        ctx.setTextAlign('center')
        ctx.fillText('💰 每天都有新机会 💎', canvasWidth / 2, 620)
        
        // 绘制完成，生成图片
        ctx.draw(false, () => {
          setTimeout(() => {
            uni.canvasToTempFilePath({
              canvasId: 'posterCanvas',
              success: (res) => {
                posterUrl.value = res.tempFilePath
                resolve(res.tempFilePath)
              },
              fail: (err) => {
                console.error('生成图片失败:', err)
                reject(err)
              }
            })
          }, 500)
        })
      },
      fail: (err) => {
        console.error('写入临时文件失败:', err)
        reject(err)
      }
    })
  })
}

// 保存海报到相册
const savePosterToAlbum = async () => {
  if (!posterUrl.value) {
    showErrorToast('海报未生成')
    return
  }
  
  try {
    showLoadingToast('保存中...')
    
    let imageFilePath = posterUrl.value
    
    // 如果是 base64 格式，需要先转换为临时文件
    if (posterUrl.value.startsWith('data:image')) {
      // #ifdef MP-WEIXIN
      const base64Data = posterUrl.value.replace(/^data:image\/\w+;base64,/, '')
      const buffer = uni.base64ToArrayBuffer(base64Data)
      const fsm = uni.getFileSystemManager()
      const tempFilePath = `${wx.env.USER_DATA_PATH}/poster_save_${Date.now()}.png`
      
      await new Promise((resolve, reject) => {
        fsm.writeFile({
          filePath: tempFilePath,
          data: buffer,
          encoding: 'binary',
          success: () => resolve(true),
          fail: reject
        })
      })
      
      imageFilePath = tempFilePath
      // #endif
      
      // #ifdef H5
      // H5 环境需要先转为 blob URL
      const arr = base64Data.split(',')
      const mime = arr[0].match(/:(.*?);/)?.[1]
      const bstr = atob(arr[1])
      let n = bstr.length
      const u8arr = new Uint8Array(n)
      while (n--) {
        u8arr[n] = bstr.charCodeAt(n)
      }
      const blob = new Blob([u8arr], { type: mime })
      imageFilePath = URL.createObjectURL(blob)
      // #endif
    }
    
    // 保存到相册
    uni.saveImageToPhotosAlbum({
      filePath: imageFilePath,
      success: () => {
        hideLoadingToast()
        showSuccessToast('已保存到相册')
        showPosterDialog.value = false
      },
      fail: (err: any) => {
        hideLoadingToast()
        console.error('保存失败:', err)
        
        if (err.errMsg.includes('auth deny') || err.errMsg.includes('authorize')) {
          uni.showModal({
            title: '需要授权',
            content: '需要您授权访问相册才能保存图片',
            success: (res) => {
              if (res.confirm) {
                uni.openSetting()
              }
            }
          })
        } else {
          showErrorToast(`保存失败: ${err.errMsg || '未知错误'}`)
        }
      }
    })
  } catch (error: any) {
    hideLoadingToast()
    console.error('保存海报失败:', error)
    showErrorToast(`保存失败: ${error.message || '未知错误'}`)
  }
}

// 图片加载成功
const handleImageLoad = (e: any) => {
  console.log('图片加载成功:', e)
}

// 图片加载失败
const handleImageError = (e: any) => {
  console.error('图片加载失败:', e)
  showErrorToast('图片加载失败')
}

// 关闭海报
const closePoster = () => {
  showPosterDialog.value = false
}

// 跳转到我的邀请
const goToMyInvites = () => {
  uni.navigateTo({ url: '/pages/invite/list' })
}

// 跳转到排行榜
const goToLeaderboard = () => {
  uni.navigateTo({ url: '/pages/invite/leaderboard' })
}

// 配置小程序分享（邀请码会自动从缓存获取）
onShareAppMessage(() => getShareConfig())

onMounted(() => {
  loadShareData()
  loadShareRewardConfig()
})

// 页面显示时重新加载数据
onShow(() => {
  loadShareData()
})
</script>

<style lang="scss" scoped>
.invite-page {
  min-height: 100vh;
  background-color: $uni-bg-color-grey;
  padding: 32rpx;
}

.invite-header {
  text-align: center;
  padding: 32rpx 0;
  
  .header-title {
    font-size: 36rpx;
    font-weight: bold;
    color: $uni-color-primary;
  }
}

.invite-code-card {
  background-color: $uni-bg-color;
  border-radius: 16rpx;
  padding: 32rpx;
  margin-bottom: 32rpx;
  
  .card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 24rpx;
    
    .card-title {
      font-size: 32rpx;
      font-weight: bold;
      color: $uni-text-color;
    }
  }
  
  .code-display {
    text-align: center;
    padding: 40rpx 0;
    
    .invite-code {
      font-size: 64rpx;
      font-weight: bold;
      color: $uni-color-primary;
      letter-spacing: 8rpx;
    }
  }
  
  .code-actions {
    display: flex;
    justify-content: flex-end;
  }
}

.invite-stats {
  display: flex;
  background-color: $uni-bg-color;
  border-radius: 16rpx;
  padding: 32rpx;
  margin-bottom: 32rpx;
  
  .stat-item {
    flex: 1;
    text-align: center;
    
    .stat-value {
      display: block;
      font-size: 48rpx;
      font-weight: bold;
      color: $uni-color-primary;
      margin-bottom: 8rpx;
    }
    
    .stat-label {
      font-size: 24rpx;
      color: $uni-text-color-secondary;
    }
  }
}

.reward-rules {
  background-color: $uni-bg-color;
  border-radius: 16rpx;
  padding: 32rpx;
  margin-bottom: 32rpx;
  
  .section-title {
    display: block;
    font-size: 32rpx;
    font-weight: bold;
    color: $uni-text-color;
    margin-bottom: 24rpx;
  }
  
  .rule-item {
    display: flex;
    align-items: center;
    padding: 16rpx 0;
    
    .rule-icon {
      font-size: 32rpx;
      color: $uni-color-success;
      margin-right: 16rpx;
    }
    
    .rule-text {
      font-size: 28rpx;
      color: $uni-text-color;
    }
  }
}

.share-buttons {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
  margin-bottom: 32rpx;
  
  .share-btn {
    width: 100%;
    height: 96rpx;
    border-radius: 16rpx;
    border: none;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 32rpx;
    font-weight: bold;
    
    &::after {
      border: none;
    }
    
    &:active {
      opacity: 0.85;
      transform: scale(0.98);
    }
  }
  
  .primary-btn {
    background: linear-gradient(135deg, $uni-color-primary 0%, $uni-color-primary-light 100%);
    color: #ffffff;
    box-shadow: 0 4rpx 16rpx rgba($uni-color-primary, 0.3);
  }
  
  .secondary-btn {
    background: $uni-bg-color;
    color: $uni-color-primary;
    border: 2rpx solid $uni-color-primary;
  }
  
  .btn-icon {
    font-size: 36rpx;
    margin-right: 12rpx;
  }
  
  .btn-text {
    font-size: 32rpx;
    font-weight: bold;
  }
}

.bottom-actions {
  display: flex;
  gap: 16rpx;
  
  .action-btn {
    flex: 1;
    background-color: $uni-bg-color;
    border-radius: 16rpx;
    padding: 32rpx;
    text-align: center;
    
    .action-icon {
      display: block;
      font-size: 48rpx;
      margin-bottom: 8rpx;
    }
    
    .action-text {
      font-size: 28rpx;
      color: $uni-text-color;
    }
  }
}

.poster-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 32rpx;
  
  .poster-image {
    width: 600rpx;
    border-radius: 16rpx;
    box-shadow: 0 8rpx 32rpx rgba(0, 0, 0, 0.3);
  }
  
  .poster-loading {
    width: 600rpx;
    height: 800rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    background-color: rgba(255, 255, 255, 0.1);
    border-radius: 16rpx;
    font-size: 28rpx;
    color: #ffffff;
  }
  
  .poster-actions {
    width: 600rpx;
  }
}
</style>
