package im

import (
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"

	"nextMall--git/core"
	"nextMall--git/core/auth"
	"nextMall--git/core/middleware"
	"nextMall--git/core/response"
	"nextMall--git/core/storage"
)

// 路由前缀：/api/v1/plugins/im。权限码：im:list 查看会话与消息；im:reply 回复；im:edit 关闭会话。
// 访客公开接口挂在 d.Public（无登录），靠 IP 限流 + 不可枚举的会话号兜底。

type handler struct {
	svc     *Service
	tickets *streamTicket
	blobs   storage.Storage
}

func respond(c *gin.Context, data any, err error) {
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, data)
}

func convView(c *Conversation) ConversationView {
	return ConversationView{Conversation: *c}
}

// ---- 坐席端 ----

// GET /plugins/im/conversations?status=&bizType=&keyword=&page=&pageSize=
func (h *handler) list(c *gin.Context) {
	page, size := response.ParsePage(c)
	assignee := c.Query("assignee")
	if assignee == "me" {
		assignee = ""
		if cl := auth.ClaimsFrom(c); cl != nil {
			assignee = strconv.FormatInt(int64(cl.UserID), 10)
		}
	}
	list, total, err := h.svc.ListConversations(c.Request.Context(), ConversationQuery{
		Status: c.Query("status"), BizType: c.Query("bizType"), Assignee: assignee, Keyword: c.Query("keyword"),
		Page: page, PageSize: size,
	})
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.Page(c, list, total, page, size)
}

// GET /plugins/im/conversations/:no/messages?since=0&limit=50 —— 坐席拉取并推进已读游标。
func (h *handler) adminMessages(c *gin.Context) {
	conv, rows, err := h.svc.Messages(c.Request.Context(), c.Param("no"), parseSince(c), parseLimit(c))
	if err != nil {
		response.Fail(c, err)
		return
	}
	if n := len(rows); n > 0 {
		if err := h.svc.MarkAgentRead(c.Request.Context(), conv.ConvNo, rows[n-1].Seq); err != nil {
			response.Fail(c, err)
			return
		}
	}
	response.OK(c, gin.H{"conversation": convView(conv), "messages": rows})
}

// POST /plugins/im/conversations/:no/messages  {"content":"..."} —— 坐席回复。
func (h *handler) adminSend(c *gin.Context) {
	var f struct {
		Content string `json:"content" binding:"required"`
	}
	if !response.BindJSON(c, &f) {
		return
	}
	senderID, senderName := "", "agent"
	if cl := auth.ClaimsFrom(c); cl != nil {
		senderID = strconv.FormatInt(int64(cl.UserID), 10)
		if cl.Username != "" {
			senderName = cl.Username
		}
	}
	m, err := h.svc.Send(c.Request.Context(), c.Param("no"), SendInput{
		SenderType: SenderAgent, SenderID: senderID, SenderName: senderName, Content: f.Content,
	})
	respond(c, m, err)
}

// POST /plugins/im/conversations/:no/assign —— 当前坐席认领会话。
func (h *handler) assign(c *gin.Context) {
	var f struct {
		AssigneeID   string `json:"assigneeId"`
		AssigneeName string `json:"assigneeName"`
	}
	_ = c.ShouldBindJSON(&f)
	agentID, agentName := "", ""
	if cl := auth.ClaimsFrom(c); cl != nil {
		agentID = strconv.FormatInt(int64(cl.UserID), 10)
		agentName = cl.Username
	}
	if agentID == "" {
		response.Fail(c, response.Unauthorized("error.unauthorized"))
		return
	}
	targetID, targetName := agentID, agentName
	if strings.TrimSpace(f.AssigneeID) != "" {
		// 转派：只有当前负责人或超管可以改给别人。
		conv, err := h.svc.Conversation(c.Request.Context(), c.Param("no"))
		if err != nil {
			response.Fail(c, err)
			return
		}
		cl := auth.ClaimsFrom(c)
		if conv.AssigneeID != "" && conv.AssigneeID != agentID && (cl == nil || !cl.Super) {
			response.Fail(c, response.Forbidden("im.assignee_forbidden"))
			return
		}
		targetID, targetName = strings.TrimSpace(f.AssigneeID), strings.TrimSpace(f.AssigneeName)
	}
	conv, err := h.svc.Assign(c.Request.Context(), c.Param("no"), targetID, targetName)
	respond(c, convView(conv), err)
}

// DELETE /plugins/im/conversations/:no/assign —— 释放负责人。
func (h *handler) release(c *gin.Context) {
	agentID, super := "", false
	if cl := auth.ClaimsFrom(c); cl != nil {
		agentID = strconv.FormatInt(int64(cl.UserID), 10)
		super = cl.Super
	}
	if agentID == "" {
		response.Fail(c, response.Unauthorized("error.unauthorized"))
		return
	}
	conv, err := h.svc.Release(c.Request.Context(), c.Param("no"), agentID, super)
	respond(c, convView(conv), err)
}

