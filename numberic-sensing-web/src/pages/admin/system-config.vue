<template>
  <view class="system-config-page">
    <!-- 导航栏 -->
    <view class="page-header">
      <text class="page-title">系统配置管理</text>
    </view>

    <!-- 配置列表 -->
    <view class="config-list">
      <view
        v-for="config in configList"
        :key="config.id"
        class="config-item"
        @click="handleEdit(config)"
      >
        <view class="config-header">
          <text class="config-name">{{ config.configName }}</text>
          <view :class="['config-status', config.isActive ? 'active' : 'inactive']">
            {{ config.isActive ? '启用' : '禁用' }}
          </view>
        </view>
        <text class="config-key">{{ config.configKey }}</text>
        <text class="config-desc">{{ config.description }}</text>
        <view class="config-value">
          <text class="value-label">配置值：</text>
          <text class="value-content">{{ formatValue(config.configValue) }}</text>
        </view>
        <view class="config-actions">
          <view class="action-btn edit-btn" @click.stop="handleEdit(config)">
            <text>编辑</text>
          </view>
          <view class="action-btn delete-btn" @click.stop="handleDelete(config.configKey)">
            <text>删除</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 添加按钮 -->
    <view class="add-button" @click="handleAdd">
      <text class="add-icon">+</text>
      <text>添加配置</text>
    </view>

    <!-- 编辑弹窗 -->
    <view v-if="showEditDialog" class="dialog-overlay" @click="closeEditDialog">
      <view class="dialog-content" @click.stop>
        <view class="dialog-header">
          <text class="dialog-title">{{ editMode === 'create' ? '添加配置' : '编辑配置' }}</text>
          <text class="dialog-close" @click="closeEditDialog">×</text>
        </view>

        <view class="dialog-body">
          <view class="form-item">
            <text class="form-label">配置键 *</text>
            <input
              v-model="editForm.configKey"
              class="form-input"
              placeholder="请输入配置键（如：sign_in_reward）"
              :disabled="editMode === 'edit'"
            />
          </view>

          <view class="form-item">
            <text class="form-label">配置名称 *</text>
            <input
              v-model="editForm.configName"
              class="form-input"
              placeholder="请输入配置名称（如：签到奖励）"
            />
          </view>

          <view class="form-item">
            <text class="form-label">配置值（JSON格式） *</text>
            <textarea
              :value="typeof editForm.configValue === 'string' ? editForm.configValue : JSON.stringify(editForm.configValue, null, 2)"
              @input="(e: any) => editForm.configValue = e.detail.value"
              class="form-textarea"
              placeholder="请输入JSON格式配置值，如：{chances: 3, fragments: 5}"
              :auto-height="true"
            />
          </view>

          <view class="form-item">
            <text class="form-label">配置描述</text>
            <textarea
              v-model="editForm.description"
              class="form-textarea"
              placeholder="请输入配置描述"
              :auto-height="true"
            />
          </view>

          <view class="form-item">
            <view class="form-switch">
              <text class="form-label">是否启用</text>
              <switch
                :checked="editForm.isActive"
                @change="handleSwitchChange"
                color="#52c41a"
              />
            </view>
          </view>
        </view>

        <view class="dialog-footer">
          <view class="dialog-btn cancel-btn" @click="closeEditDialog">
            <text>取消</text>
          </view>
          <view class="dialog-btn confirm-btn" @click="handleSubmit">
            <text>确定</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 删除确认弹窗 -->
    <view v-if="showDeleteDialog" class="dialog-overlay" @click="closeDeleteDialog">
      <view class="dialog-content confirm-dialog" @click.stop>
        <view class="dialog-header">
          <text class="dialog-title">确认删除</text>
        </view>
        <view class="dialog-body">
          <text class="confirm-text">确定要删除这个配置吗？此操作不可恢复。</text>
        </view>
        <view class="dialog-footer">
          <view class="dialog-btn cancel-btn" @click="closeDeleteDialog">
            <text>取消</text>
          </view>
          <view class="dialog-btn confirm-btn danger" @click="confirmDelete">
            <text>删除</text>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { onShareAppMessage } from '@dcloudio/uni-app'
import { systemConfigApi, type SystemConfig, type CreateSystemConfigDto } from '@/api'
import { showSuccessToast, showErrorToast, showLoadingToast, hideLoadingToast } from '@/utils/toast'
import { getShareConfig } from '@/utils/share-manager'

// 配置分享
onShareAppMessage(() => getShareConfig())

// 配置列表
const configList = ref<SystemConfig[]>([])

