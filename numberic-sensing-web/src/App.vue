<script setup lang="ts">
import { onLaunch, onShow, onHide } from "@dcloudio/uni-app";

onLaunch((options: any) => {
  console.log("App Launch", options);
  
  // 处理小程序扫码场景
  // #ifdef MP-WEIXIN
  if (options.scene === 1047 || options.scene === 1048 || options.scene === 1049) {
    // 场景值：1047(扫小程序码), 1048(长按识别), 1049(手机短信)
    const query = options.query || {};
    const scene = query.scene || options.referrerInfo?.extraData?.scene;
    
    if (scene) {
      console.log('检测到邀请码:', scene);
      // 保存邀请码到本地
      uni.setStorageSync('inviteCode', scene);
    }
  }
  // #endif
});

onShow(() => {
  console.log("App Show");
});

onHide(() => {
  console.log("App Hide");
});
</script>

<style lang="scss">
/* uni-app 默认样式重置 */
page {
  background-color: #f5f5f5;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif;
  box-sizing: border-box;
}

/* 常用标签的 box-sizing */
view, text, button, input, textarea, image {
  box-sizing: border-box;
}
</style>
