# TabBar 图标说明

## 已生成的图标

本目录包含小程序底部导航栏（TabBar）的图标文件：

### 图标列表
- `game.png` - 游戏图标（未激活，灰色）
- `game-active.png` - 游戏图标（激活，绿色）
- `tasks.png` - 任务图标（未激活，灰色）
- `tasks-active.png` - 任务图标（激活，绿色）
- `mine.png` - 我的图标（未激活，灰色）
- `mine-active.png` - 我的图标（激活，绿色）

### 图标规格
- **尺寸**: 81x81 像素
- **格式**: PNG
- **颜色**:
  - 未激活: #999999（灰色）
  - 激活: #52c41a（清新绿）

### 重新生成图标

如果需要修改图标，运行：

```bash
cd src/static/tabbar
node create-icons-sharp.js
```

### 自定义图标

编辑 `create-icons-sharp.js` 文件，修改以下内容：
- `emoji` - 更改显示的表情符号
- `color` - 更改颜色
- `size` - 更改尺寸

### 依赖
- sharp: 用于生成 PNG 图标（已安装为开发依赖）
