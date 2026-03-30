# 数字感应 Server 开发规范

## 项目概述

基于 NestJS + TypeORM + PostgreSQL 的后端基础框架，提供统一的认证、数据访问、事务管理等基础能力。

## ⚠️ 错误处理规则（重要）

**业务代码中的 try-catch 块必须向外抛出错误，让全局异常过滤器统一处理。**

### 核心原则

1. **不在 catch 块中调用 `logger.error()`** - 全局异常过滤器会自动记录详细日志
2. **不可恢复的错误必须向外抛出** - 让全局过滤器统一处理和通知
3. **只有可恢复的错误才在本地处理** - 如降级、重试、提供默认值

### 代码示例

```typescript
// ❌ 错误做法：消化错误
try {
  await this.userRepository.save(user);
} catch (error) {
  return null; // 错误信息丢失
}

// ❌ 错误做法：记录后抛出（重复记录）
try {
  await this.userRepository.save(user);
} catch (error) {
  this.logger.error('保存失败', error); // 多余！全局过滤器会记录
  throw error;
}

// ✅ 正确做法1：直接抛出（最推荐）
async saveUser(user: UserEntity) {
  return await this.userRepository.save(user);
}

// ✅ 正确做法2：包装错误信息
try {
  await this.userRepository.save(user);
} catch (error) {
  throw new BadRequestException(`保存失败: ${error.message}`);
}

// ✅ 正确做法3：可恢复的错误才本地处理
try {
  const balance = await this.balanceRepository.findByUserId(userId);
  return balance;
} catch (error) {
  if (error.code === 'NOT_FOUND') {
    return this.balanceRepository.create({ userId, balance: 0 });
  }
  throw error;
}
```

详见：[ERROR_HANDLING_BEST_PRACTICES.md](ERROR_HANDLING_BEST_PRACTICES.md)

---

## 📚 文档导航

