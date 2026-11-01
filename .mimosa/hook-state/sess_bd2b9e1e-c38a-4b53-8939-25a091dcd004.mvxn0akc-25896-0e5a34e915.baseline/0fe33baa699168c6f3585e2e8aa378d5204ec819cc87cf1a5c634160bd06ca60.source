module.exports = {
  presets: [
    ['taro', {
      framework: 'react',
      ts: true,
      compiler: 'webpack5',
    }],
  ],
  plugins: [
    // Taroify 的构建产物位于包根目录（button/、cell/…），按需加载时不要加子目录前缀。
    ['import', { libraryName: '@taroify/core', libraryDirectory: '', style: true }, '@taroify/core'],
  ],
}
