// Package mcp provides read tools and explicitly registered confirmed writes.
package mcp

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"mime"
	"net/http"
	"net/url"
	"strings"
	"time"
	"unicode"

	"github.com/gin-gonic/gin"

	"nextMall--git/core/apidoc"
)

const (
	protocolVersion  = "2025-03-26"
	maxRequestBytes  = 1 << 20
	maxResponseBytes = 1 << 20
)

type dispatchKey struct{}

type identity struct{}

// identityKey 标记请求上下文里的调用者身份；分发时屏蔽它，让中间件重新解析。
type identityKey struct{}

// dExpectedMarker 表示该键已被分发层屏蔽。
type dExpectedMarker struct{}

// Preserve cancellation and deadlines, but rebuild identity and tenant through middleware.
type dispatchContext struct {
	context.Context
	expected *identity
}

func (dispatchContext) Value(key any) any {
	if _, ok := key.(dispatchKey); ok {
		return dExpectedMarker{}
	}
	if _, ok := key.(identityKey); ok {
		return dExpectedMarker{}
	}
	return nil
}

type Server struct {
	engine *gin.Engine
	doc    *apidoc.Doc
}

func New(engine *gin.Engine, doc *apidoc.Doc) *Server {
	return &Server{engine: engine, doc: doc}
}

type request struct {
	JSONRPC string          `json:"jsonrpc"`
	ID      json.RawMessage `json:"id"`
	Method  string          `json:"method"`
	Params  json.RawMessage `json:"params"`
}

func rpcError(c *gin.Context, id json.RawMessage, code int, message string) {
	if len(id) == 0 {
		id = json.RawMessage("null")
	}
	c.JSON(http.StatusOK, gin.H{
		"jsonrpc": "2.0", "id": id,
		"error": gin.H{"code": code, "message": message},
	})
}

func result(c *gin.Context, id json.RawMessage, value any) {
	encoded, err := json.Marshal(gin.H{"jsonrpc": "2.0", "id": id, "result": value})
	if err != nil || len(encoded) > maxResponseBytes {
		rpcError(c, id, -32603, "encoded MCP response exceeds 1 MiB limit")
		return
	}
	c.Data(http.StatusOK, "application/json; charset=utf-8", encoded)
}

func decode(raw []byte, dst any) error {
	d := json.NewDecoder(bytes.NewReader(raw))
	d.DisallowUnknownFields()
	if err := d.Decode(dst); err != nil {
		return err
	}
	if err := d.Decode(new(any)); err != io.EOF {
		return errors.New("expected one JSON value")
	}
	return nil
}

func validID(id json.RawMessage) bool {
	if len(id) == 0 {
		return true
	}
	var value any
	d := json.NewDecoder(bytes.NewReader(id))
	d.UseNumber()
	if d.Decode(&value) != nil {
		return false
	}
	switch value.(type) {
	case string, json.Number:
		return true
	}
	return false
}

