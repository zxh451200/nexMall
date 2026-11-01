package im

import (
	"bytes"
	"crypto/rand"
	"encoding/hex"
	"fmt"
	"io"
	"net/http"
	"path/filepath"
	"regexp"
	"strings"
	"time"

	"github.com/gin-gonic/gin"

	"nextMall--git/core/response"
	"nextMall--git/core/storage"
)

const maxAttachmentBytes = 10 << 20

var attachmentKeyRe = regexp.MustCompile(`^im-[0-9]+-[a-f0-9]{16}\.(jpg|png|gif|webp|pdf|zip|txt|csv)$`)

// POST /plugins/im/visitor/attachments?convNo=...（multipart 字段 file）
// 接受 JPG/PNG/GIF/WebP 与 PDF/ZIP/TXT/CSV，≤10MB；返回可放进 !img / !file 消息的站内 URL。
func (h *handler) uploadAttachment(c *gin.Context) {
	if h.blobs == nil {
		response.Fail(c, response.Unavailable("im.attachment_unavailable"))
		return
	}
	convNo := strings.TrimSpace(c.Query("convNo"))
	if convNo == "" {
		convNo = strings.TrimSpace(c.PostForm("convNo"))
	}
	if _, err := h.svc.Conversation(c.Request.Context(), convNo); err != nil {
		response.Fail(c, err)
		return
	}
	c.Request.Body = http.MaxBytesReader(c.Writer, c.Request.Body, maxAttachmentBytes+(1<<20))
	if err := c.Request.ParseMultipartForm(maxAttachmentBytes); err != nil {
		response.Fail(c, response.BadRequest("im.attachment_too_large"))
		return
	}
	file, header, err := c.Request.FormFile("file")
	if err != nil {
		response.Fail(c, response.BadRequest("error.bad_request"))
		return
	}
	defer file.Close()
	data, err := io.ReadAll(io.LimitReader(file, maxAttachmentBytes+1))
	if err != nil {
		response.Fail(c, response.BadRequest("error.bad_request"))
		return
	}
	if len(data) == 0 {
		response.Fail(c, response.BadRequest("error.bad_request"))
		return
	}
	if len(data) > maxAttachmentBytes {
		response.Fail(c, response.BadRequest("im.attachment_too_large"))
		return
	}
	mime := http.DetectContentType(data)
	ext, kind, ok := attachmentType(mime, header.Filename)
	if !ok {
		response.Fail(c, response.BadRequest("im.attachment_type"))
		return
	}
	key := fmt.Sprintf("im-%d-%s%s", time.Now().UnixNano(), randomAttachmentKey(), ext)
	if err := h.blobs.Put(c.Request.Context(), key, bytes.NewReader(data), int64(len(data)),
		storage.PutOptions{ContentType: mime}); err != nil {
		response.Fail(c, response.Internal())
		return
	}
	if err := h.svc.RegisterAttachment(c.Request.Context(), key, convNo); err != nil {
		_ = h.blobs.Delete(c.Request.Context(), key)
		response.Fail(c, response.Internal())
		return
	}
	response.OK(c, gin.H{
		"url":  "/api/v1/plugins/im/visitor/attachments/" + key,
		"name": header.Filename,
		"size": len(data),
		"mime": mime,
		"kind": kind,
	})
}

// GET /plugins/im/visitor/attachments/:key
func (h *handler) serveAttachment(c *gin.Context) {
	key := c.Param("key")
	if h.blobs == nil || !attachmentKeyRe.MatchString(key) {
		response.Fail(c, response.NotFound("error.not_found"))
		return
	}
	obj, err := h.blobs.Get(c.Request.Context(), key, nil)
	if err != nil {
		if err == storage.ErrNotFound {
			response.Fail(c, response.NotFound("error.not_found"))
			return
		}
		response.Fail(c, response.Internal())
		return
	}
	defer obj.Body.Close()
	data, err := io.ReadAll(io.LimitReader(obj.Body, maxAttachmentBytes+1))
	if err != nil || len(data) > maxAttachmentBytes {
		response.Fail(c, response.BadRequest("im.attachment_too_large"))
		return
	}
	mime := attachmentMime(key)
	c.Header("Content-Type", mime)
	c.Header("X-Content-Type-Options", "nosniff")
	c.Header("Cache-Control", "private, max-age=86400")
	if !strings.HasPrefix(mime, "image/") {
		c.Header("Content-Disposition", "attachment; filename=\"attachment"+filepath.Ext(key)+"\"")
	}
	c.Data(http.StatusOK, mime, data)
}

func attachmentType(mime, filename string) (string, string, bool) {
	base := strings.ToLower(strings.TrimSpace(strings.Split(mime, ";")[0]))
	switch base {
	case "image/jpeg":
		return ".jpg", "image", true
	case "image/png":
		return ".png", "image", true
	case "image/gif":
		return ".gif", "image", true
	case "image/webp":
		return ".webp", "image", true
	case "application/pdf":
		return ".pdf", "file", true
	case "application/zip":
		return ".zip", "file", true
	case "text/plain":
		// 文本型内容按文件扩展名区分 CSV 与纯文本；可执行文件等伪装文本一律拒绝。
		switch strings.ToLower(filepath.Ext(strings.TrimSpace(filename))) {
		case ".csv":
			return ".csv", "file", true
		case ".txt":
			return ".txt", "file", true
		default:
			return "", "", false
		}
	default:
		// 某些浏览器的 CSV / 旧 Office 文件会被嗅探成 octet-stream；只按明确扩展名放行。
		ext := strings.ToLower(filepath.Ext(strings.TrimSpace(filename)))
		if ext == ".csv" || ext == ".txt" {
			if ext == ".csv" {
				return ".csv", "file", true
			}
			return ".txt", "file", true
		}
		return "", "", false
	}
}

func attachmentMime(key string) string {
	switch {
	case strings.HasSuffix(key, ".png"):
		return "image/png"
	case strings.HasSuffix(key, ".gif"):
		return "image/gif"
	case strings.HasSuffix(key, ".webp"):
		return "image/webp"
	case strings.HasSuffix(key, ".pdf"):
		return "application/pdf"
	case strings.HasSuffix(key, ".zip"):
		return "application/zip"
	case strings.HasSuffix(key, ".txt"):
		return "text/plain; charset=utf-8"
	case strings.HasSuffix(key, ".csv"):
		return "text/csv; charset=utf-8"
	default:
		return "image/jpeg"
	}
}

func randomAttachmentKey() string {
	b := make([]byte, 8)
	_, _ = rand.Read(b)
	return hex.EncodeToString(b)
}
