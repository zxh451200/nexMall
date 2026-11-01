package payment

import (
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"time"
)

// stripeProvider 是 Stripe Checkout 渠道实现：
//   - Create 创建 Checkout Session（Idempotency-Key = paymentNo），返回托管收银台 URL；
//   - Query 通过 PaymentIntent Search 按 metadata.payment_no 找回支付意图；
//   - Refund 对找回的 PaymentIntent 发起退款；
//   - VerifyCallback 校验 Stripe-Signature（t + HMAC-SHA256），支持 5 分钟时间窗。
//
// 渠道配置（加密 ConfigJSON）键：secret_key、webhook_secret、success_url、cancel_url、api_base（测试用）。
// 不接真实 Stripe 时不会注册渠道，也不会被默认 mock 渠道选中。
type stripeProvider struct{}

func (stripeProvider) Name() string { return "stripe" }

func stripeConfig(cfg map[string]string) (secret, webhook, base, success, cancel string) {
	secret = strings.TrimSpace(cfg["secret_key"])
	webhook = strings.TrimSpace(cfg["webhook_secret"])
	base = strings.TrimRight(strings.TrimSpace(cfg["api_base"]), "/")
	if base == "" {
		base = "https://api.stripe.com"
	}
	success = strings.TrimSpace(cfg["success_url"])
	cancel = strings.TrimSpace(cfg["cancel_url"])
	return
}

func stripeCall(ctx context.Context, base, secret, method, path string, form url.Values, idem string) ([]byte, int, error) {
	parsed, err := url.Parse(base)
	if err != nil || (parsed.Scheme != "http" && parsed.Scheme != "https") || parsed.Host == "" {
		return nil, 0, fmt.Errorf("stripe: invalid api_base")
	}
	var body io.Reader
	if form != nil {
		body = strings.NewReader(form.Encode())
	}
	req, err := http.NewRequestWithContext(ctx, method, base+path, body)
	if err != nil {
		return nil, 0, err
	}
	req.Header.Set("Authorization", "Bearer "+secret)
	if form != nil {
		req.Header.Set("Content-Type", "application/x-www-form-urlencoded")
	}
	if idem != "" {
		req.Header.Set("Idempotency-Key", idem)
	}
	client := &http.Client{Timeout: 15 * time.Second}
	res, err := client.Do(req)
	if err != nil {
		return nil, 0, err
	}
	defer res.Body.Close()
	payload, err := io.ReadAll(io.LimitReader(res.Body, 1<<20))
	if err != nil {
		return nil, res.StatusCode, err
	}
	if res.StatusCode < 200 || res.StatusCode >= 300 {
		return payload, res.StatusCode, fmt.Errorf("stripe: HTTP %d: %s", res.StatusCode, strings.TrimSpace(string(payload)))
	}
	return payload, res.StatusCode, nil
}

func (stripeProvider) Create(ctx context.Context, req PayRequest, cfg map[string]string) (*PayParams, error) {
	secret, _, base, success, cancel := stripeConfig(cfg)
	if secret == "" {
		return nil, fmt.Errorf("stripe: secret_key is required")
	}
	successURL := strings.TrimSpace(req.ReturnURL)
	if successURL == "" {
		successURL = success
	}
	if successURL == "" {
		return nil, fmt.Errorf("stripe: success_url is required")
	}
	cancelURL := cancel
	if cancelURL == "" {
		cancelURL = successURL
	}
	form := url.Values{}
	form.Set("mode", "payment")
	form.Set("success_url", successURL)
	form.Set("cancel_url", cancelURL)
	form.Set("client_reference_id", req.PaymentNo)
	form.Set("metadata[payment_no]", req.PaymentNo)
	form.Set("line_items[0][quantity]", "1")
	form.Set("line_items[0][price_data][currency]", strings.ToLower(req.Currency))
	form.Set("line_items[0][price_data][unit_amount]", strconv.FormatInt(req.AmountMinor, 10))
	form.Set("line_items[0][price_data][product_data][name]", req.Subject)
	form.Set("payment_intent_data[metadata][payment_no]", req.PaymentNo)

	payload, _, err := stripeCall(ctx, base, secret, http.MethodPost, "/v1/checkout/sessions", form, req.PaymentNo)
	if err != nil {
		return nil, err
	}
	var session struct {
		ID            string `json:"id"`
		URL           string `json:"url"`
		PaymentIntent string `json:"payment_intent"`
	}
	if err := json.Unmarshal(payload, &session); err != nil {
		return nil, fmt.Errorf("stripe: decode session: %w", err)
	}
	if session.URL == "" {
		return nil, fmt.Errorf("stripe: session url missing")
	}
	return &PayParams{PayURL: session.URL, Params: map[string]string{
		"session_id": session.ID, "payment_intent": session.PaymentIntent,
	}}, nil
}

type stripeIntent struct {
	ID     string `json:"id"`
	Status string `json:"status"`
}

func stripeFindIntent(ctx context.Context, base, secret, paymentNo string) (*stripeIntent, error) {
	query := "metadata['payment_no']:'" + strings.ReplaceAll(paymentNo, "'", "") + "'"
	path := "/v1/payment_intents/search?query=" + url.QueryEscape(query)
	payload, _, err := stripeCall(ctx, base, secret, http.MethodGet, path, nil, "")
	if err != nil {
		return nil, err
	}
	var parsed struct {
		Data []stripeIntent `json:"data"`
	}
	if err := json.Unmarshal(payload, &parsed); err != nil {
		return nil, fmt.Errorf("stripe: decode intent search: %w", err)
	}
	if len(parsed.Data) == 0 {
		return nil, nil
	}
	return &parsed.Data[0], nil
}