// Handle 由原 API 鉴权链和 mcp:list 权限保护；成功响应不使用业务 response 信封。
func (s *Server) Handle(c *gin.Context) {
	if c.Request.Context().Value(dispatchKey{}) != nil {
		rpcError(c, nil, -32600, "recursive MCP invocation is forbidden")
		return
	}
	if origin := c.GetHeader("Origin"); origin != "" {
		u, err := url.Parse(origin)
		if err != nil || (u.Scheme != "http" && u.Scheme != "https") ||
			u.Host != c.Request.Host || u.User != nil || u.Path != "" || u.RawQuery != "" || u.Fragment != "" {
			c.AbortWithStatus(http.StatusForbidden)
			return
		}
	}
	media, _, err := mime.ParseMediaType(c.GetHeader("Content-Type"))
	if err != nil || media != "application/json" {
		c.AbortWithStatus(http.StatusUnsupportedMediaType)
		return
	}
	if version := c.GetHeader("MCP-Protocol-Version"); version != "" && version != protocolVersion {
		c.AbortWithStatus(http.StatusBadRequest)
		return
	}
	body, err := io.ReadAll(io.LimitReader(c.Request.Body, maxRequestBytes+1))
	if err != nil || len(body) > maxRequestBytes {
		c.AbortWithStatus(http.StatusRequestEntityTooLarge)
		return
	}
	if !json.Valid(body) {
		rpcError(c, nil, -32700, "parse error")
		return
	}
	var req request
	if decode(body, &req) != nil || req.JSONRPC != "2.0" || req.Method == "" || !validID(req.ID) {
		rpcError(c, nil, -32600, "invalid request; batches are not supported")
		return
	}
	if len(req.Params) > 0 && (len(bytes.TrimSpace(req.Params)) == 0 || bytes.TrimSpace(req.Params)[0] != '{') {
		if len(req.ID) == 0 {
			c.Status(http.StatusAccepted)
			return
		}
		rpcError(c, req.ID, -32602, "params must be an object")
		return
	}
	// JSON-RPC 通知永不产生响应体，包括未知通知。
	if len(req.ID) == 0 {
		c.Status(http.StatusAccepted)
		return
	}
	switch req.Method {
	case "initialize":
		var p struct {
			ProtocolVersion string          `json:"protocolVersion"`
			Capabilities    json.RawMessage `json:"capabilities"`
			ClientInfo      json.RawMessage `json:"clientInfo"`
			Meta            json.RawMessage `json:"_meta"`
		}
		if decode(req.Params, &p) != nil || p.ProtocolVersion == "" {
			rpcError(c, req.ID, -32602, "protocolVersion, capabilities and clientInfo are required")
			return
		}
		var capabilities map[string]json.RawMessage
		var client struct {
			Name    string `json:"name"`
			Version string `json:"version"`
		}
		if json.Unmarshal(p.Capabilities, &capabilities) != nil || capabilities == nil ||
			json.Unmarshal(p.ClientInfo, &client) != nil || client.Name == "" || client.Version == "" {
			rpcError(c, req.ID, -32602, "invalid clientInfo or capabilities")
			return
		}
		result(c, req.ID, gin.H{
			"protocolVersion": protocolVersion,
			"capabilities":    gin.H{"tools": gin.H{"listChanged": false}},
			"serverInfo":      gin.H{"name": "nexadmin", "version": "1.0.0"},
			"instructions":    "Read-only GET tools. Original route authentication, tenant and permissions apply. No write operations or confirmation bypass.",
		})
	case "ping":
		result(c, req.ID, gin.H{})
	case "tools/list":
		var p struct {
			Cursor string          `json:"cursor"`
			Meta   json.RawMessage `json:"_meta"`
		}
		if len(req.Params) != 0 && (decode(req.Params, &p) != nil || p.Cursor != "") {
			rpcError(c, req.ID, -32602, "pagination cursors are not supported")
			return
		}
		tools := make([]any, 0)
		for _, tool := range s.doc.Tools() {
			tools = append(tools, gin.H{
				"name": tool.Name, "description": strings.TrimSpace(tool.Description + " (GET " + tool.Path + ")"),
				"inputSchema": inputSchema(tool.Path),
				"annotations": gin.H{"readOnlyHint": true, "destructiveHint": false},
			})
		}
		encoded, err := json.Marshal(gin.H{"tools": tools})
		if err != nil || len(encoded) > maxResponseBytes {
			rpcError(c, req.ID, -32603, "tool directory exceeds response limit")
			return
		}
		result(c, req.ID, json.RawMessage(encoded))
	case "tools/call":
		s.call(c, req)
	default:
		rpcError(c, req.ID, -32601, "method not found")
	}
}

func inputSchema(route string) gin.H {
	properties := gin.H{}
	required := []string{}
	for _, segment := range strings.Split(route, "/") {
		if strings.HasPrefix(segment, ":") {
			name := strings.TrimPrefix(segment, ":")
			properties[name] = gin.H{"type": "string", "minLength": 1}
			required = append(required, name)
		}
	}
	schema := gin.H{
		"type": "object", "additionalProperties": false,
		"properties": gin.H{
			"path": gin.H{"type": "object", "properties": properties, "required": required, "additionalProperties": false},
			"query": gin.H{"type": "object", "additionalProperties": gin.H{"oneOf": []any{
				gin.H{"type": "string"}, gin.H{"type": "array", "items": gin.H{"type": "string"}},
			}}},
		},
	}
	if len(required) > 0 {
		schema["required"] = []string{"path"}
	}
	return schema
}