- **[Docker 部署指南](./DOCKER_DEPLOY.md)** - 生产环境部署、问题排查
- **[错误处理最佳实践](./ERROR_HANDLING_BEST_PRACTICES.md)** - 错误处理规范、通知集成
- **[开发规范](#核心开发规范)** - 编码规范、最佳实践

## 技术栈

- **框架**: NestJS v10+
- **数据库**: PostgreSQL
- **ORM**: TypeORM
- **认证**: JWT + Passport
- **上下文管理**: nestjs-cls v6.1.0
- **包管理**: pnpm

---

## 快速开始

### 本地开发

#### 1. 安装依赖
```bash
pnpm install
```

#### 2. 配置环境变量
```bash
# 复制环境配置模板
cp .env.example .env
cp .env.example .env.development

# 编辑开发环境配置
vim .env.development
```

**重要配置项**：
```bash
DB_HOST=localhost              # 本地开发使用localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=your_password
DB_DATABASE=luckyer
```

#### 3. 初始化数据库

1. 创建数据库：
```bash
psql -U postgres -c "CREATE DATABASE luckyer;"
```

2. 启动服务（会自动创建表结构）：
```bash
pnpm run start:dev
```

### Docker 部署

**详细部署步骤请参考：[DOCKER_DEPLOY.md](./DOCKER_DEPLOY.md)**

快速部署命令：
```bash
# 1. 配置环境变量（注意：DB_HOST使用Docker服务名）
cp .env.example .env.production

# 2. 上传证书文件到服务器
scp certs/*.pem ubuntu@server:/home/ubuntu/production/certs/

# 3. 构建和启动
export ENV=production
export TIMESTAMP=$(date +%Y%m%d%H%M%S)
docker-compose up -d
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
private readonly MIN_WITHDRAW = 10;
if (amount < 10) throw new Error('金额不能少于10元');

// ✅ 正确：从系统配置获取
constructor(private systemConfigService: SystemConfigService) {}

const config = await this.systemConfigService.getConfig('withdraw_config');
const minAmount = config.minAmount || 10; // 提供默认值作为降级
if (amount < minAmount) throw new Error(`金额不能少于${minAmount}元`);
```

#### 配置调用规则

1. Service层注入 `SystemConfigService`
2. 调用 `await this.systemConfigService.getConfig<T>(key)`
3. 所有配置都应提供默认值作为降级
4. **DTO验证装饰器（@Min, @Max）移除，改为Service层验证**

#### 为什么重要

- 运营人员可在后台修改参数，无需发版
- 避免前后端不一致导致的BUG
- 便于A/B测试和动态调整策略
- 减少代码重复和维护成本

### 1. 目录结构规范

```
src/
├── common/                      # 公共模块
│   ├── decorators/             # 装饰器（如 @Transactional）
│   ├── entities/               # 基础实体类（BaseEntity）
│   ├── filters/                # 异常过滤器
│   ├── interceptors/           # 拦截器
│   ├── interfaces/             # 接口定义
│   ├── middleware/             # 中间件（Auth中间件）
│   ├── repositories/           # 基础仓储类（BaseRepository）
│   └── services/               # 公共服务（UserContextService）
├── config/                     # 配置文件
│   └── database.config.ts     # 数据库配置
├── modules/                    # 业务模块
│   └── auth/                  # 认证模块（微信登录、JWT）
│       ├── entities/          # UserEntity
│       ├── repositories/      # UserRepository
│       ├── dto/               # WechatLoginDto
│       ├── auth.controller.ts
│       ├── auth.service.ts
│       └── auth.module.ts
└── utils/                      # 工具类
    ├── snowflake.util.ts      # 雪花ID生成器
    ├── crypto.util.ts         # 加密工具
    └── jwt.util.ts            # JWT工具
```

### 2. 路径别名

**必须使用 `@` 路径别名**，禁止相对路径：

```typescript
// ✅ 正确
import { BaseEntity } from '@/common/entities/base.entity';
import { UserContextService } from '@/common/services/user-context.service';

// ❌ 错误
import { BaseEntity } from '../../../common/entities/base.entity';
```

### 3. 实体类规范

**所有实体必须继承 BaseEntity**：

```typescript
import { Entity, Column } from 'typeorm';
import { BaseEntity } from '@/common/entities/base.entity';

@Entity('demo')
export class DemoEntity extends BaseEntity {
  @Column({ type: 'text', comment: '标题' })
  title: string;
  
  @Column({ type: 'jsonb', nullable: true, comment: '元数据' })
  metadata?: Record<string, any>;
}
```

**BaseEntity 自动提供的字段**：
- `id` - 16位雪花ID（自动生成）
- `is_active` - 是否激活（默认true）
- `created_by` - 创建人ID（自动填充）
- `created_at` - 创建时间（UTC，自动填充）
- `updated_by` - 更新人ID（自动填充）
- `updated_at` - 更新时间（UTC，自动填充）
- `is_delete` - 软删除标记（默认false）

**字段类型规范**：

| 类型 | TypeORM 类型 | 说明 |
|------|-------------|------|
| 字符串 | `text` | 统一使用 text，不用 varchar |
| 时间 | `timestamp with time zone` | UTC时间 |
| JSON | `jsonb` | 支持索引和查询 |
| 布尔 | `boolean` | - |
| 数字 | `integer`/`bigint`/`decimal` | 按需选择 |

### 4. Repository 规范

**所有 Repository 必须继承 BaseRepository**：

```typescript
import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { BaseRepository } from '@/common/repositories/base.repository';
import { DemoEntity } from '../entities/demo.entity';
import { UserContextService } from '@/common/services/user-context.service';

@Injectable()
export class DemoRepository extends BaseRepository<DemoEntity> {
  constructor(
    private dataSource: DataSource,
    private userCtx: UserContextService,
  ) {
    super(DemoEntity, dataSource.createEntityManager());
    this.setUserContextService(userCtx);  // ⚠️ 必须调用
  }

  // 自定义查询
  async findByTitle(title: string) {
    return this.getQuery()
      .where('entity.title = :title', { title })
      .getMany();
  }
}
```

**BaseRepository 常用方法**（默认按ID降序、自动过滤软删除）：

- `getQuery()` - 基础查询（过滤软删除）
- `getQueryWithActive()` - 查询激活记录
- `getQueryWithMyData()` - 查询当前用户创建的数据
- `findAllActive()` - 查询所有激活记录
- `findOneById(id)` - 根据ID查询
- `paginate(page, pageSize, options?)` - 分页查询
- `softRemoveById(id)` - 软删除
- `restoreById(id)` - 恢复软删除

### 5. 用户上下文规范

**禁止手动传递 userId 参数**，使用 UserContextService：

```typescript
import { Injectable } from '@nestjs/common';
import { UserContextService } from '@/common/services/user-context.service';

@Injectable()
export class DemoService {
  constructor(
    private userContextService: UserContextService,
  ) {}

  async doSomething() {
    // 获取当前用户ID（必存在）
    const userId = this.userContextService.getCurrentUserId();
    
    // 获取当前用户ID（可为null）
    const userIdOrNull = this.userContextService.getCurrentUserIdOrNull();
    
    // 权限检查
    const hasAdmin = this.userContextService.hasRole('admin');
  }
}
```

### 6. 事务管理

使用 `@Transactional()` 装饰器：

```typescript
import { Transactional } from '@/common/decorators/transaction.decorator';

@Injectable()
export class DemoService {
  constructor(
    private demoRepository: DemoRepository,
    private dataSource: DataSource,  // ⚠️ 必须注入
  ) {}

  @Transactional()
  async create(dto: CreateDemoDto): Promise<string> {
    const demo = this.demoRepository.create(dto);
    const saved = await this.demoRepository.save(demo);
    return saved.id;
  }
}
```

### 7. 响应格式

Controller 直接返回数据，拦截器自动包装为：

```json
{
  "code": 200,
  "data": { "id": "1234567890123456" },
  "message": "success"
}
```

### 8. 命名规范

| 类型 | 规范 | 示例 |
|------|------|------|
| 类名 | PascalCase | `DemoEntity`, `DemoService` |
| 文件名 | kebab-case | `demo.entity.ts` |
| 变量/方法 | camelCase | `userId`, `findAll()` |
| 数据库表/字段 | snake_case | `demo`, `user_id` |

---

## 已实现功能

### 认证模块（Auth）

**功能**：
- 微信登录（openid）
- JWT Token 生成与验证
- 用户上下文管理

**API 接口**：
- `POST /api/auth/wechat-login` - 微信登录
- `GET /api/auth/profile` - 获取用户信息

---

## 工具类

### 雪花ID生成器

```typescript
import { generateSnowflakeId } from '@/utils/snowflake.util';

const id = generateSnowflakeId(); // 生成16位ID字符串
```

### JWT工具

```typescript
import { JwtUtil } from '@/utils/jwt.util';

// 生成Token
const token = JwtUtil.sign({ userId: '123' });

// 验证Token
const payload = JwtUtil.verify(token);
```

### 加密工具

```typescript
import { CryptoUtil } from '@/utils/crypto.util';

// 密码加密
const hash = await CryptoUtil.hashPassword('password');

// 密码验证
const isValid = await CryptoUtil.comparePassword('password', hash);

// AES加密/解密
const encrypted = CryptoUtil.encrypt('data');
const decrypted = CryptoUtil.decrypt(encrypted);
```

---

## 开发命令

```bash
# 开发环境启动
pnpm run start:dev

# 生产构建
pnpm run build

# 生产环境启动
pnpm run start:prod

# 运行测试
pnpm run test
```

---

## 环境变量

```env
# 数据库配置
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=postgres
DB_DATABASE=luckyer

# JWT配置
JWT_SECRET=your-secret-key

# 微信小程序配置
WECHAT_APP_ID=your-wechat-app-id
WECHAT_APP_SECRET=your-wechat-app-secret

# 环境
NODE_ENV=development
```

---

## 注意事项

1. **终端使用规范**：由于前后端在同一目录，运行命令时建议使用不同终端
   - Terminal 1: 后端服务（`pnpm run start:dev`）
   - Terminal 2: 前端服务
   - Terminal 3: 测试和数据库操作

2. **路径别名**：始终使用 `@` 路径别名，不要使用相对路径

3. **实体继承**：所有实体必须继承 `BaseEntity`

4. **Repository 继承**：所有 Repository 必须继承 `BaseRepository` 并调用 `setUserContextService`

5. **用户上下文**：使用 `UserContextService` 获取当前用户，不要手动传递 userId

---

最后更新：2025-12-27
