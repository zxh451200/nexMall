import Taro from '@tarojs/taro'

export function isWeapp(): boolean {
  return process.env.TARO_ENV === 'weapp'
}

/** 微信静默登录凭证；H5/支付宝端返回 null，由页面引导邮箱登录。 */
export async function platformLoginCode(): Promise<string | null> {
  if (!isWeapp()) return null
  try {
    const res = await Taro.login()
    return res.code || null
  } catch {
    return null
  }
}

export async function enableShareMenu(): Promise<void> {
  if (!isWeapp()) return
  try {
    await Taro.showShareMenu({ withShareTicket: true })
  } catch {
    // 分享菜单在部分基础库不可用，不影响浏览
  }
}
