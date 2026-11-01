package payment

import (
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
	"io"
	"net/http"
	"net/http/httptest"
	"regexp"
	"strconv"
	"strings"
	"testing"
	"time"
)

func testRSAKey(t *testing.T) *rsa.PrivateKey {
	t.Helper()
	key, err := rsa.GenerateKey(rand.Reader, 2048)
	if err != nil {
		t.Fatal(err)
	}
	return key
}

func privatePEM(t *testing.T, key *rsa.PrivateKey) string {
	t.Helper()
	der, err := x509.MarshalPKCS8PrivateKey(key)
	if err != nil {
		t.Fatal(err)
	}
	return string(pem.EncodeToMemory(&pem.Block{Type: "PRIVATE KEY", Bytes: der}))
}

func publicPEM(t *testing.T, key *rsa.PrivateKey) string {
	t.Helper()
	der, err := x509.MarshalPKIXPublicKey(&key.PublicKey)
	if err != nil {
		t.Fatal(err)
	}
	return string(pem.EncodeToMemory(&pem.Block{Type: "PUBLIC KEY", Bytes: der}))
}

type authFields struct {
	mchID, nonce, ts, serial, sig string
}

func parseAuth(t *testing.T, header string) authFields {
	t.Helper()
	if !strings.HasPrefix(header, "WECHATPAY2-SHA256-RSA2048 ") {
		t.Fatalf("bad auth scheme: %s", header)
	}
	out := authFields{}
	for _, m := range regexp.MustCompile(`([a-z_]+)="([^"]*)"`).FindAllStringSubmatch(header, -1) {
		switch m[1] {
		case "mchid":
			out.mchID = m[2]
		case "nonce_str":
			out.nonce = m[2]
		case "timestamp":
			out.ts = m[2]
		case "serial_no":
			out.serial = m[2]
		case "signature":
			out.sig = m[2]
		}
	}
	return out
}

func verifyWechatSignature(t *testing.T, pub *rsa.PublicKey, method, path, body string, a authFields) bool {
	t.Helper()
	message := method + "\n" + path + "\n" + a.ts + "\n" + a.nonce + "\n" + body + "\n"
	sum := sha256.Sum256([]byte(message))
	raw, err := base64.StdEncoding.DecodeString(a.sig)
	if err != nil {
		t.Fatal(err)
	}
	return rsa.VerifyPKCS1v15(pub, crypto.SHA256, sum[:], raw) == nil
}

func TestWechatPayCreateAndParams(t *testing.T) {
	merchant := testRSAKey(t)
	var bodySeen map[string]any
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		raw, _ := io.ReadAll(r.Body)
		bodySeen = map[string]any{}
		_ = json.Unmarshal(raw, &bodySeen)
		a := parseAuth(t, r.Header.Get("Authorization"))
		if a.mchID != "1900000001" || a.serial != "SERIAL" {
			t.Fatalf("bad auth fields: %+v", a)
		}
		if !verifyWechatSignature(t, &merchant.PublicKey, "POST", "/v3/pay/transactions/jsapi", string(raw), a) {
			t.Fatalf("request signature invalid")
		}
		_, _ = w.Write([]byte(`{"prepay_id":"wx-prepay-1"}`))
	}))
	defer srv.Close()

	cfg := map[string]string{
		"appid": "wx-app", "mch_id": "1900000001", "api_v3_key": strings.Repeat("k", 32),
		"cert_serial_no": "SERIAL", "notify_url": "https://shop.example.com/notify",
		"private_key": privatePEM(t, merchant), "api_base": srv.URL,
	}
	params, err := wechatPayProvider{}.Create(t.Context(), PayRequest{
		PaymentNo: "PAY1", Subject: "Order 1", AmountMinor: 1999, Currency: "CNY", PayerID: "openid-1",
	}, cfg)
	if err != nil {
		t.Fatal(err)
	}
	if bodySeen["out_trade_no"] != "PAY1" {
		t.Fatalf("out_trade_no = %v", bodySeen["out_trade_no"])
	}
	amount, _ := bodySeen["amount"].(map[string]any)
	if amount["total"] != float64(1999) || amount["currency"] != "CNY" {
		t.Fatalf("amount = %v", amount)
	}
	payer, _ := bodySeen["payer"].(map[string]any)
	if payer["openid"] != "openid-1" {
		t.Fatalf("payer = %v", payer)
	}
	if params.Params["package"] != "prepay_id=wx-prepay-1" || params.Params["appId"] != "wx-app" {
		t.Fatalf("params = %v", params.Params)
	}
	message := "wx-app\n" + params.Params["timeStamp"] + "\n" + params.Params["nonceStr"] + "\n" + params.Params["package"] + "\n"
	sum := sha256.Sum256([]byte(message))
	sig, _ := base64.StdEncoding.DecodeString(params.Params["paySign"])
	if err := rsa.VerifyPKCS1v15(&merchant.PublicKey, crypto.SHA256, sum[:], sig); err != nil {
		t.Fatalf("paySign invalid: %v", err)
	}
}

