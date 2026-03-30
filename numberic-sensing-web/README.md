# 数字感应 Web 开发规范

## 项目概述

基于 uni-app + Vue 3 + TypeScript 的前端基础框架，支持微信小程序和H5多端开发。

## 技术栈

- **框架**: uni-app 3.x
- **前端框架**: Vue 3 Composition API
- **语言**: TypeScript
- **样式**: SCSS + uni.scss
- **UI组件**: wot-design-uni
- **构建**: Vite 5.x
- **包管理**: pnpm

---

## 快速开始

### 安装依赖

```bash
pnpm install
```

### 开发环境运行

```bash
# H5开发
pnpm run dev:h5

# 微信小程序开发
pnpm run dev:mp-weixin
```

### 生产构建

```bash
# H5生产构建
pnpm run build:h5

# 微信小程序生产构建
pnpm run build:mp-weixin
```

---

## 核心开发规范

### ⚠️ 优先使用系统配置，禁止硬编码

**所有业务相关的数值、限额、奖励参数等必须从系统配置中动态获取，禁止硬编码。**

#### 系统配置表（system_config）

| 配置Key | 说明 | 示例字段 |
|---------|------|----------|
| `sign_in_reward` | 签到奖励配置 | dailyFragments, dailyChances, consecutiveDays |
| `share_reward` | 分享奖励配置 | friendRegister, firstGame, firstWithdraw |
| `game_reward` | 游戏奖励配置 | baseReward.min/max, guessBonus |
| `ad_reward` | 广告奖励配置 | dailyLimit, fragmentsPerAd |
| `withdraw_config` | 提现配置 | minAmount, maxAmount, dailyLimit, dailyAmountLimit, feeRate |
| `fragment_exchange` | 碎片兑换配置 | toChances, toCash |

#### 使用示例

```typescript
// ❌ 错误：硬编码
const minWithdrawAmount = 10;
const maxWithdrawAmount = 100;

// ✅ 正确：从系统配置 API 获取
import { systemConfigApi } from '@/api';

const config = await systemConfigApi.getPublicConfig('withdraw_config');
const minAmount = config?.minAmount || 10; // 提供默认值
const maxAmount = config?.maxAmount || 100;
```

#### 配置调用规则

1. 普通用户页面：使用 `systemConfigApi.getPublicConfig(key)`（无需登录）
2. 管理员页面：使用 `systemConfigApi.getConfig(key)`（需要管理员权限）
3. 在组件 `onMounted` 或页面 `onLoad` 时加载配置
4. 所有配置都应提供默认值作为降级

#### 为什么重要

- 运营人员可在后台修改参数，无需发版
- 避免前后端不一致导致的BUG
- 便于A/B测试和动态调整策略
- 减少代码重复和维护成本

### 1. 样式规范

### 1. 目录结构规范

```
src/
├── api/                        # API接口定义
│   ├── auth.ts                # 认证接口
│   └── index.ts               # 导出汇总
├── components/                 # 公共组件（强制）
├── pages/                      # 页面
│   ├── index/                 # 首页
│   └── login/                 # 登录页
├── static/                     # 静态资源
├── utils/                      # 工具函数（强制）
│   ├── request.ts             # 请求封装
│   └── toast.ts               # 提示封装
├── App.vue                     # 应用入口
├── main.ts                     # 主入口
├── pages.json                  # 页面配置
├── manifest.json              # 应用配置
└── uni.scss                    # 主题变量
```

### 2. 样式规范 ⭐

**使用 SCSS 编写样式，通过 uni.scss 中的主题变量保持一致性**：

```vue
<!-- ✅ 正确：使用 SCSS 和主题变量 -->
<template>
  <view class="container">
    <text class="title">标题</text>
    <text class="subtitle">副标题</text>
  </view>
</template>

<style lang="scss" scoped>
.container {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 32rpx;
  background-color: $uni-bg-color;
  border-radius: 16rpx;
}

.title {
  font-size: 36rpx;
  font-weight: bold;
  color: $uni-text-color;
}

.subtitle {
  font-size: 28rpx;
  color: $uni-text-color-secondary;
}
</style>
```