// 编辑弹窗
const showEditDialog = ref(false)
const editMode = ref<'create' | 'edit'>('create')
const editForm = ref<CreateSystemConfigDto & { configValue: string | Record<string, any> }>({
  configKey: '',
  configName: '',
  configValue: {},
  description: '',
  isActive: true,
})
const editConfigKey = ref('') // 保存编辑的配置键

// 删除确认弹窗
const showDeleteDialog = ref(false)
const deleteConfigKey = ref('') // 保存要删除的配置键

// 格式化配置值显示
const formatValue = (value: Record<string, any>) => {
  try {
    return JSON.stringify(value, null, 2)
  } catch {
    return String(value)
  }
}

// 加载配置列表
const loadConfigs = async () => {
  try {
    showLoadingToast('加载中...')
    const response = await systemConfigApi.listConfigs({})
    
    // response 已经是数据数组，不需要 .data
    configList.value = Array.isArray(response) ? response : []
    
    hideLoadingToast()
  } catch (error: any) {
    hideLoadingToast()
    showErrorToast(error.message || '加载配置失败')
  }
}

// 打开添加弹窗
const handleAdd = () => {
  editMode.value = 'create'
  editForm.value = {
    configKey: '',
    configName: '',
    configValue: {},
    description: '',
    isActive: true,
  }
  editConfigKey.value = ''
  showEditDialog.value = true
}

// 打开编辑弹窗
const handleEdit = (config: SystemConfig) => {
  editMode.value = 'edit'
  editForm.value = {
    configKey: config.configKey,
    configName: config.configName,
    configValue: config.configValue,
    description: config.description,
    isActive: config.isActive,
  }
  editConfigKey.value = config.configKey
  // 将配置值转为 JSON 字符串便于编辑
  if (typeof editForm.value.configValue === 'object') {
    editForm.value.configValue = JSON.stringify(editForm.value.configValue, null, 2) as any
  }
  showEditDialog.value = true
}

// 关闭编辑弹窗
const closeEditDialog = () => {
  showEditDialog.value = false
}

// 开关切换
const handleSwitchChange = (e: any) => {
  editForm.value.isActive = e.detail.value
}

// 提交表单
const handleSubmit = async () => {
  try {
    // 验证必填字段
    if (!editForm.value.configKey) {
      showErrorToast('请输入配置键')
      return
    }
    if (!editForm.value.configName) {
      showErrorToast('请输入配置名称')
      return
    }
    if (!editForm.value.configValue) {
      showErrorToast('请输入配置值')
      return
    }

    // 验证并解析 JSON
    let configValue: Record<string, any>
    try {
      if (typeof editForm.value.configValue === 'string') {
        configValue = JSON.parse(editForm.value.configValue)
      } else {
        configValue = editForm.value.configValue
      }
    } catch {
      showErrorToast('配置值必须是有效的JSON格式')
      return
    }

    showLoadingToast('提交中...')

    const submitData: any = {
      configName: editForm.value.configName,
      configValue,
      description: editForm.value.description,
      isActive: editForm.value.isActive,
    }

    if (editMode.value === 'create') {
      // 创建时需要 configKey
      submitData.configKey = editForm.value.configKey
      await systemConfigApi.createConfig(submitData)
      showSuccessToast('添加成功')
    } else {
      // 更新时不发送 configKey（通过 URL 参数传递）
      await systemConfigApi.updateConfig(editConfigKey.value, submitData)
      showSuccessToast('更新成功')
    }

    hideLoadingToast()
    closeEditDialog()
    loadConfigs()
  } catch (error: any) {
    hideLoadingToast()
    showErrorToast(error.message || '操作失败')
  }
}

// 打开删除确认弹窗
const handleDelete = (configKey: string) => {
  deleteConfigKey.value = configKey
  showDeleteDialog.value = true
}

// 关闭删除确认弹窗
const closeDeleteDialog = () => {
  showDeleteDialog.value = false
  deleteConfigKey.value = ''
}

// 确认删除
const confirmDelete = async () => {
  try {
    showLoadingToast('删除中...')
    await systemConfigApi.deleteConfig(deleteConfigKey.value)
    showSuccessToast('删除成功')
    hideLoadingToast()
    closeDeleteDialog()
    loadConfigs()
  } catch (error: any) {
    hideLoadingToast()
    showErrorToast(error.message || '删除失败')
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
  background-color: $uni-bg-color-grey;
  padding-bottom: 120rpx;
}

.page-header {
  background-color: $uni-bg-color;
  padding: 32rpx;
  border-bottom: 1rpx solid #f0f0f0;
}

.page-title {
  font-size: 36rpx;
  font-weight: bold;
  color: $uni-text-color;
}

.config-list {
  padding: 32rpx;
}

.config-item {
  background-color: $uni-bg-color;
  border-radius: 16rpx;
  padding: 32rpx;
  margin-bottom: 24rpx;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.05);
}

