package catalog

import (
	"crypto/sha256"
	"encoding/binary"
	"fmt"
	"net/http"
	"regexp"

	"github.com/gin-gonic/gin"
)

// demoArt 是演示商品的动态封面：按名字确定性生成一张 SVG 艺术图，
// 免去演示数据依赖真实上传文件；同名永远同图，可长缓存。
var demoArtPattern = regexp.MustCompile(`^[a-z0-9][a-z0-9.-]{0,63}$`)

// DemoArt GET /mall/demo-art/:name —— 动态生成演示封面 SVG（匿名可访问）。
func (h *Handler) DemoArt(c *gin.Context) {
	name := c.Param("name")
	if !demoArtPattern.MatchString(name) {
		c.Status(http.StatusNotFound)
		return
	}
	c.Header("Cache-Control", "public, max-age=86400")
	c.Data(http.StatusOK, "image/svg+xml; charset=utf-8", demoArtSVG(name))
}

// demoPalettes 与前端 PlaceholderArt 同族的低饱和配色（深一档，做封面更有分量）。
var demoPalettes = [][2]string{
	{"#f6d9c8", "#e9ac8d"}, // 陶土
	{"#cfe0f5", "#9dbfe8"}, // 雾蓝
	{"#d5e9da", "#a3cbaf"}, // 苔绿
	{"#ecdff6", "#cbaade"}, // 藕紫
	{"#f8ecc9", "#e9cd8a"}, // 杏黄
	{"#f3d4d4", "#df9f9f"}, // 樱粉
}

func demoArtSVG(name string) []byte {
	sum := sha256.Sum256([]byte("nexmall-demo:" + name))
	u64 := binary.BigEndian.Uint64(sum[:8])
	at := func(shift uint, n int) int { return int((u64 >> shift) % uint64(n)) }

	p := demoPalettes[at(0, len(demoPalettes))]
	c1, c2, accent := p[0], p[1], demoPalettes[at(7, len(demoPalettes))][1]

	// 装饰元素的位置由哈希决定，同一名字稳定、不同名字有差异。
	cx1 := 480 + at(9, 220)   // 大圆：右上区域
	cy1 := 140 + at(14, 160)
	r1 := 150 + at(19, 90)
	cx2 := 90 + at(24, 200)   // 底部大圆
	cy2 := 640 + at(29, 220)
	r2 := 200 + at(34, 90)
	rx := 460 + at(39, 200)   // 圆环
	ry := 560 + at(44, 260)
	rr := 80 + at(49, 70)
	dx := 160 + at(54, 480)   // 实心点
	dy := 200 + at(59, 600)
	ds := 18 + at(3, 30)

	svg := fmt.Sprintf(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1000" viewBox="0 0 800 1000">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="%s"/>
      <stop offset="1" stop-color="%s"/>
    </linearGradient>
  </defs>
  <rect width="800" height="1000" fill="url(#bg)"/>
  <circle cx="%d" cy="%d" r="%d" fill="#ffffff" opacity="0.30"/>
  <circle cx="%d" cy="%d" r="%d" fill="#ffffff" opacity="0.16"/>
  <circle cx="%d" cy="%d" r="%d" fill="none" stroke="#ffffff" stroke-width="10" opacity="0.45"/>
  <circle cx="%d" cy="%d" r="%d" fill="%s" opacity="0.55"/>
  <rect x="0" y="770" width="800" height="230" fill="#ffffff" opacity="0.10"/>
</svg>`, c1, c2, cx1, cy1, r1, cx2, cy2, r2, rx, ry, rr, dx, dy, ds, accent)
	return []byte(svg)
}
