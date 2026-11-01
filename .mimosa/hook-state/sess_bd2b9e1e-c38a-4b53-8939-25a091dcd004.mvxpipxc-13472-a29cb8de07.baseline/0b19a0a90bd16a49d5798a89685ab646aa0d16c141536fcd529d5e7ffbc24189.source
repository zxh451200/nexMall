// Package mail 发送消费者账号邮件（密码重置 / 邮箱验证）。
//
// 默认把邮件写成 .eml 文件到 data/mail/outbox，适合开发与自托管；
// 配置 NEXMALL_MAIL_DRIVER=smtp 后走 SMTP：
//   - 默认 587 STARTTLS（NEXMALL_MAIL_PORT 可覆盖）
//   - NEXMALL_MAIL_TLS=implicit 时走 465 隐式 TLS（QQ / 163 邮箱常用）
//   - NEXMALL_MAIL_USER / PASS 为账号与授权码，NEXMALL_MAIL_FROM 必须与账号一致（QQ 的要求）
package mail

import (
	"context"
	"crypto/rand"
	"crypto/tls"
	"encoding/hex"
	"fmt"
	"mime"
	"net"
	"net/smtp"
	"os"
	"path/filepath"
	"strings"
	"time"
)

const defaultFrom = "noreply@nextmall.local"

// Send 同步发送一封 HTML 邮件（测试与异步 worker 共用）。
func Send(ctx context.Context, to, subject, body string) error {
	if err := ctx.Err(); err != nil {
		return err
	}
	driver := strings.ToLower(strings.TrimSpace(os.Getenv("NEXMALL_MAIL_DRIVER")))
	if driver == "" {
		driver = "file"
	}
	switch driver {
	case "file":
		return writeFile(to, subject, body)
	case "smtp":
		return sendSMTP(to, subject, body)
	default:
		return fmt.Errorf("mail: unknown driver %q", driver)
	}
}

// From 返回发件人地址，未配置时用占位地址。
func From() string {
	if v := strings.TrimSpace(os.Getenv("NEXMALL_MAIL_FROM")); v != "" {
		return v
	}
	return defaultFrom
}

func writeFile(to, subject, body string) error {
	dir := strings.TrimSpace(os.Getenv("NEXMALL_MAIL_DIR"))
	if dir == "" {
		dir = filepath.Join("data", "mail", "outbox")
	}
	if err := os.MkdirAll(dir, 0o700); err != nil {
		return fmt.Errorf("mail: create outbox: %w", err)
	}
	var suffix [4]byte
	if _, err := rand.Read(suffix[:]); err != nil {
		return fmt.Errorf("mail: random name: %w", err)
	}
	name := fmt.Sprintf("%d-%s.eml", time.Now().UTC().UnixNano(), hex.EncodeToString(suffix[:]))
	content := buildMessage(to, subject, body)
	if err := os.WriteFile(filepath.Join(dir, name), []byte(content), 0o600); err != nil {
		return fmt.Errorf("mail: write outbox: %w", err)
	}
	return nil
}

func sendSMTP(to, subject, body string) error {
	host := strings.TrimSpace(os.Getenv("NEXMALL_MAIL_HOST"))
	if host == "" {
		return fmt.Errorf("mail: NEXMALL_MAIL_HOST is required for smtp")
	}
	implicit := isImplicitTLS()
	port := strings.TrimSpace(os.Getenv("NEXMALL_MAIL_PORT"))
	if port == "" {
		if implicit {
			port = "465"
		} else {
			port = "587"
		}
	}
	from := From()
	msg := []byte(buildMessage(to, subject, body))
	if implicit {
		return sendImplicitTLS(host, port, from, to, msg)
	}
	user := strings.TrimSpace(os.Getenv("NEXMALL_MAIL_USER"))
	pass := os.Getenv("NEXMALL_MAIL_PASS")
	var auth smtp.Auth
	if user != "" {
		auth = smtp.PlainAuth("", user, pass, host)
	}
	return smtp.SendMail(net.JoinHostPort(host, port), auth, from, []string{to}, msg)
}

// isImplicitTLS 判断是否使用 465 这类「先 TLS 再 SMTP」的连接方式。
func isImplicitTLS() bool {
	switch strings.ToLower(strings.TrimSpace(os.Getenv("NEXMALL_MAIL_TLS"))) {
	case "implicit", "ssl", "tls":
		return true
	default:
		return false
	}
}

// sendImplicitTLS 用于 QQ / 163 等 465 端口；net/smtp.SendMail 只支持 STARTTLS，不能直接用。
func sendImplicitTLS(host, port, from, to string, msg []byte) error {
	conn, err := tls.Dial("tcp", net.JoinHostPort(host, port), &tls.Config{
		ServerName: host,
		MinVersion: tls.VersionTLS12,
	})
	if err != nil {
		return fmt.Errorf("mail: tls dial: %w", err)
	}
	defer conn.Close()
	client, err := smtp.NewClient(conn, host)
	if err != nil {
		return fmt.Errorf("mail: smtp client: %w", err)
	}
	defer client.Close()
	if user := strings.TrimSpace(os.Getenv("NEXMALL_MAIL_USER")); user != "" {
		if err := client.Auth(smtp.PlainAuth("", user, os.Getenv("NEXMALL_MAIL_PASS"), host)); err != nil {
			return fmt.Errorf("mail: auth: %w", err)
		}
	}
	if err := client.Mail(from); err != nil {
		return fmt.Errorf("mail: MAIL FROM: %w", err)
	}
	if err := client.Rcpt(to); err != nil {
		return fmt.Errorf("mail: RCPT TO: %w", err)
	}
	w, err := client.Data()
	if err != nil {
		return fmt.Errorf("mail: DATA: %w", err)
	}
	if _, err := w.Write(msg); err != nil {
		return fmt.Errorf("mail: write body: %w", err)
	}
	if err := w.Close(); err != nil {
		return fmt.Errorf("mail: close body: %w", err)
	}
	return client.Quit()
}

func buildMessage(to, subject, body string) string {
	return strings.Join([]string{
		"From: " + From(),
		"To: " + to,
		"Subject: " + mime.QEncoding.Encode("utf-8", subject),
		"Date: " + time.Now().UTC().Format(time.RFC1123Z),
		"MIME-Version: 1.0",
		"Content-Type: text/html; charset=UTF-8",
		"Content-Transfer-Encoding: 8bit",
		"",
		body,
		"",
	}, "\r\n")
}
