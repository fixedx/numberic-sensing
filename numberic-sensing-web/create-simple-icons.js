const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const outputDir = path.join(__dirname, 'src/static/tabbar');

// 确保目录存在
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

// 颜色定义
const inactiveColor = '#999999';
const activeColor = '#52c41a';

// 创建游戏图标（数字图案）
async function createGameIcon(color, filename) {
  const svg = `
    <svg width="81" height="81" xmlns="http://www.w3.org/2000/svg">
      <rect width="81" height="81" fill="transparent"/>
      <circle cx="40.5" cy="40.5" r="30" fill="${color}" opacity="0.2"/>
      <text x="40.5" y="56" font-family="Arial, sans-serif" font-size="36" font-weight="bold" fill="${color}" text-anchor="middle">?</text>
    </svg>
  `;
  
  await sharp(Buffer.from(svg))
    .png()
    .toFile(path.join(outputDir, filename));
}

// 创建我的图标（人物图案）
async function createMineIcon(color, filename) {
  const svg = `
    <svg width="81" height="81" xmlns="http://www.w3.org/2000/svg">
      <rect width="81" height="81" fill="transparent"/>
      <circle cx="40.5" cy="28" r="10" fill="${color}"/>
      <path d="M 25 50 Q 25 40 40.5 40 Q 56 40 56 50 L 56 65 L 25 65 Z" fill="${color}"/>
    </svg>
  `;
  
  await sharp(Buffer.from(svg))
    .png()
    .toFile(path.join(outputDir, filename));
}

// 生成所有图标
async function generateAllIcons() {
  console.log('开始生成 TabBar 图标...');
  
  // 游戏图标
  await createGameIcon(inactiveColor, 'game.png');
  console.log('✓ game.png');
  
  await createGameIcon(activeColor, 'game-active.png');
  console.log('✓ game-active.png');
  
  // 我的图标
  await createMineIcon(inactiveColor, 'mine.png');
  console.log('✓ mine.png');
  
  await createMineIcon(activeColor, 'mine-active.png');
  console.log('✓ mine-active.png');
  
  console.log('\n所有图标生成完成！');
  console.log('输出目录:', outputDir);
}

generateAllIcons().catch(console.error);
