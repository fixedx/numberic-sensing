<template>
  <view class="system-config-page">
    <!-- 导航栏 -->
    <view class="page-header">
      <text class="page-title">系统配置管理</text>
    </view>

    <!-- 配置分类标签 -->
    <view class="category-tabs">
      <scroll-view scroll-x class="tabs-scroll">
        <view
          v-for="cat in categories"
          :key="cat.value"
          class="tab-item"
          :class="{ active: currentCategory === cat.value }"
          @click="currentCategory = cat.value"
        >
          {{ cat.label }}
        </view>
      </scroll-view>
    </view>

    <!-- 配置列表 -->
    <view class="config-list">
      <view
        v-for="config in filteredConfigs"
        :key="config.id"
        class="config-card"
      >
        <view class="config-header">
          <view class="config-title">
            <text class="config-name">{{ config.configName }}</text>
            <switch
              :checked="config.isActive"
              @change="(e: any) => toggleConfigStatus(config, e.detail.value)"
              color="#52c41a"
            />
          </view>
          <text class="config-key">{{ config.configKey }}</text>
          <text class="config-desc">{{ config.description }}</text>
        </view>

        <!-- 可视化配置表单 -->
        <view class="config-form">
          <!-- 签到奖励配置 -->
          <template v-if="config.configKey === 'sign_in_reward'">
            <view class="reward-list">
              <view class="reward-header">
                <text class="reward-title">7天签到奖励配置</text>
              </view>
              <view
                v-for="(day, index) in config.configValue.dailyRewards"
                :key="index"
                class="reward-item"
              >
                <text class="day-label">第{{ day.day }}天</text>
                <view class="reward-inputs">
                  <view class="input-group">
                    <text class="input-label">碎片</text>
                    <input
                      v-model.number="day.fragments"
                      type="number"
                      class="number-input"
                      placeholder="0"
                    />
                  </view>
                  <view class="input-group">
                    <text class="input-label">机会</text>
                    <input
                      v-model.number="day.chances"
                      type="number"
                      class="number-input"
                      placeholder="0"
                    />
                  </view>
                </view>
              </view>
            </view>
          </template>

          <!-- 分享奖励配置 -->
          <template v-else-if="config.configKey === 'share_reward'">
            <view class="form-section">
              <view class="section-title">好友注册奖励</view>
              <view class="form-row">
                <view class="form-col">
                  <text class="col-label">邀请人获得机会</text>
                  <input
                    v-model.number="config.configValue.friendRegister.inviterChances"
                    type="number"
                    class="number-input"
                    placeholder="0"
                  />
                </view>
                <view class="form-col">
                  <text class="col-label">邀请人获得碎片</text>
                  <input
                    v-model.number="config.configValue.friendRegister.inviterFragments"
                    type="number"
                    class="number-input"
                    placeholder="0"
                  />
                </view>
              </view>
            </view>

            <view class="form-section">
              <view class="section-title">首次游戏奖励</view>
              <view class="form-row">
                <view class="form-col">
                  <text class="col-label">邀请人获得机会</text>
                  <input
                    v-model.number="config.configValue.firstGame.inviterChances"
                    type="number"
                    class="number-input"
                    placeholder="0"
                  />
                </view>
              </view>
            </view>

            <view class="form-section">
              <view class="section-title">首次提现奖励</view>
              <view class="form-row">
                <view class="form-col">
                  <text class="col-label">邀请人获得碎片</text>
                  <input
                    v-model.number="config.configValue.firstWithdraw.inviterFragments"
                    type="number"
                    class="number-input"
                    placeholder="0"
                  />
                </view>
              </view>
            </view>
          </template>

          <!-- 首次登录奖励 -->
          <template v-else-if="config.configKey === 'first_login_reward'">
            <view class="form-row">
              <view class="form-col">
                <text class="col-label">新用户获得机会</text>
                <input
                  v-model.number="config.configValue.chances"
                  type="number"
                  class="number-input"
                  placeholder="0"
                />
              </view>
            </view>
          </template>

          <!-- 广告奖励配置 -->
          <template v-else-if="config.configKey === 'ad_reward'">
            <view class="form-row">
              <view class="form-col">
                <text class="col-label">每次观看获得碎片</text>
                <input
                  v-model.number="config.configValue.fragmentsPerAd"
                  type="number"
                  class="number-input"
                  placeholder="0"
                />
              </view>
              <view class="form-col">
                <text class="col-label">每次观看获得机会</text>
                <input
                  v-model.number="config.configValue.chancesPerAd"
                  type="number"
                  class="number-input"
                  placeholder="0"
                />
              </view>
            </view>
          </template>

          <!-- 提现配置 -->
          <template v-else-if="config.configKey === 'withdraw_config'">
            <view class="form-row">
              <view class="form-col">
                <text class="col-label">最小提现金额（元）</text>
                <input
                  v-model.number="config.configValue.minAmount"
                  type="digit"
                  class="number-input"
                  placeholder="0.00"
                />
              </view>
              <view class="form-col">
                <text class="col-label">最大提现金额（元）</text>
                <input
                  v-model.number="config.configValue.maxAmount"
                  type="digit"
                  class="number-input"
                  placeholder="0.00"
                />
              </view>
            </view>
            <view class="form-row">
              <view class="form-col">
                <text class="col-label">每日提现次数限制</text>
                <input
                  v-model.number="config.configValue.dailyLimit"
                  type="number"
                  class="number-input"
                  placeholder="0"
                />
              </view>
              <view class="form-col">
                <text class="col-label">每日提现金额上限（元）</text>
                <input
                  v-model.number="config.configValue.dailyAmountLimit"
                  type="digit"
                  class="number-input"
                  placeholder="0.00"
                />
              </view>
            </view>
          </template>

          <!-- 碎片兑换配置 -->
          <template v-else-if="config.configKey === 'fragment_exchange'">
            <view class="form-section">
              <view class="section-title">碎片兑换机会</view>
              <view class="form-row">
                <view class="form-col">
                  <text class="col-label">消耗碎片</text>
                  <input
                    v-model.number="config.configValue.toChances.fragmentCost"
                    type="number"
                    class="number-input"
                    placeholder="0"
                  />
                </view>
                <view class="form-col">
                  <text class="col-label">获得机会</text>
                  <input
                    v-model.number="config.configValue.toChances.chances"
                    type="number"
                    class="number-input"
                    placeholder="0"
                  />
                </view>
              </view>
            </view>

            <view class="form-section">
              <view class="section-title">碎片兑换现金</view>
              <view class="form-row">
                <view class="form-col">
                  <text class="col-label">消耗碎片</text>
                  <input
                    v-model.number="config.configValue.toCash.fragmentCost"
                    type="number"
                    class="number-input"
                    placeholder="0"
                  />
                </view>
                <view class="form-col">
                  <text class="col-label">获得现金（元）</text>
                  <input
                    v-model.number="config.configValue.toCash.cashAmount"
                    type="digit"
                    class="number-input"
                    placeholder="0.00"
                  />
                </view>
              </view>
            </view>
          </template>

          <!-- 机会获取配置 -->
          <template v-else-if="config.configKey === 'chance_acquisition'">
            <view class="form-row">
              <view class="form-col full">
                <text class="col-label">主要获取方式</text>
                <view class="radio-group">
                  <view
                    class="radio-item"
                    :class="{ active: config.configValue.primaryMethod === 'share' }"
                    @click="config.configValue.primaryMethod = 'share'"
                  >
                    <view class="radio-circle">
                      <view v-if="config.configValue.primaryMethod === 'share'" class="radio-dot"></view>
                    </view>
                    <text class="radio-label">分享获取</text>
                  </view>
                  <view
                    class="radio-item"
                    :class="{ active: config.configValue.primaryMethod === 'ad' }"
                    @click="config.configValue.primaryMethod = 'ad'"
                  >
                    <view class="radio-circle">
                      <view v-if="config.configValue.primaryMethod === 'ad'" class="radio-dot"></view>
                    </view>
                    <text class="radio-label">看广告获取</text>
                  </view>
                </view>
              </view>
            </view>
          </template>

          <!-- 审核模式配置 -->
          <template v-else-if="config.configKey === 'review_mode'">
            <view class="form-row">
              <view class="form-col full">
                <text class="col-label">审核模式开关</text>
                <view class="switch-desc">
                  开启后显示完整功能，关闭后显示简化版审核页面
                </view>
                <view class="switch-wrapper">
                  <text class="switch-label">{{ config.configValue.enabled ? '已开启' : '已关闭' }}</text>
                  <switch
                    :checked="config.configValue.enabled"
                    @change="(e: any) => config.configValue.enabled = e.detail.value"
                    color="#52c41a"
                  />
                </view>
              </view>
            </view>
          </template>

          <!-- 保存按钮 -->
          <view class="save-btn" @click="saveConfig(config)">
            <text class="save-text">保存配置</text>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { systemConfigApi, type SystemConfig } from '@/api'