func (s *Server) call(c *gin.Context, req request) {
	var p struct {
		Name      string          `json:"name"`
		Arguments json.RawMessage `json:"arguments"`
		Meta      json.RawMessage `json:"_meta"`
	}
	if decode(req.Params, &p) != nil || p.Name == "" {
		rpcError(c, req.ID, -32602, "name and valid arguments are required")
		return
	}
	var tool *apidoc.Tool
	for _, candidate := range s.doc.Tools() {
		if candidate.Name == p.Name {
			copy := candidate
			tool = &copy
			break
		}
	}
	if tool == nil || tool.Method != http.MethodGet {
		rpcError(c, req.ID, -32602, "unknown or non-read-only tool; write operations are forbidden")
		return
	}
	var args struct {
		Path  map[string]string          `json:"path"`
		Query map[string]json.RawMessage `json:"query"`
	}
	if len(p.Arguments) == 0 {
		p.Arguments = json.RawMessage("{}")
	}
	if bytes.Equal(bytes.TrimSpace(p.Arguments), []byte("null")) || decode(p.Arguments, &args) != nil {
		rpcError(c, req.ID, -32602, "arguments only allow path and query; confirmation overrides are forbidden")
		return
	}
	target, err := targetURL(*tool, args.Path, args.Query)
	if err != nil {
		rpcError(c, req.ID, -32602, err.Error())
		return
	}
	// 外层 POST 的签名不能复用于 GET，也不能把已鉴权的 claims 注入子请求。
	if c.GetHeader("X-App-Key") != "" {
		toolError(c, req.ID, "application signatures cannot be reused for a different route; tools/call requires a bearer credential")
		return
	}
	ctx, cancel := context.WithTimeout(dispatchContext{Context: c.Request.Context()}, 15*time.Second)
	defer cancel()
	sub, err := http.NewRequestWithContext(ctx, http.MethodGet, target.String(), nil)
	if err != nil {
		rpcError(c, req.ID, -32602, "invalid route arguments")
		return
	}
	sub.Host = c.Request.Host
	sub.RemoteAddr = c.Request.RemoteAddr
	sub.TLS = c.Request.TLS
	// 仅继承外层请求头白名单。客户端不能通过 arguments 注入头、URL 或身份。
	for _, name := range []string{"Authorization", "X-Tenant-ID", "Accept-Language", "X-Forwarded-For", "X-Real-IP"} {
		if values := c.Request.Header.Values(name); len(values) > 0 {
			sub.Header[http.CanonicalHeaderKey(name)] = append([]string(nil), values...)
		}
	}
	sub.Header.Set("Accept", "application/json")
	w := &limitedWriter{header: make(http.Header), cancel: cancel}
	s.engine.ServeHTTP(w, sub)
	if w.streaming {
		toolError(c, req.ID, "streaming tool responses are not supported")
		return
	}
	if w.overflow {
		toolError(c, req.ID, "tool response exceeds 1 MiB limit")
		return
	}
	if ctx.Err() != nil {
		toolError(c, req.ID, "tool request deadline exceeded")
		return
	}
	status := w.status
	if status == 0 {
		status = http.StatusOK
	}
	result(c, req.ID, gin.H{
		"content": []any{gin.H{"type": "text", "text": fmt.Sprintf("HTTP %d\n%s", status, strings.ToValidUTF8(w.body.String(), "\uFFFD"))}},
		"isError": status < 200 || status >= 300,
	})
}

func toolError(c *gin.Context, id json.RawMessage, message string) {
	result(c, id, gin.H{"content": []any{gin.H{"type": "text", "text": message}}, "isError": true})
}

func targetURL(tool apidoc.Tool, params map[string]string, query map[string]json.RawMessage) (*url.URL, error) {
	segments := strings.Split(tool.Path, "/")
	used := map[string]bool{}
	for i, segment := range segments {
		if !strings.HasPrefix(segment, ":") {
			continue
		}
		name := strings.TrimPrefix(segment, ":")
		value := params[name]
		if value == "" || value == "." || value == ".." ||
			strings.ContainsAny(value, "/\\%?#;") || strings.IndexFunc(value, unicode.IsControl) >= 0 {
			return nil, fmt.Errorf("invalid path parameter %s", name)
		}
		used[name] = true
		segments[i] = value
	}
	if len(used) != len(params) {
		return nil, errors.New("unknown path parameter")
	}
	path := strings.Join(segments, "/")
	if !strings.HasPrefix(path, apidoc.APIPrefix+"/") ||
		path == apidoc.APIPrefix+"/mcp" || strings.HasPrefix(path, apidoc.APIPrefix+"/mcp/") {
		return nil, errors.New("recursive or non-API target forbidden")
	}
	values := url.Values{}
	for key, raw := range query {
		var value string
		if json.Unmarshal(raw, &value) == nil && !bytes.Equal(bytes.TrimSpace(raw), []byte("null")) {
			values.Add(key, value)
			continue
		}
		var list []string
		if json.Unmarshal(raw, &list) != nil || list == nil {
			return nil, fmt.Errorf("query %s must be a string or string array", key)
		}
		for _, value := range list {
			values.Add(key, value)
		}
	}
	return &url.URL{Path: path, RawQuery: values.Encode()}, nil
}

// 不缓存上限之外的响应，不转发 Set-Cookie、Location 或其他目标响应头，也不跟随重定向。
type limitedWriter struct {
	header    http.Header
	body      bytes.Buffer
	status    int
	overflow  bool
	streaming bool
	cancel    context.CancelFunc
}

func (w *limitedWriter) Header() http.Header { return w.header }
func (w *limitedWriter) WriteHeader(status int) {
	if w.status == 0 {
		w.status = status
		media, _, _ := mime.ParseMediaType(w.header.Get("Content-Type"))
		if media == "text/event-stream" {
			w.streaming = true
			w.cancel()
		}
	}
}
func (w *limitedWriter) Write(p []byte) (int, error) {
	w.WriteHeader(http.StatusOK)
	remaining := maxResponseBytes - w.body.Len()
	if len(p) > remaining {
		w.overflow = true
		w.cancel()
		_, _ = w.body.Write(p[:remaining])
		return remaining, errors.New("MCP response limit exceeded")
	}
	return w.body.Write(p)
}

func (w *limitedWriter) Flush() { w.WriteHeader(http.StatusOK) }