func (stripeProvider) Query(ctx context.Context, paymentNo string, cfg map[string]string) (*ChannelStatus, error) {
	secret, _, base, _, _ := stripeConfig(cfg)
	if secret == "" {
		return nil, fmt.Errorf("stripe: secret_key is required")
	}
	intent, err := stripeFindIntent(ctx, base, secret, paymentNo)
	if err != nil {
		return nil, err
	}
	if intent == nil {
		return &ChannelStatus{}, nil
	}
	switch intent.Status {
	case "succeeded":
		return &ChannelStatus{Paid: true, ChannelTxnID: intent.ID}, nil
	case "canceled":
		return &ChannelStatus{Failed: true, ChannelTxnID: intent.ID, Reason: "payment canceled"}, nil
	default:
		return &ChannelStatus{}, nil
	}
}

func (stripeProvider) Refund(ctx context.Context, req RefundRequest, cfg map[string]string) (*RefundResult, error) {
	secret, _, base, _, _ := stripeConfig(cfg)
	if secret == "" {
		return &RefundResult{OK: false, Reason: "stripe secret_key is required"}, nil
	}
	intent, err := stripeFindIntent(ctx, base, secret, req.PaymentNo)
	if err != nil {
		return nil, err
	}
	if intent == nil || intent.ID == "" {
		return &RefundResult{OK: false, Reason: "stripe payment intent not found"}, nil
	}
	form := url.Values{}
	form.Set("payment_intent", intent.ID)
	form.Set("amount", strconv.FormatInt(req.AmountMinor, 10))
	form.Set("metadata[refund_no]", req.RefundNo)
	payload, _, err := stripeCall(ctx, base, secret, http.MethodPost, "/v1/refunds", form, req.RefundNo)
	if err != nil {
		return nil, err
	}
	var refund struct {
		ID     string `json:"id"`
		Status string `json:"status"`
	}
	if err := json.Unmarshal(payload, &refund); err != nil {
		return nil, err
	}
	if refund.Status != "succeeded" {
		return &RefundResult{OK: false, Reason: "stripe refund status " + refund.Status}, nil
	}
	return &RefundResult{OK: true, ChannelRefundID: refund.ID}, nil
}

// stripeSignature 解析 Stripe-Signature: t=...,v1=...
func stripeSignature(header string) (int64, []string, error) {
	var timestamp int64
	var signatures []string
	for _, part := range strings.Split(header, ",") {
		key, value, ok := strings.Cut(strings.TrimSpace(part), "=")
		if !ok {
			continue
		}
		switch key {
		case "t":
			parsed, err := strconv.ParseInt(value, 10, 64)
			if err != nil {
				return 0, nil, err
			}
			timestamp = parsed
		case "v1":
			signatures = append(signatures, value)
		}
	}
	if timestamp == 0 || len(signatures) == 0 {
		return 0, nil, fmt.Errorf("stripe: signature header incomplete")
	}
	return timestamp, signatures, nil
}

func stripeSign(secret string, timestamp int64, body []byte) string {
	mac := hmac.New(sha256.New, []byte(secret))
	fmt.Fprintf(mac, "%d.", timestamp)
	mac.Write(body)
	return hex.EncodeToString(mac.Sum(nil))
}

func (stripeProvider) VerifyCallback(in CallbackInput, cfg map[string]string) (*CallbackResult, error) {
	_, webhook, _, _, _ := stripeConfig(cfg)
	if webhook == "" {
		return nil, fmt.Errorf("stripe: webhook_secret is required")
	}
	header := headerOf(in.Headers, "stripe-signature")
	timestamp, signatures, err := stripeSignature(header)
	if err != nil {
		return nil, err
	}
	if delta := time.Since(time.Unix(timestamp, 0)); delta > 5*time.Minute || delta < -5*time.Minute {
		return nil, fmt.Errorf("stripe: signature timestamp outside tolerance")
	}
	expected := stripeSign(webhook, timestamp, in.Body)
	valid := false
	for _, signature := range signatures {
		if hmac.Equal([]byte(expected), []byte(signature)) {
			valid = true
			break
		}
	}
	if !valid {
		return nil, fmt.Errorf("stripe: invalid signature")
	}

	var event struct {
		Type string `json:"type"`
		Data struct {
			Object struct {
				ClientReferenceID string            `json:"client_reference_id"`
				Metadata          map[string]string `json:"metadata"`
				PaymentIntent     string            `json:"payment_intent"`
			} `json:"object"`
		} `json:"data"`
	}
	if err := json.Unmarshal(in.Body, &event); err != nil {
		return nil, err
	}
	paymentNo := strings.TrimSpace(event.Data.Object.ClientReferenceID)
	if paymentNo == "" {
		paymentNo = strings.TrimSpace(event.Data.Object.Metadata["payment_no"])
	}
	if paymentNo == "" {
		return nil, fmt.Errorf("stripe: event has no payment_no")
	}
	result := &CallbackResult{PaymentNo: paymentNo, ChannelTxnID: event.Data.Object.PaymentIntent}
	switch event.Type {
	case "checkout.session.completed", "payment_intent.succeeded":
		result.Paid = true
	case "checkout.session.expired", "payment_intent.payment_failed", "payment_intent.canceled":
		result.Failed = true
		result.Reason = event.Type
	default:
		return nil, fmt.Errorf("stripe: ignored event %s", event.Type)
	}
	return result, nil
}

func init() { RegisterProvider(stripeProvider{}) }