import { showSuccessToast, showErrorToast, showLoadingToast, hideLoadingToast } from '@/utils/toast'

// 分类选项
const categories = [
  { label: '全部', value: 'all' },
  { label: '奖励', value: 'reward' },
  { label: '提现', value: 'withdraw' },
  { label: '兑换', value: 'exchange' },
  { label: '游戏', value: 'game' },
  { label: '系统', value: 'system' },
]

const currentCategory = ref('all')
const configList = ref<SystemConfig[]>([])

// 过滤后的配置
const filteredConfigs = computed(() => {
  if (currentCategory.value === 'all') {
    return configList.value
  }
  return configList.value.filter(c => c.category === currentCategory.value)
})

// 加载配置列表
const loadConfigs = async () => {
  try {
    showLoadingToast('加载中...')
    const response = await systemConfigApi.listConfigs({})
    configList.value = Array.isArray(response) ? response : []
    hideLoadingToast()
  } catch (error: any) {
    hideLoadingToast()
    showErrorToast(error.message || '加载配置失败')
  }
}

// 切换配置状态
const toggleConfigStatus = async (config: SystemConfig, isActive: boolean) => {
  try {
    config.isActive = isActive
    await systemConfigApi.updateConfig(config.configKey, { isActive })
    showSuccessToast(isActive ? '已启用' : '已禁用')
  } catch (error: any) {
    config.isActive = !isActive
    showErrorToast(error.message || '操作失败')
  }
}

