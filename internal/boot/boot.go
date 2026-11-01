// Package boot 是二开项目向框架入口（cmd/server）注入定制的唯一位置，归用户区，升级不会覆盖。
//
// cmd/server/main.go 属于框架区，二开者不要改它；需要传给 core.New 的 Option
// （自定义租户解析、域名映射、登录提供者等）在这里返回。
package boot

import (
	"io/fs"
	"os"
	"path/filepath"

	"nextMall--git/core"
)

// Options 返回追加到 core.New 的 Option。
//
// 框架在 main.go 里已传 core.WithStatic(web.Dist())；开发构建（不带 embedweb tag）的
// web.Dist() 恒为 nil，这里补充磁盘产物，让 :18080 像生产环境一样直接出页面：
//   - web/dist       后台 SPA（登录后的管理端），未命中路径回退它的 index.html；
//   - web/store-dist 公开商城独立构建（cd web && npx vite build -c vite.store.config.ts），
//     挂在 /store.html（免登录，纯 mock 数据）。
//
// 任一目录不存在就跳过，全部缺失时返回 nil 走框架默认行为。
//
// 例：
//
//	return []core.Option{core.WithTenantResolver(myResolver)}
func Options() []core.Option {
	var bases []fs.FS
	if fsys := dirFS("web/dist", "index.html"); fsys != nil {
		bases = append(bases, fsys)
	}
	if fsys := dirFS("web/store-dist", "store.html"); fsys != nil {
		bases = append(bases, fsys) // 产物内文件全部带 hash（store-*.js），与后台 assets/ 无冲突
	}
	if len(bases) == 0 {
		return nil
	}
	return []core.Option{core.WithStatic(mergeFS(bases))}
}

// dirFS 返回以 dir 为根的文件系统；目录不存在或缺 must 文件时返回 nil。
func dirFS(dir, must string) fs.FS {
	if st, err := os.Stat(filepath.Join(dir, must)); err != nil || st.IsDir() {
		return nil
	}
	return os.DirFS(dir)
}

// mergeFS 按顺序查找多个文件系统，先命中先用；用于把后台产物与商城产物挂到同一个静态根。
type mergeFS []fs.FS

func (m mergeFS) Open(name string) (fs.File, error) {
	for _, base := range m {
		if f, err := base.Open(name); err == nil {
			return f, nil
		}
	}
	return nil, fs.ErrNotExist
}