**主题色变量（清新绿色系）**：

| 颜色层级 | SCSS 变量 | 色值 | 用途 |
|---------|-----------|------|------|
| 主题绿 | `$uni-color-primary` | #52c41a | 主要按钮、重点内容 |
| 浅绿 | `$uni-color-primary-light` | #95de64 | hover 状态 |
| 更浅绿 | `$uni-color-primary-lighter` | #d9f7be | 背景色、标签 |

**文本颜色**：

| 类型 | SCSS 变量 | 色值 | 用途 |
|------|-----------|------|------|
| 主要文本 | `$uni-text-color` | #333333 | 标题、重要内容 |
| 次要文本 | `$uni-text-color-secondary` | #666666 | 正文、描述 |
| 辅助文本 | `$uni-text-color-tertiary` | #999999 | 提示、说明 |

**背景颜色**：

| 类型 | SCSS 变量 | 色值 | 用途 |
|------|-----------|------|------|
| 主背景 | `$uni-bg-color` | #ffffff | 页面主背景 |
| 次背景 | `$uni-bg-color-grey` | #f5f5f5 | 区域划分背景 |

### 3. 文件组织规范 ⭐

**公共组件**：必须放在 `src/components/`

```
src/components/UserCard/index.vue     ✅
src/components/LoadingSpinner/index.vue ✅
```

**页面组件**：必须放在 `pages/[page-name]/components/`

```
src/pages/user-profile/components/ProfileHeader.vue  ✅
src/pages/product-list/components/ProductFilter.vue  ✅
```

**判断标准**：
- 多个页面使用 → `src/components/`
- 单个页面使用 → `pages/[page-name]/components/`

**工具函数**：必须放在 `src/utils/`

### 4. Toast 工具函数规范 ⚠️

**必须使用正确的 toast 函数名称**：

```typescript
// ✅ 正确：使用完整的函数名
import { showSuccessToast, showErrorToast, showLoadingToast, hideLoadingToast } from '@/utils/toast'

// 使用示例
const submitForm = async () => {
  try {
    showLoadingToast('提交中...')
    await api.submit(data)
    hideLoadingToast()
    showSuccessToast('提交成功')
  } catch (error) {
    hideLoadingToast()
    showErrorToast(error.message)
  }
}

// ❌ 错误：使用不存在的简短函数名
import { showLoading, hideLoading } from '@/utils/toast'  // 这些函数不存在！
```

**toast.ts 导出的函数列表**：
- `showSuccessToast(title, duration?)` - 成功提示
- `showErrorToast(title, duration?)` - 错误提示
- `showLoadingToast(title?, mask?)` - 显示加载中
- `hideLoadingToast()` - 隐藏加载中

**⚠️ 常见错误**：
- 导入 `showLoading` 而不是 `showLoadingToast` ❌
- 导入 `hideLoading` 而不是 `hideLoadingToast` ❌

### 5. 文件长度规范 ⭐

**单个文件代码不要超过 500 行，超过需要拆分**：

**拆分方式**：
1. 提取子组件到 `components/` 目录
2. 提取逻辑到 `composables/` (如 `useUserProfile.ts`)
3. 提取工具函数到 `utils/` 目录

### 6. 组件开发规范

```vue
<template>
  <view class="user-card">
    <text class="user-card__name">{{ name }}</text>
  </view>
</template>

<script setup lang="ts">
// Props
interface Props {
  name: string
  age?: number
}
const props = withDefaults(defineProps<Props>(), {
  age: 0
})

// Emits
interface Emits {
  (e: 'click', id: string): void
}
const emit = defineEmits<Emits>()

// 方法
const handleClick = () => {
  emit('click', '123')
}
</script>

<style lang="scss" scoped>
.user-card {
  padding: 32rpx;
  
  &__name {
    font-size: 32rpx;
    color: $uni-text-color;
  }
}
</style>
```

