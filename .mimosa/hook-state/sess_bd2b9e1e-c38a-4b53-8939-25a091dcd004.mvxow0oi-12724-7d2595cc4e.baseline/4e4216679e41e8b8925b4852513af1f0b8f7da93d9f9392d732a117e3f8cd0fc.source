export default defineAppConfig({
  pages: [
    'pages/home/index',
    'pages/category/index',
    'pages/search/index',
    'pages/cart/index',
    'pages/member/index',
    'pages/login/index',
  ],
  subPackages: [
    {
      root: 'subpackages/product',
      pages: ['index'],
    },
    {
      root: 'subpackages/trade',
      pages: [
        'checkout/index',
        'groupbuy/index',
        'pay-result/index',
        'orders/index',
        'order-detail/index',
        'lookup/index',
        'return-request/index',
        'addresses/index',
        'address-edit/index',
      ],
    },
    {
      root: 'subpackages/member',
      pages: ['coupons/index', 'points/index', 'tier/index', 'settings/index', 'forgot/index', 'reset/index', 'verify-email/index', 'support/index'],
    },
    {
      root: 'subpackages/content',
      pages: ['articles/index', 'article/index', 'legal/index'],
    },
  ],
  window: {
    backgroundTextStyle: 'light',
    navigationBarBackgroundColor: '#ffffff',
    navigationBarTitleText: 'NexMall',
    navigationBarTextStyle: 'black',
    backgroundColor: '#f5f6f8',
  },
  tabBar: {
    color: '#6b7280',
    selectedColor: '#0f766e',
    backgroundColor: '#ffffff',
    borderStyle: 'white',
    list: [
      { pagePath: 'pages/home/index', text: '首页', iconPath: 'assets/tabbar/home.png', selectedIconPath: 'assets/tabbar/home-active.png' },
      { pagePath: 'pages/category/index', text: '分类', iconPath: 'assets/tabbar/category.png', selectedIconPath: 'assets/tabbar/category-active.png' },
      { pagePath: 'pages/cart/index', text: '购物车', iconPath: 'assets/tabbar/cart.png', selectedIconPath: 'assets/tabbar/cart-active.png' },
      { pagePath: 'pages/member/index', text: '我的', iconPath: 'assets/tabbar/user.png', selectedIconPath: 'assets/tabbar/user-active.png' },
    ],
  },
  lazyCodeLoading: 'requiredComponents',
})
