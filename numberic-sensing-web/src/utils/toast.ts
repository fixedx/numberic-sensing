/**
 * Toast 提示工具函数
 */

export const showSuccessToast = (title: string, duration = 2000) => {
  uni.showToast({
    title,
    icon: 'success',
    duration
  })
}

export const showErrorToast = (title: string, duration = 2000) => {
  uni.showToast({
    title,
    icon: 'none',
    duration
  })
}

export const showLoadingToast = (title = '加载中...', mask = true) => {
  uni.showLoading({
    title,
    mask
  })
}

export const hideLoadingToast = () => {
  uni.hideLoading()
}
