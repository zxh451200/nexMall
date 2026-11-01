package payment

import (
	"bytes"
	"context"
	"crypto"
	"crypto/aes"
	"crypto/cipher"
	"crypto/rand"
	"crypto/rsa"
	"crypto/sha256"
	"crypto/x509"
	"encoding/base64"
	"encoding/json"
	"encoding/pem"
	"fmt"
	"io"
	"net/http"
	"net/url"

	"nextMall--git/core/response"
	"strconv"
	"strings"
	"time"
)

// wechatPayProvider 是微信支付 v3 JSAPI 渠道：商户私钥签名、平台证书验签、
// APIv3 key 解密回调。小程序拿到 Params 后调用 Taro.requestPayment。
type wechatPayProvider struct{}

func (wechatPayProvider) Name() string { return "wechat_jsapi" }

func init() { RegisterProvider(wechatPayProvider{}) }

type wechatPayConfig struct {
	appID          string
	mchID          string
	apiV3Key       string
	serialNo       string
	notifyURL      string
	privateKey     *rsa.PrivateKey
	platformPublic *rsa.PublicKey
	base           string
	http           *http.Client
}

func loadWechatPayConfig(cfg map[string]string) (*wechatPayConfig, error) {
	c := &wechatPayConfig{
		appID:     strings.TrimSpace(cfg["appid"]),
		mchID:     strings.TrimSpace(cfg["mch_id"]),
		apiV3Key:  strings.TrimSpace(cfg["api_v3_key"]),
		serialNo:  strings.TrimSpace(cfg["cert_serial_no"]),
		notifyURL: strings.TrimSpace(cfg["notify_url"]),
		base:      strings.TrimRight(strings.TrimSpace(cfg["api_base"]), "/"),
		http:      &http.Client{Timeout: 15 * time.Second},
	}
	if c.base == "" {
		c.base = "https://api.mch.weixin.qq.com"
	}
	if c.appID == "" || c.mchID == "" || c.serialNo == "" || strings.TrimSpace(cfg["private_key"]) == "" {
		return nil, fmt.Errorf("payment: wechat_jsapi requires appid, mch_id, cert_serial_no and private_key")
	}
	if len(c.apiV3Key) != 32 {
		return nil, fmt.Errorf("payment: wechat_jsapi api_v3_key must be 32 bytes")
	}
	key, err := parseRSAPrivateKey(cfg["private_key"])
	if err != nil {
		return nil, err
	}
	c.privateKey = key
	if certPEM := strings.TrimSpace(cfg["platform_cert"]); certPEM != "" {
		pub, err := parseRSAPublicKey(certPEM)
		if err != nil {
			return nil, err
		}
		c.platformPublic = pub
	}
	return c, nil
}

func parseRSAPrivateKey(raw string) (*rsa.PrivateKey, error) {
	block, _ := pem.Decode([]byte(strings.ReplaceAll(raw, `\n`, "\n")))
	if block == nil {
		return nil, fmt.Errorf("payment: wechat_jsapi private_key is not PEM")
	}
	if key, err := x509.ParsePKCS8PrivateKey(block.Bytes); err == nil {
		if rk, ok := key.(*rsa.PrivateKey); ok {
			return rk, nil
		}
	}
	if key, err := x509.ParsePKCS1PrivateKey(block.Bytes); err == nil {
		return key, nil
	}
	return nil, fmt.Errorf("payment: wechat_jsapi private_key is not an RSA key")
}

func parseRSAPublicKey(raw string) (*rsa.PublicKey, error) {
	block, _ := pem.Decode([]byte(strings.ReplaceAll(raw, `\n`, "\n")))
	if block == nil {
		return nil, fmt.Errorf("payment: wechat_jsapi platform_cert is not PEM")
	}
	if block.Type == "CERTIFICATE" {
		cert, err := x509.ParseCertificate(block.Bytes)
		if err != nil {
			return nil, fmt.Errorf("payment: wechat_jsapi platform_cert: %w", err)
		}
		pub, ok := cert.PublicKey.(*rsa.PublicKey)
		if !ok {
			return nil, fmt.Errorf("payment: wechat_jsapi platform_cert is not RSA")
		}
		return pub, nil
	}
	if pub, err := x509.ParsePKIXPublicKey(block.Bytes); err == nil {
		if rk, ok := pub.(*rsa.PublicKey); ok {
			return rk, nil
		}
	}
	return nil, fmt.Errorf("payment: wechat_jsapi platform_cert is not an RSA public key")
}

