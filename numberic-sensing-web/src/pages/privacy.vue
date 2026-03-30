<template>
  <view class="privacy-page">
    <view class="privacy-header">
      <text class="header-title">隐私政策</text>
      <text class="update-time">更新时间：2026年1月3日</text>
    </view>

    <view class="privacy-content">
      <view class="section">
        <text class="section-title">一、引言</text>
        <text class="section-text">
          欢迎您使用幸运猜数字（以下简称"本应用"）！我们非常重视用户的隐私保护和个人信息安全。本隐私政策将帮助您了解我们如何收集、使用、存储和保护您的个人信息。
        </text>
      </view>

      <view class="section">
        <text class="section-title">二、我们收集的信息</text>
        <text class="section-subtitle">2.1 您主动提供的信息</text>
        <text class="section-text">
          • 微信授权信息：当您使用微信登录时，我们会获取您的微信昵称、头像等基本信息\n
          • 个人资料：您可以编辑您的昵称和头像\n
          • 提现信息：当您申请提现时，需要提供微信零钱账户信息
        </text>

        <text class="section-subtitle">2.2 我们自动收集的信息</text>
        <text class="section-text">
          • 游戏数据：游戏记录、猜测历史、游戏成绩等\n
          • 资产信息：碎片数量、游戏机会、账户余额等\n
          • 使用数据：签到记录、邀请记录、广告观看记录等\n
          • 设备信息：设备型号、操作系统版本、唯一设备标识符等
        </text>
      </view>

      <view class="section">
        <text class="section-title">三、我们如何使用您的信息</text>
        <text class="section-text">
          • 提供核心服务：为您提供游戏功能、账户管理、奖励发放等服务\n
          • 提现服务：处理您的提现申请，将奖励发放到您的微信账户\n
          • 改进服务：分析用户行为，优化产品功能和用户体验\n
          • 防作弊：检测和防止作弊、刷单等违规行为\n
          • 客户服务：处理您的咨询和投诉\n
          • 法律合规：遵守相关法律法规要求
        </text>
      </view>

      <view class="section">
        <text class="section-title">四、信息的存储和安全</text>
        <text class="section-text">
          • 存储地点：您的信息将存储在中国境内的安全服务器上\n
          • 存储期限：在您使用本应用期间及之后合理必要的期限内保留\n
          • 安全措施：我们采用行业标准的加密技术和安全措施保护您的信息\n
          • 访问控制：严格限制有权访问您个人信息的人员范围
        </text>
      </view>

      <view class="section">
        <text class="section-title">五、信息的共享与披露</text>
        <text class="section-text">
          我们承诺不会出售您的个人信息。以下情况除外：\n
          • 征得您的明确同意\n
          • 为完成提现等服务，与微信支付等第三方服务商共享必要信息\n
          • 遵守法律法规、法院命令或政府要求\n
          • 保护我们或其他用户的合法权益
        </text>
      </view>

      <view class="section">
        <text class="section-title">六、您的权利</text>
        <text class="section-text">
          • 访问权：您有权查看您的个人信息\n
          • 更正权：您可以修改不准确的个人信息\n
          • 删除权：您可以要求删除您的个人信息\n
          • 注销权：您可以注销账户（注销后将无法恢复）\n
          • 投诉权：您可以就隐私问题向我们投诉
        </text>
      </view>

      <view class="section">
        <text class="section-title">七、未成年人保护</text>
        <text class="section-text">
          本应用不面向18周岁以下的未成年人提供服务。如果您是未成年人，请在监护人指导下使用本应用。如果我们发现在未事先获得可证实的监护人同意的情况下收集了未成年人的个人信息，我们会设法尽快删除相关数据。
        </text>
      </view>

      <view class="section">
        <text class="section-title">八、隐私政策的变更</text>
        <text class="section-text">
          我们可能适时修订本隐私政策。当隐私政策的条款发生重大变更时，我们会通过应用内通知等方式告知您。请您定期查阅本政策以了解最新信息。
        </text>
      </view>

      <view class="section">
        <text class="section-title">九、联系我们</text>
        <text class="section-text">
          如果您对本隐私政策有任何疑问、意见或建议，请通过以下方式联系我们：\n
          • 应用内反馈：在"我的"-"设置"-"帮助与反馈"中提交\n
          • 客服邮箱：support@luckyer.com\n
          我们将在15个工作日内回复您的请求。
        </text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { onShareAppMessage } from '@dcloudio/uni-app'
import { getShareConfig } from '@/utils/share-manager'

// 配置分享
onShareAppMessage(() => getShareConfig())
</script>

<style lang="scss" scoped>
.privacy-page {
  min-height: 100vh;
  background-color: $uni-bg-color-grey;
}

.privacy-header {
  background-color: $uni-bg-color;
  padding: 32rpx;
  text-align: center;
  border-bottom: 1rpx solid $uni-border-color;

  .header-title {
    display: block;
    font-size: 40rpx;
    font-weight: bold;
    color: $uni-text-color;
    margin-bottom: 16rpx;
  }

  .update-time {
    font-size: 24rpx;
    color: $uni-text-color-secondary;
  }
}

.privacy-content {
  padding: 32rpx;
}

.section {
  background-color: $uni-bg-color;
  border-radius: 16rpx;
  padding: 32rpx;
  margin-bottom: 24rpx;

  .section-title {
    display: block;
    font-size: 32rpx;
    font-weight: bold;
    color: $uni-text-color;
    margin-bottom: 24rpx;
  }

  .section-subtitle {
    display: block;
    font-size: 28rpx;
    font-weight: bold;
    color: $uni-text-color;
    margin: 16rpx 0 12rpx 0;
  }

  .section-text {
    display: block;
    font-size: 28rpx;
    color: $uni-text-color-secondary;
    line-height: 1.8;
    white-space: pre-line;
  }
}
</style>