### 7. API 请求规范

**模块化管理**：

```typescript
// api/auth.ts
import { get, post } from '@/utils/request'

export interface WechatLoginDto {
  code: string
}

export interface LoginResponse {
  token: string
  userId: string
}

export const authApi = {
  // 微信登录
  wechatLogin(data: WechatLoginDto) {
    return post<LoginResponse>('/auth/wechat-login', data, {
      showLoading: true,
      showError: true
    })
  },
  
  // 获取用户信息
  getUserProfile() {
    return get<UserInfo>('/auth/profile')
  }
}

// api/index.ts
export * from './auth'
```

### 8. 页面开发规范

```vue
<template>
  <view class="page-container">
    <text class="title">{{ title }}</text>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { onLoad } from '@dcloudio/uni-app'

const title = ref('页面标题')

onLoad((options) => {
  console.log('页面参数:', options)
})

onMounted(() => {
  // 初始化
})
</script>

<style lang="scss" scoped>
.page-container {
  padding: 32rpx;
  background-color: $uni-bg-color;
  min-height: 100vh;
}

.title {
  font-size: 36rpx;
  font-weight: bold;
  color: $uni-text-color;
}
</style>
```

### 9. 路由导航

```typescript
// 跳转页面
uni.navigateTo({ url: '/pages/detail/index?id=123' })

// 替换当前页
uni.redirectTo({ url: '/pages/login/index' })

// 重启到首页
uni.reLaunch({ url: '/pages/index/index' })

// 返回
uni.navigateBack({ delta: 1 })
```

### 10. 命名规范

| 类型 | 规范 | 示例 |
|------|------|------|
| 页面目录 | kebab-case | `user-profile/` |
| 组件目录 | PascalCase | `UserCard/` |
| 文件名 | kebab-case | `user-api.ts` |
| 函数 | camelCase | `formatDate()` |

---

## 已实现功能

### 认证模块

**功能**：
- 微信登录
- 用户信息获取
- Token 管理

**相关页面**：
- [pages/login/index.vue](pages/login/index.vue) - 登录页
- [pages/index/index.vue](pages/index/index.vue) - 首页

**API**：
- `POST /api/auth/wechat-login` - 微信登录
- `GET /api/auth/profile` - 获取用户信息

---

## 工具函数

### 提示工具

```typescript
import { showSuccessToast, showErrorToast } from '@/utils/toast'

// 成功提示
showSuccessToast('操作成功')

// 错误提示
showErrorToast('操作失败')
```

### 加载提示

```typescript
import { showLoading, hideLoading } from '@/utils/toast'

showLoading('加载中...')
// ... 异步操作
hideLoading()
```

### 本地存储

```typescript
// 存储
uni.setStorageSync('token', 'xxx')

// 获取
const token = uni.getStorageSync('token')

// 删除
uni.removeStorageSync('token')
```

---

## 环境配置

### manifest.json

配置小程序 appid、应用名称等：

```json
{
  "name": "luckyer",
  "appid": "__UNI__XXXXXX",
  "mp-weixin": {
    "appid": "your-wechat-appid"
  }
}
```

### pages.json

配置页面路由和导航栏：

```json
{
  "pages": [
    {
      "path": "pages/login/index",
      "style": {
        "navigationBarTitleText": "登录",
        "navigationStyle": "custom"
      }
    },
    {
      "path": "pages/index/index",
      "style": {
        "navigationBarTitleText": "首页"
      }
    }
  ]
}
```

---

## 注意事项

1. **样式规范**：必须使用 SCSS 和 uni.scss 主题变量，禁止硬编码颜色

2. **文件组织**：公共组件放 `components/`，页面私有组件放页面内的 `components/`

3. **文件长度**：单文件不超过 500 行，合理拆分组件和逻辑

4. **API 调用**：使用封装的 request 工具，不要直接使用 `uni.request`

5. **路径别名**：使用 `@/` 作为 src 目录的别名

---

最后更新：2025-12-27
