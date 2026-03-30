# Numberic Sensing

数字感知项目

## 项目结构

```
numberic-sensing/
├── numberic-sensing-server/  # NestJS 后端服务
├── numberic-sensing-web/     # 微信小程序前端
├── .github/workflows/        # CI/CD 配置
└── README.md
```

## 开发环境

- **test 分支**: 测试环境
- **main 分支**: 生产环境

## 部署

代码推送到 test 或 main 分支后，会自动触发部署。

## 技术栈

- 后端: NestJS + TypeScript
- 前端: Vue3 + TypeScript + UniApp
- 数据库: PostgreSQL
- 部署: Docker + Docker Compose
