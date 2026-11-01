// Package media 提供商品图变体：基于框架存储（local/S3）读取公开文件，按固定宽度缩放并缓存。
// 只接受公开文件 token，不接受任意 URL，避免把图片服务变成 SSRF 代理。
package media

import (
	"bytes"
	"context"
	"errors"
	"fmt"
	"image"
	"image/jpeg"
	"image/png"
	"io"
	"net/http"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"go.uber.org/zap"
	"golang.org/x/image/draw"
	_ "golang.org/x/image/webp"
	"gorm.io/gorm"

	"nextMall--git/core"
	"nextMall--git/core/middleware"
	"nextMall--git/core/response"
	"nextMall--git/core/storage"
	"nextMall--git/core/tenant"
	"nextMall--git/internal/pkg/reqid"
	filemod "nextMall--git/modules/file"
)

func init() { core.RegisterBuiltin(module{}) }

type module struct{}

func (module) Name() string { return "media" }

const maxSourceBytes = 20 << 20

var (
	allowedWidths = map[int]bool{160: true, 320: true, 640: true, 960: true, 1280: true}
	tokenPattern  = regexp.MustCompile(`^[A-Za-z0-9]{8,64}$`)
	variantSem    = make(chan struct{}, 4)
)

func (module) Register(r *gin.RouterGroup, d *core.Deps) {
	blobs, err := storage.New(d.Config.Storage, filepath.Join(d.Config.DataDir, "uploads", "files"))
	if err != nil {
		if d.Log != nil {
			d.Log.Error("media module disabled: storage init failed", zap.Error(err))
		}
		return
	}
	h := &handler{db: d.DB, blobs: blobs}
	mall := d.Public.Group("/mall", reqid.Middleware())
	mall.GET("/media/variant",
		middleware.RateLimit(d.Cache, d.Log, "mall-media-variant", middleware.ByIP(), 120, time.Minute), h.variant)
}

type handler struct {
	db    *gorm.DB
	blobs storage.Storage
}

func variantKey(token string, width int, ext string) string {
	return fmt.Sprintf("variants/%s-w%d%s", token, width, ext)
}

func variantExt(mime string) string {
	if strings.Contains(mime, "png") || strings.Contains(mime, "gif") {
		return ".png"
	}
	return ".jpg"
}

// resizeImage 按目标宽度等比缩放；源图比目标窄时返回原图。返回编码后的字节与 Content-Type。
func resizeImage(src image.Image, width int, source []byte, sourceMime string) ([]byte, string, error) {
	bounds := src.Bounds()
	if bounds.Dx() <= 0 || bounds.Dy() <= 0 {
		return nil, "", fmt.Errorf("media: invalid image bounds")
	}
	if bounds.Dx() <= width {
		return source, sourceMime, nil
	}
	height := bounds.Dy() * width / bounds.Dx()
	if height < 1 {
		height = 1
	}
	dst := image.NewRGBA(image.Rect(0, 0, width, height))
	draw.CatmullRom.Scale(dst, dst.Bounds(), src, bounds, draw.Over, nil)

	var buf bytes.Buffer
	if variantExt(sourceMime) == ".png" {
		if err := png.Encode(&buf, dst); err != nil {
			return nil, "", err
		}
		return buf.Bytes(), "image/png", nil
	}
	if err := jpeg.Encode(&buf, dst, &jpeg.Options{Quality: 85}); err != nil {
		return nil, "", err
	}
	return buf.Bytes(), "image/jpeg", nil
}

