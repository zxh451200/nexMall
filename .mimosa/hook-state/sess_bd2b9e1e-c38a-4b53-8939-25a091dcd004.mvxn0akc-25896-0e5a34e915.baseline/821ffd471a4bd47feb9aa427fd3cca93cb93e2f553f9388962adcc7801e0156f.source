// Package im 是 NexAdmin 在线客服/即时消息插件：会话（biz 三元组幂等）、消息
// （会话内单调序号增量拉取）、坐席未读游标、im.message.created 事件。
// 宿主系统用进程内事件订阅集成；传输层为 SSE（断流由前端轮询兜底），
// 跨实例消息由 SSE 的 5 秒 refresh 事件补齐。
// 遵守设计文档 §19：只依赖 core/ 与 pkg/，表前缀 plg_im_，权限码前缀 im:，
// 接口路径 /api/v1/plugins/im/...。
package im

import (
	"context"
	"path/filepath"
	"sync"
	"time"

	"github.com/gin-gonic/gin"
	"go.uber.org/zap"

	"nextMall--git/core"
	"nextMall--git/core/event"
	"nextMall--git/core/plugin"
	"nextMall--git/core/storage"
)

// 建表由运行时执行 plugins/im/migrations/<引擎>/*.sql（安装时 CLI 拷贝），插件自己不做迁移。
var _ plugin.Starter = (*module)(nil)

func init() {
	event.Register(CatalogInfos()...)
	plugin.Register(plugin.Plugin{
		ID: "im", Name: "在线客服", Version: "0.1.1", Edition: plugin.Pro,
		Module: &module{},
	})
}

// zapLog 把 *zap.Logger 适配成 Service 需要的最小日志面。
type zapLog struct{ l *zap.Logger }

func (z zapLog) Warn(msg string, kv ...any)  { z.l.Sugar().Warnw(msg, kv...) }
func (z zapLog) Error(msg string, kv ...any) { z.l.Sugar().Errorw(msg, kv...) }

type module struct {
	once  sync.Once
	svc   *Service
	blobs storage.Storage
}

func (m *module) service(d *core.Deps) *Service {
	m.once.Do(func() {
		l := d.Log
		if l == nil {
			l = zap.NewNop()
		}
		m.svc = NewService(d.DB, zapLog{l})
		SetDefault(m.svc)
	})
	return m.svc
}

func (*module) Name() string { return "im" }

// Register 注册路由。
func (m *module) Register(r *gin.RouterGroup, d *core.Deps) {
	blobs, err := storage.New(d.Config.Storage, filepath.Join(d.Config.DataDir, "uploads", "im-files"))
	if err != nil {
		if d.Log != nil {
			d.Log.Warn("im: attachment storage disabled", zap.Error(err))
		}
		blobs = nil
	}
	m.blobs = blobs
	h := &handler{svc: m.service(d), tickets: newStreamTicket(30 * time.Second), blobs: blobs}
	h.Register(r, d)
}

// Start 实现 plugin.Starter（当前无后台任务）。
func (m *module) Start(ctx context.Context, d *core.Deps) error {
	svc := m.service(d)
	if m.blobs == nil {
		return nil
	}
	go func() {
		// 先清一次，再每 6 小时清理 24h 前未被消息引用的附件。
		m.cleanupAttachments(ctx, svc)
		ticker := time.NewTicker(6 * time.Hour)
		defer ticker.Stop()
		for {
			select {
			case <-ctx.Done():
				return
			case <-ticker.C:
				m.cleanupAttachments(ctx, svc)
			}
		}
	}()
	return nil
}

func (m *module) cleanupAttachments(ctx context.Context, svc *Service) {
	rows, err := svc.StaleAttachments(ctx, time.Now().Add(-24*time.Hour), 200)
	if err != nil {
		// 失败下一轮再试。
		return
	}
	for i := range rows {
		referenced, err := svc.AttachmentReferenced(ctx, rows[i].FileKey)
		if err != nil || referenced {
			continue
		}
		if err := m.blobs.Delete(ctx, rows[i].FileKey); err != nil {
			continue
		}
		_ = svc.DeleteAttachment(ctx, rows[i].FileKey)
	}
}
