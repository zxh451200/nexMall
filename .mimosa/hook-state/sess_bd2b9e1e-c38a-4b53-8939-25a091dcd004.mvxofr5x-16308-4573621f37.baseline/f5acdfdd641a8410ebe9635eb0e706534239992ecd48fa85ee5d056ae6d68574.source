/// <reference types="@tarojs/taro" />

/** 构建时由 config/index.ts 注入；空串表示使用运行时兜底地址。 */
declare const __API_BASE__: string

declare namespace NodeJS {
  interface ProcessEnv {
    TARO_ENV: 'weapp' | 'h5' | 'alipay' | 'swan' | 'tt' | 'qq' | 'jd'
    TARO_APP_API_BASE?: string
    TARO_APP_PROXY?: string
    NODE_ENV: 'development' | 'production'
  }
}