func (h *handler) variant(c *gin.Context) {
	token := strings.TrimSpace(c.Query("token"))
	if !tokenPattern.MatchString(token) {
		response.Fail(c, response.NotFound("error.not_found"))
		return
	}
	width, err := strconv.Atoi(strings.TrimSpace(c.Query("w")))
	if err != nil || !allowedWidths[width] {
		response.Fail(c, response.BadRequest("media.invalid_width"))
		return
	}

	var record filemod.File
	err = h.db.WithContext(tenant.Skip(c.Request.Context())).
		Where("token = ? AND visibility = ? AND storage_path <> ''", token, "public").
		Take(&record).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			response.Fail(c, response.NotFound("error.not_found"))
			return
		}
		response.Fail(c, err)
		return
	}
	if !strings.HasPrefix(strings.ToLower(record.MimeType), "image/") || strings.Contains(record.MimeType, "svg") {
		response.Fail(c, response.BadRequest("media.unsupported_type"))
		return
	}
	ext := variantExt(record.MimeType)
	key := variantKey(token, width, ext)

	// 已有变体直接返回。
	if data, mime, ok := h.readVariant(c.Request.Context(), key); ok {
		serveVariant(c, data, mime)
		return
	}

	select {
	case variantSem <- struct{}{}:
		defer func() { <-variantSem }()
	case <-c.Request.Context().Done():
		return
	}
	// 等并发锁期间可能已被其他请求生成。
	if data, mime, ok := h.readVariant(c.Request.Context(), key); ok {
		serveVariant(c, data, mime)
		return
	}

	if record.Size > maxSourceBytes {
		response.Fail(c, response.BadRequest("media.too_large"))
		return
	}
	obj, err := h.blobs.Get(c.Request.Context(), record.StoragePath, nil)
	if err != nil {
		if errors.Is(err, storage.ErrNotFound) {
			response.Fail(c, response.NotFound("error.not_found"))
			return
		}
		response.Fail(c, response.Internal())
		return
	}
	defer obj.Body.Close()
	source, err := readLimited(obj.Body, maxSourceBytes)
	if err != nil {
		response.Fail(c, response.BadRequest("media.too_large"))
		return
	}
	cfg, _, err := image.DecodeConfig(bytes.NewReader(source))
	if err != nil {
		response.Fail(c, response.BadRequest("media.unsupported_type"))
		return
	}
	// 先读文件头判断像素总量，避免超大图在完整解码时把内存打满。
	if int64(cfg.Width)*int64(cfg.Height) > 40_000_000 {
		response.Fail(c, response.BadRequest("media.too_large"))
		return
	}
	src, _, err := image.Decode(bytes.NewReader(source))
	if err != nil {
		response.Fail(c, response.BadRequest("media.unsupported_type"))
		return
	}
	data, mime, err := resizeImage(src, width, source, record.MimeType)
	if err != nil {
		response.Fail(c, response.BadRequest("media.generate_failed"))
		return
	}
	_ = h.blobs.Put(c.Request.Context(), key, bytes.NewReader(data), int64(len(data)),
		storage.PutOptions{ContentType: mime})
	serveVariant(c, data, mime)
}

func (h *handler) readVariant(ctx context.Context, key string) ([]byte, string, bool) {
	obj, err := h.blobs.Get(ctx, key, nil)
	if err != nil {
		return nil, "", false
	}
	defer obj.Body.Close()
	data, err := readLimited(obj.Body, 10<<20)
	if err != nil {
		return nil, "", false
	}
	// 本地驱动不保存 Content-Type，统一按内容嗅探，避免把 PNG 标成 JPEG。
	return data, http.DetectContentType(data), true
}

func readLimited(r io.Reader, limit int64) ([]byte, error) {
	var buf bytes.Buffer
	n, err := io.Copy(&buf, io.LimitReader(r, limit+1))
	if err != nil {
		return nil, err
	}
	if n > limit {
		return nil, fmt.Errorf("media: object exceeds %d bytes", limit)
	}
	return buf.Bytes(), nil
}

func serveVariant(c *gin.Context, data []byte, mime string) {
	c.Header("Content-Type", mime)
	c.Header("X-Content-Type-Options", "nosniff")
	c.Header("Cache-Control", "public, max-age=604800, immutable")
	c.Header("Content-Security-Policy", "sandbox; default-src 'none'; img-src data:; style-src 'unsafe-inline'")
	c.Data(http.StatusOK, mime, data)
}
