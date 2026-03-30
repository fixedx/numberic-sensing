const fs = require('fs');
const sharp = require('sharp');

// 创建 SVG 图标
function createSVGIcon(color, emoji, size = 81) {
  const svg = `
    <svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
      <text 
        x="50%" 
        y="50%" 
        font-size="${size * 0.6}" 
        fill="${color}" 
        text-anchor="middle" 
        dominant-baseline="central"
        font-family="Arial, sans-serif"
      >${emoji}</text>
    </svg>
  `;
  return Buffer.from(svg);
}

// 将 SVG 转换为 PNG
async function createIcon(filename, color, emoji) {
  try {
    const svgBuffer = createSVGIcon(color, emoji);
    await sharp(svgBuffer)
      .png()
      .toFile(filename);
    console.log(`✓ Created: ${filename}`);
  } catch (error) {
    console.error(`✗ Failed to create ${filename}:`, error.message);
  }
}

async function main() {
  console.log('Creating tabBar icons...\n');
  
  try {
    // 游戏图标
    await createIcon('game.png', '#999999', '🎮');
    await createIcon('game-active.png', '#52c41a', '🎮');
    
    // 任务图标
    await createIcon('tasks.png', '#999999', '📋');
    await createIcon('tasks-active.png', '#52c41a', '📋');
    
    // 我的图标
    await createIcon('mine.png', '#999999', '👤');
    await createIcon('mine-active.png', '#52c41a', '👤');
    
    console.log('\n✅ All tabBar icons created successfully!');
    console.log('📁 Location: src/static/tabbar/\n');
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

main();