// 保存配置
const saveConfig = async (config: SystemConfig) => {
  try {
    showLoadingToast('保存中...')
    await systemConfigApi.updateConfig(config.configKey, {
      configValue: config.configValue,
    })
    hideLoadingToast()
    showSuccessToast('保存成功')
  } catch (error: any) {
    hideLoadingToast()
    showErrorToast(error.message || '保存失败')
  }
}

// 页面加载
onMounted(() => {
  loadConfigs()
})
</script>

<style lang="scss" scoped>
.system-config-page {
  min-height: 100vh;
  background-color: #f5f5f5;
  padding-bottom: 40rpx;
}

.page-header {
  background: linear-gradient(135deg, #52c41a 0%, #73d13d 100%);
  padding: 40rpx 32rpx;
}

.page-title {
  font-size: 40rpx;
  font-weight: bold;
  color: #ffffff;
}

// 分类标签
.category-tabs {
  background-color: #ffffff;
  padding: 24rpx 0;
  border-bottom: 1rpx solid #f0f0f0;
}

.tabs-scroll {
  white-space: nowrap;
  padding: 0 32rpx;
}

.tab-item {
  display: inline-block;
  padding: 16rpx 32rpx;
  margin-right: 16rpx;
  background-color: #f5f5f5;
  border-radius: 32rpx;
  font-size: 28rpx;
  color: #666666;
  transition: all 0.3s;

  &.active {
    background: linear-gradient(135deg, #52c41a 0%, #73d13d 100%);
    color: #ffffff;
  }
}

// 配置列表
.config-list {
  padding: 32rpx;
}

.config-card {
  background-color: #ffffff;
  border-radius: 16rpx;
  padding: 32rpx;
  margin-bottom: 24rpx;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.06);
}

.config-header {
  margin-bottom: 24rpx;
  padding-bottom: 24rpx;
  border-bottom: 1rpx solid #f0f0f0;
}

.config-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16rpx;
}