func (c *wechatPayConfig) signedRequest(ctx context.Context, method, path string, body []byte) ([]byte, error) {
	ts := strconv.FormatInt(time.Now().Unix(), 10)
	nonce := randomToken(16)
	message := method + "\n" + path + "\n" + ts + "\n" + nonce + "\n" + string(body) + "\n"
	sum := sha256.Sum256([]byte(message))
	sig, err := rsa.SignPKCS1v15(rand.Reader, c.privateKey, crypto.SHA256, sum[:])
	if err != nil {
		return nil, err
	}
	var reader io.Reader
	if len(body) > 0 {
		reader = bytes.NewReader(body)
	}
	req, err := http.NewRequestWithContext(ctx, method, c.base+path, reader)
	if err != nil {
		return nil, err
	}
	req.Header.Set("Accept", "application/json")
	if len(body) > 0 {
		req.Header.Set("Content-Type", "application/json")
	}
	req.Header.Set("Authorization", fmt.Sprintf(
		`WECHATPAY2-SHA256-RSA2048 mchid="%s",nonce_str="%s",timestamp="%s",serial_no="%s",signature="%s"`,
		c.mchID, nonce, ts, c.serialNo, base64.StdEncoding.EncodeToString(sig),
	))
	res, err := c.http.Do(req)
	if err != nil {
		return nil, err
	}
	defer res.Body.Close()
	payload, err := io.ReadAll(io.LimitReader(res.Body, 1<<20))
	if err != nil {
		return nil, err
	}
	if res.StatusCode < 200 || res.StatusCode >= 300 {
		return nil, fmt.Errorf("payment: wechat_jsapi %s %s -> HTTP %d: %s", method, path, res.StatusCode, strings.TrimSpace(string(payload)))
	}
	return payload, nil
}

func (wechatPayProvider) Create(ctx context.Context, req PayRequest, cfg map[string]string) (*PayParams, error) {
	c, err := loadWechatPayConfig(cfg)
	if err != nil {
		return nil, err
	}
	if strings.ToUpper(req.Currency) != "CNY" {
		return nil, fmt.Errorf("payment: wechat_jsapi only supports CNY, got %s", req.Currency)
	}
	payer := strings.TrimSpace(req.PayerID)
	if payer == "" {
		return nil, response.BadRequest("payment.payer_required")
	}
	if c.notifyURL == "" {
		return nil, fmt.Errorf("payment: wechat_jsapi notify_url is required")
	}
	body, _ := json.Marshal(map[string]any{
		"appid": c.appID, "mchid": c.mchID, "description": req.Subject,
		"out_trade_no": req.PaymentNo, "notify_url": c.notifyURL,
		"amount": map[string]any{"total": req.AmountMinor, "currency": "CNY"},
		"payer":  map[string]string{"openid": payer},
	})
	payload, err := c.signedRequest(ctx, http.MethodPost, "/v3/pay/transactions/jsapi", body)
	if err != nil {
		return nil, err
	}
	var created struct {
		PrepayID string `json:"prepay_id"`
	}
	if err := json.Unmarshal(payload, &created); err != nil || created.PrepayID == "" {
		return nil, fmt.Errorf("payment: wechat_jsapi create response missing prepay_id")
	}
	ts := strconv.FormatInt(time.Now().Unix(), 10)
	nonce := randomToken(16)
	pkg := "prepay_id=" + created.PrepayID
	message := c.appID + "\n" + ts + "\n" + nonce + "\n" + pkg + "\n"
	sum := sha256.Sum256([]byte(message))
	sig, err := rsa.SignPKCS1v15(rand.Reader, c.privateKey, crypto.SHA256, sum[:])
	if err != nil {
		return nil, err
	}
	return &PayParams{Params: map[string]string{
		"appId": c.appID, "timeStamp": ts, "nonceStr": nonce, "package": pkg,
		"signType": "RSA", "paySign": base64.StdEncoding.EncodeToString(sig),
	}}, nil
}

func (wechatPayProvider) Query(ctx context.Context, paymentNo string, cfg map[string]string) (*ChannelStatus, error) {
	c, err := loadWechatPayConfig(cfg)
	if err != nil {
		return nil, err
	}
	path := "/v3/pay/transactions/out-trade-no/" + url.PathEscape(paymentNo) + "?mchid=" + url.QueryEscape(c.mchID)
	payload, err := c.signedRequest(ctx, http.MethodGet, path, nil)
	if err != nil {
		return nil, err
	}
	var res struct {
		TradeState     string `json:"trade_state"`
		TransactionID  string `json:"transaction_id"`
		TradeStateDesc string `json:"trade_state_desc"`
	}
	if err := json.Unmarshal(payload, &res); err != nil {
		return nil, err
	}
	out := &ChannelStatus{ChannelTxnID: res.TransactionID}
	switch res.TradeState {
	case "SUCCESS", "REFUND":
		out.Paid = true
	case "CLOSED", "REVOKED", "PAYERROR":
		out.Failed = true
		out.Reason = res.TradeStateDesc
	}
	return out, nil
}