func TestWechatPayRequiresPayer(t *testing.T) {
	merchant := testRSAKey(t)
	cfg := map[string]string{
		"appid": "wx-app", "mch_id": "1900000001", "api_v3_key": strings.Repeat("k", 32),
		"cert_serial_no": "SERIAL", "notify_url": "https://shop.example.com/notify",
		"private_key": privatePEM(t, merchant), "api_base": "http://127.0.0.1:1",
	}
	if _, err := (wechatPayProvider{}).Create(t.Context(), PayRequest{
		PaymentNo: "PAY1", Subject: "Order 1", AmountMinor: 1999, Currency: "CNY",
	}, cfg); err == nil || !strings.Contains(err.Error(), "payer_required") {
		t.Fatalf("err = %v, want payment.payer_required", err)
	}
}

func TestWechatPayQueryAndRefund(t *testing.T) {
	merchant := testRSAKey(t)
	var refundBody map[string]any
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		raw, _ := io.ReadAll(r.Body)
		a := parseAuth(t, r.Header.Get("Authorization"))
		path := r.URL.Path
		if r.URL.RawQuery != "" {
			path += "?" + r.URL.RawQuery
		}
		if !verifyWechatSignature(t, &merchant.PublicKey, r.Method, path, string(raw), a) {
			t.Fatalf("signature invalid for %s %s", r.Method, path)
		}
		switch {
		case strings.Contains(path, "/v3/pay/transactions/out-trade-no/"):
			_, _ = w.Write([]byte(`{"trade_state":"SUCCESS","transaction_id":"42000001","trade_state_desc":"ok"}`))
		case strings.Contains(path, "/v3/refund/domestic/refunds"):
			_ = json.Unmarshal(raw, &refundBody)
			_, _ = w.Write([]byte(`{"refund_id":"50300001","status":"PROCESSING"}`))
		default:
			t.Fatalf("unexpected path %s", path)
		}
	}))
	defer srv.Close()
	cfg := map[string]string{
		"appid": "wx-app", "mch_id": "1900000001", "api_v3_key": strings.Repeat("k", 32),
		"cert_serial_no": "SERIAL", "notify_url": "https://shop.example.com/notify",
		"private_key": privatePEM(t, merchant), "api_base": srv.URL,
	}
	st, err := wechatPayProvider{}.Query(t.Context(), "PAY1", cfg)
	if err != nil {
		t.Fatal(err)
	}
	if !st.Paid || st.ChannelTxnID != "42000001" {
		t.Fatalf("status = %+v", st)
	}
	res, err := wechatPayProvider{}.Refund(t.Context(), RefundRequest{
		RefundNo: "RF1", PaymentNo: "PAY1", AmountMinor: 500, TotalMinor: 1999, Reason: "damaged",
	}, cfg)
	if err != nil || !res.OK || res.ChannelRefundID != "50300001" {
		t.Fatalf("refund = %+v, %v", res, err)
	}
	amount, _ := refundBody["amount"].(map[string]any)
	if amount["refund"] != float64(500) || amount["total"] != float64(1999) {
		t.Fatalf("refund amount = %v", amount)
	}
}

func TestWechatPayCallbackDecryptAndSign(t *testing.T) {
	merchant := testRSAKey(t)
	platform := testRSAKey(t)
	apiKey := strings.Repeat("v", 32)
	resource, _ := json.Marshal(map[string]any{
		"out_trade_no": "PAY1", "transaction_id": "42000001", "trade_state": "SUCCESS",
		"amount": map[string]any{"total": 1999, "currency": "CNY"},
	})
	block, _ := aes.NewCipher([]byte(apiKey))
	gcm, _ := cipher.NewGCM(block)
	nonce := []byte("abcdefghijkl")
	plaintext := gcm.Seal(nil, nonce, resource, []byte("payment"))
	body, _ := json.Marshal(map[string]any{
		"resource": map[string]string{
			"algorithm": "AEAD_AES_256_GCM", "ciphertext": base64.StdEncoding.EncodeToString(plaintext),
			"associated_data": "payment", "nonce": string(nonce),
		},
	})
	cfg := map[string]string{
		"appid": "wx-app", "mch_id": "1900000001", "api_v3_key": apiKey,
		"cert_serial_no": "SERIAL", "private_key": privatePEM(t, merchant),
		"platform_cert": publicPEM(t, platform),
	}
	ts := strconv.FormatInt(time.Now().Unix(), 10)
	sum := sha256.Sum256([]byte(ts + "\nnonce-1\n" + string(body) + "\n"))
	sig, _ := rsa.SignPKCS1v15(rand.Reader, platform, crypto.SHA256, sum[:])
	in := CallbackInput{Channel: "wechat_jsapi", Body: body, Headers: map[string]string{
		"wechatpay-timestamp": ts, "wechatpay-nonce": "nonce-1",
		"wechatpay-signature": base64.StdEncoding.EncodeToString(sig),
	}}
	res, err := wechatPayProvider{}.VerifyCallback(in, cfg)
	if err != nil {
		t.Fatal(err)
	}
	if !res.Paid || res.PaymentNo != "PAY1" || res.ChannelTxnID != "42000001" {
		t.Fatalf("callback = %+v", res)
	}
	in.Headers["wechatpay-signature"] = base64.StdEncoding.EncodeToString([]byte("bad"))
	if _, err := (wechatPayProvider{}).VerifyCallback(in, cfg); err == nil {
		t.Fatal("bad signature should fail")
	}
}
