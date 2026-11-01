package mail

import (
	"context"
	"errors"
	"log"
	"os"
	"strconv"
	"sync"
	"time"
)

// 异步发送队列：注册 / 找回密码 / 重发验证邮件都不再阻塞请求线程。
// 队列满时 Enqueue 返回错误，由调用方决定是否提示用户稍后重试。

var (
	queueMu   sync.Mutex
	queue     chan job
	queueDone sync.WaitGroup
	queueOff  bool
)

type job struct {
	to      string
	subject string
	body    string
}

// ErrQueueFull 表示异步队列已满。
var ErrQueueFull = errors.New("mail: queue is full")

// Enqueue 把一封 HTML 邮件放进后台队列；首次调用时启动 worker。
func Enqueue(to, subject, body string) error {
	queueMu.Lock()
	if queue == nil {
		startQueueLocked()
	}
	if queueOff {
		queueMu.Unlock()
		return errors.New("mail: queue is shut down")
	}
	q := queue
	queueMu.Unlock()

	select {
	case q <- job{to: to, subject: subject, body: body}:
		return nil
	default:
		return ErrQueueFull
	}
}

// Shutdown 停止接收新任务并等待队列里剩余邮件发完（最多等到 ctx 超时）。
func Shutdown(ctx context.Context) error {
	queueMu.Lock()
	if queue == nil || queueOff {
		queueMu.Unlock()
		return nil
	}
	queueOff = true
	close(queue)
	q := queue
	queueMu.Unlock()
	_ = q

	done := make(chan struct{})
	go func() {
		queueDone.Wait()
		close(done)
	}()
	select {
	case <-done:
		return nil
	case <-ctx.Done():
		return ctx.Err()
	}
}

func startQueueLocked() {
	size := envInt("NEXMALL_MAIL_QUEUE_SIZE", 512)
	workers := envInt("NEXMALL_MAIL_WORKERS", 2)
	if size < 1 {
		size = 1
	}
	if workers < 1 {
		workers = 1
	}
	queue = make(chan job, size)
	for i := 0; i < workers; i++ {
		queueDone.Add(1)
		go func() {
			defer queueDone.Done()
			for j := range queue {
				ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
				err := Send(ctx, j.to, j.subject, j.body)
				cancel()
				if err != nil {
					// 不打印收件人邮箱，避免日志里出现 PII。
					log.Printf("mail: async send failed: %v", err)
				}
			}
		}()
	}
}

func envInt(key string, fallback int) int {
	raw := os.Getenv(key)
	if raw == "" {
		return fallback
	}
	n, err := strconv.Atoi(raw)
	if err != nil {
		return fallback
	}
	return n
}