.config-name {
  font-size: 32rpx;
  font-weight: bold;
  color: #333333;
}

.config-key {
  font-size: 24rpx;
  color: #999999;
  margin-bottom: 8rpx;
  display: block;
}

.config-desc {
  font-size: 26rpx;
  color: #666666;
  line-height: 1.6;
}

// 配置表单
.config-form {
  margin-top: 24rpx;
}

// 签到奖励样式
.reward-list {
  background-color: #f8f8f8;
  border-radius: 12rpx;
  padding: 24rpx;
}

.reward-header {
  margin-bottom: 20rpx;
}

.reward-title {
  font-size: 28rpx;
  font-weight: bold;
  color: #333333;
}

.reward-item {
  display: flex;
  align-items: center;
  padding: 20rpx 0;
  border-bottom: 1rpx solid #eeeeee;

  &:last-child {
    border-bottom: none;
  }
}

.day-label {
  width: 120rpx;
  font-size: 28rpx;
  color: #52c41a;
  font-weight: 500;
}

.reward-inputs {
  flex: 1;
  display: flex;
  gap: 20rpx;
}

.input-group {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 12rpx;
}

.input-label {
  font-size: 26rpx;
  color: #666666;
  width: 60rpx;
}

// 通用表单样式
.form-section {
  margin-bottom: 32rpx;

  &:last-child {
    margin-bottom: 0;
  }
}

.section-title {
  font-size: 28rpx;
  font-weight: bold;
  color: #333333;
  margin-bottom: 20rpx;
  padding-left: 16rpx;
  border-left: 6rpx solid #52c41a;
}

.form-row {
  display: flex;
  gap: 24rpx;
  margin-bottom: 24rpx;

  &:last-child {
    margin-bottom: 0;
  }
}

.form-col {
  flex: 1;

  &.full {
    flex: 1;
    width: 100%;
  }
}

.col-label {
  font-size: 26rpx;
  color: #666666;
  margin-bottom: 12rpx;
  display: block;
}

.number-input {
  width: 100%;
  height: 80rpx;
  padding: 0 24rpx;
  background-color: #f5f5f5;
  border-radius: 8rpx;
  font-size: 28rpx;
  color: #333333;
  text-align: center;
}

// 单选按钮组
.radio-group {
  display: flex;
  gap: 32rpx;
  margin-top: 16rpx;
}

.radio-item {
  display: flex;
  align-items: center;
  gap: 12rpx;
  padding: 16rpx 24rpx;
  background-color: #f5f5f5;
  border-radius: 8rpx;
  cursor: pointer;

  &.active {
    background-color: #f6ffed;
    border: 2rpx solid #52c41a;
  }
}

.radio-circle {
  width: 36rpx;
  height: 36rpx;
  border: 2rpx solid #d9d9d9;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;

  .radio-dot {
    width: 20rpx;
    height: 20rpx;
    background-color: #52c41a;
    border-radius: 50%;
  }
}

.radio-label {
  font-size: 28rpx;
  color: #333333;
}

// 开关描述
.switch-desc {
  font-size: 24rpx;
  color: #999999;
  margin-bottom: 16rpx;
}

.switch-wrapper {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20rpx 24rpx;
  background-color: #f5f5f5;
  border-radius: 8rpx;
}

.switch-label {
  font-size: 28rpx;
  color: #333333;
}

// 保存按钮
.save-btn {
  margin-top: 40rpx;
  padding: 28rpx 0;
  background: linear-gradient(135deg, #52c41a 0%, #73d13d 100%);
  border-radius: 12rpx;
  text-align: center;
}

.save-text {
  font-size: 32rpx;
  font-weight: bold;
  color: #ffffff;
}
</style>