.config-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16rpx;
}

.config-name {
  font-size: 32rpx;
  font-weight: bold;
  color: $uni-text-color;
}

.config-status {
  padding: 8rpx 16rpx;
  border-radius: 8rpx;
  font-size: 24rpx;

  &.active {
    background-color: $uni-color-primary-lighter;
    color: $uni-color-primary;
  }

  &.inactive {
    background-color: #f5f5f5;
    color: $uni-text-color-tertiary;
  }
}

.config-key {
  font-size: 24rpx;
  color: $uni-text-color-secondary;
  margin-bottom: 12rpx;
  display: block;
}

.config-desc {
  font-size: 28rpx;
  color: $uni-text-color-tertiary;
  line-height: 1.6;
  margin-bottom: 16rpx;
  display: block;
}

.config-value {
  background-color: #f5f5f5;
  padding: 16rpx;
  border-radius: 8rpx;
  margin-bottom: 16rpx;
}

.value-label {
  font-size: 24rpx;
  color: $uni-text-color-secondary;
  display: block;
  margin-bottom: 8rpx;
}

.value-content {
  font-size: 24rpx;
  color: $uni-text-color;
  font-family: monospace;
  display: block;
  word-break: break-all;
}

.config-actions {
  display: flex;
  gap: 16rpx;
  margin-top: 16rpx;
}

.action-btn {
  flex: 1;
  padding: 16rpx;
  border-radius: 8rpx;
  text-align: center;
  font-size: 28rpx;

  &.edit-btn {
    background-color: $uni-color-primary-lighter;
    color: $uni-color-primary;
  }

  &.delete-btn {
    background-color: #fff1f0;
    color: $uni-color-error;
  }
}

.add-button {
  position: fixed;
  bottom: 48rpx;
  left: 32rpx;
  right: 32rpx;
  background-color: $uni-color-primary;
  color: white;
  padding: 32rpx;
  border-radius: 16rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16rpx;
  font-size: 32rpx;
  font-weight: bold;
  box-shadow: 0 4rpx 16rpx rgba(82, 196, 26, 0.3);
}

.add-icon {
  font-size: 40rpx;
  font-weight: bold;
}

.dialog-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
}

.dialog-content {
  width: 90%;
  max-height: 80%;
  background-color: $uni-bg-color;
  border-radius: 16rpx;
  overflow: hidden;
  display: flex;
  flex-direction: column;

  &.confirm-dialog {
    max-height: none;
  }
}

.dialog-header {
  padding: 32rpx;
  border-bottom: 1rpx solid #f0f0f0;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.dialog-title {
  font-size: 32rpx;
  font-weight: bold;
  color: $uni-text-color;
}

.dialog-close {
  font-size: 48rpx;
  color: $uni-text-color-tertiary;
  line-height: 1;
}

.dialog-body {
  flex: 1;
  overflow-y: auto;
  padding: 32rpx;
}

.form-item {
  margin-bottom: 32rpx;
}

.form-label {
  font-size: 28rpx;
  color: $uni-text-color-secondary;
  margin-bottom: 16rpx;
  display: block;
}

.form-input {
  width: 100%;
  padding: 24rpx;
  background-color: #f5f5f5;
  border-radius: 8rpx;
  font-size: 28rpx;
  color: $uni-text-color;
}

.form-textarea {
  width: 100%;
  min-height: 200rpx;
  padding: 24rpx;
  background-color: #f5f5f5;
  border-radius: 8rpx;
  font-size: 24rpx;
  color: $uni-text-color;
  font-family: monospace;
}

.form-switch {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.dialog-footer {
  padding: 32rpx;
  border-top: 1rpx solid #f0f0f0;
  display: flex;
  gap: 16rpx;
}

.dialog-btn {
  flex: 1;
  padding: 24rpx;
  border-radius: 8rpx;
  text-align: center;
  font-size: 28rpx;

  &.cancel-btn {
    background-color: #f5f5f5;
    color: $uni-text-color-secondary;
  }

  &.confirm-btn {
    background-color: $uni-color-primary;
    color: white;

    &.danger {
      background-color: $uni-color-error;
    }
  }
}

.confirm-text {
  font-size: 28rpx;
  color: $uni-text-color;
  line-height: 1.8;
}
</style>