func (wechatPayProvider) Refund(ctx context.Context, req RefundRequest, cfg map[string]string) (*RefundResult, error) {
	c, err := loadWechatPayConfig(cfg)
	if err != nil {
		return nil, err
	}
	body, _ := json.Marshal(map[string]any{
		"out_trade_no": req.PaymentNo, "out_refund_no": req.RefundNo,
		"reason": req.Reason,
		"amount": map[string]any{"refund": req.AmountMinor, "total": req.TotalMinor, "currency": "CNY"},
	})
	payload, err := c.signedRequest(ctx, http.MethodPost, "/v3/refund/domestic/refunds", body)
	if err != nil {
		return &RefundResult{OK: false, Reason: err.Error()}, nil
	}
	var res struct {
		RefundID string `json:"refund_id"`
		Status   string `json:"status"`
	}
	if err := json.Unmarshal(payload, &res); err != nil {
		return nil, err
	}
	if res.Status == "CLOSED" || res.Status == "ABNORMAL" {
		return &RefundResult{OK: false, Reason: "refund " + res.Status}, nil
	}
	return &RefundResult{OK: true, ChannelRefundID: res.RefundID}, nil
}

func (wechatPayProvider) VerifyCallback(in CallbackInput, cfg map[string]string) (*CallbackResult, error) {
	c, err := loadWechatPayConfig(cfg)
	if err != nil {
		return nil, err
	}
	if c.platformPublic == nil {
		return nil, fmt.Errorf("payment: wechat_jsapi callback requires platform_cert")
	}
	ts := headerOf(in.Headers, "Wechatpay-Timestamp")
	nonce := headerOf(in.Headers, "Wechatpay-Nonce")
	sig := headerOf(in.Headers, "Wechatpay-Signature")
	if ts == "" || nonce == "" || sig == "" {
		return nil, fmt.Errorf("payment: missing Wechatpay signature headers")
	}
	unix, err := strconv.ParseInt(ts, 10, 64)
	if err != nil {
		return nil, fmt.Errorf("payment: bad Wechatpay-Timestamp")
	}
	if d := time.Since(time.Unix(unix, 0)); d > 5*time.Minute || d < -5*time.Minute {
		return nil, fmt.Errorf("payment: wechat callback timestamp out of window")
	}
	sigBytes, err := base64.StdEncoding.DecodeString(sig)
	if err != nil {
		return nil, fmt.Errorf("payment: bad Wechatpay-Signature")
	}
	sum := sha256.Sum256([]byte(ts + "\n" + nonce + "\n" + string(in.Body) + "\n"))
	if err := rsa.VerifyPKCS1v15(c.platformPublic, crypto.SHA256, sum[:], sigBytes); err != nil {
		return nil, fmt.Errorf("payment: invalid wechat callback signature")
	}
	var body struct {
		Resource struct {
			Algorithm      string `json:"algorithm"`
			Ciphertext     string `json:"ciphertext"`
			AssociatedData string `json:"associated_data"`
			Nonce          string `json:"nonce"`
		} `json:"resource"`
	}
	if err := json.Unmarshal(in.Body, &body); err != nil {
		return nil, fmt.Errorf("payment: bad wechat callback body")
	}
	if body.Resource.Algorithm != "AEAD_AES_256_GCM" {
		return nil, fmt.Errorf("payment: unsupported wechat callback algorithm %q", body.Resource.Algorithm)
	}
	plain, err := decryptWechatResource(c.apiV3Key, body.Resource.Nonce, body.Resource.AssociatedData, body.Resource.Ciphertext)
	if err != nil {
		return nil, err
	}
	var res struct {
		OutTradeNo     string `json:"out_trade_no"`
		TransactionID  string `json:"transaction_id"`
		TradeState     string `json:"trade_state"`
		TradeStateDesc string `json:"trade_state_desc"`
	}
	if err := json.Unmarshal(plain, &res); err != nil {
		return nil, fmt.Errorf("payment: bad wechat callback resource")
	}
	if res.OutTradeNo == "" {
		return nil, fmt.Errorf("payment: wechat callback missing out_trade_no")
	}
	out := &CallbackResult{PaymentNo: res.OutTradeNo, ChannelTxnID: res.TransactionID}
	switch res.TradeState {
	case "SUCCESS":
		out.Paid = true
	case "CLOSED", "REVOKED", "PAYERROR":
		out.Failed = true
		out.Reason = res.TradeStateDesc
	default:
		return nil, fmt.Errorf("payment: unexpected wechat trade_state %q", res.TradeState)
	}
	return out, nil
}

func decryptWechatResource(key, nonce, associatedData, ciphertext string) ([]byte, error) {
	block, err := aes.NewCipher([]byte(key))
	if err != nil {
		return nil, err
	}
	gcm, err := cipher.NewGCM(block)
	if err != nil {
		return nil, err
	}
	raw, err := base64.StdEncoding.DecodeString(ciphertext)
	if err != nil {
		return nil, fmt.Errorf("payment: decode wechat ciphertext: %w", err)
	}
	plain, err := gcm.Open(nil, []byte(nonce), raw, []byte(associatedData))
	if err != nil {
		return nil, fmt.Errorf("payment: decrypt wechat resource: %w", err)
	}
	return plain, nil
}