// POST /plugins/im/conversations/:no/close
func (h *handler) close(c *gin.Context) {
	conv, err := h.svc.Close(c.Request.Context(), c.Param("no"))
	respond(c, convView(conv), err)
}

// ---- 访客公开端 ----

// POST /plugins/im/conversations  {"visitorToken":"...","visitorName":"","bizType":"","bizNo":"","subject":""}
func (h *handler) open(c *gin.Context) {
	var f OpenInput
	if !response.BindJSON(c, &f) {
		return
	}
	conv, err := h.svc.Open(c.Request.Context(), f)
	respond(c, convView(conv), err)
}

// GET /plugins/im/conversations/:no/messages?since=0&limit=50 —— 访客轮询。
func (h *handler) visitorMessages(c *gin.Context) {
	conv, rows, err := h.svc.Messages(c.Request.Context(), c.Param("no"), parseSince(c), parseLimit(c))
	if err != nil {
		response.Fail(c, err)
		return
	}
	response.OK(c, gin.H{"conversation": convView(conv), "messages": rows})
}

// POST /plugins/im/conversations/:no/messages  {"senderId":"...","senderName":"...","content":"..."}
func (h *handler) visitorSend(c *gin.Context) {
	var f struct {
		SenderID   string `json:"senderId"`
		SenderName string `json:"senderName"`
		Content    string `json:"content" binding:"required"`
	}
	if !response.BindJSON(c, &f) {
		return
	}
	m, err := h.svc.Send(c.Request.Context(), c.Param("no"), SendInput{
		SenderType: SenderVisitor, SenderID: f.SenderID, SenderName: f.SenderName, Content: f.Content,
	})
	respond(c, m, err)
}

// POST /plugins/im/visitor/conversations/:no/reopen —— 访客重新打开被关闭的会话。
func (h *handler) visitorReopen(c *gin.Context) {
	conv, err := h.svc.Reopen(c.Request.Context(), c.Param("no"))
	respond(c, convView(conv), err)
}

func parseSince(c *gin.Context) int64 {
	since, _ := strconv.ParseInt(c.Query("since"), 10, 64)
	return since
}

func parseLimit(c *gin.Context) int {
	limit, _ := strconv.Atoi(c.Query("limit"))
	return limit
}

// Register 注册坐席与访客路由（由 plugin.go 的 module 调用）。
func (h *handler) Register(r *gin.RouterGroup, d *core.Deps) {
	g := r.Group("/plugins/im")
	g.GET("/conversations", core.Perm("im:list"), h.list)
	g.GET("/conversations/:no/messages", core.Perm("im:list"), h.adminMessages)
	g.POST("/conversations/:no/messages", core.Perm("im:reply"), h.adminSend)
	g.POST("/conversations/:no/assign", core.Perm("im:reply"), h.assign)
	g.DELETE("/conversations/:no/assign", core.Perm("im:reply"), h.release)
	g.POST("/conversations/:no/close", core.Perm("im:edit"), h.close)
	g.POST("/stream-ticket", core.Perm("im:list"), h.streamTicket)
	g.GET("/stream/:no", core.Perm("im:list"), h.adminStream)

	// 访客公开接口：限流按 IP；会话号是不可枚举的雪花 ID，充当能力令牌。
	// 路径带 /visitor 前缀，与坐席接口分开——同一个 engine 上两组 (protected 与 Public)
	// 不能注册相同的 method+path，否则 gin 在 addRoute 时 panic。
	p := d.Public.Group("/plugins/im/visitor")
	p.POST("/conversations",
		middleware.RateLimit(d.Cache, d.Log, "im-open", middleware.ByIP(), 30, time.Minute), h.open)
	p.GET("/conversations/:no/messages",
		middleware.RateLimit(d.Cache, d.Log, "im-poll", middleware.ByIP(), 120, time.Minute), h.visitorMessages)
	p.POST("/attachments",
		middleware.RateLimit(d.Cache, d.Log, "im-upload", middleware.ByIP(), 10, time.Minute), h.uploadAttachment)
	p.GET("/attachments/:key", h.serveAttachment)
	p.POST("/conversations/:no/reopen",
		middleware.RateLimit(d.Cache, d.Log, "im-reopen", middleware.ByIP(), 30, time.Minute), h.visitorReopen)
	p.POST("/conversations/:no/messages",
		middleware.RateLimit(d.Cache, d.Log, "im-send", middleware.ByIP(), 60, time.Minute), h.visitorSend)
	p.GET("/stream/:no",
		middleware.RateLimit(d.Cache, d.Log, "im-stream", middleware.ByIP(), 60, time.Minute), h.visitorStream)
}
