package payment

import (
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"
)

func stripeTestConfig(base string) map[string]string {
	return map[string]string{
		"secret_key": "sk_test", "webhook_secret": "whsec_test",
		"api_base": base, "success_url": "https://shop.test/pay/ok", "cancel_url": "https://shop.test/pay/cancel",
	}
}

func TestStripeCreateQueryRefund(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Header.Get("Authorization") != "Bearer sk_test" {
			t.Errorf("missing bearer")
		}
		switch {
		case r.Method == http.MethodPost && r.URL.Path == "/v1/checkout/sessions":
			if r.Header.Get("Idempotency-Key") != "PAY1" {
				t.Errorf("missing idempotency key")
			}
			body, _ := io.ReadAll(r.Body)
			text := string(body)
			if !strings.Contains(text, "client_reference_id=PAY1") || !strings.Contains(text, "unit_amount%5D=1299") {
				t.Errorf("form missing fields: %s", text)
			}
			_, _ = w.Write([]byte(`{"id":"cs_test","url":"https://checkout.stripe.test/cs_test","payment_intent":"pi_test"}`))
		case r.Method == http.MethodGet && r.URL.Path == "/v1/payment_intents/search":
			if !strings.Contains(r.URL.RawQuery, "PAY1") {
				t.Errorf("search query missing paymentNo: %s", r.URL.RawQuery)
			}
			_, _ = w.Write([]byte(`{"data":[{"id":"pi_test","status":"succeeded"}]}`))
		case r.Method == http.MethodPost && r.URL.Path == "/v1/refunds":
			body, _ := io.ReadAll(r.Body)
			if !strings.Contains(string(body), "payment_intent=pi_test") || !strings.Contains(string(body), "amount=500") {
				t.Errorf("refund form: %s", body)
			}
			_, _ = w.Write([]byte(`{"id":"re_test","status":"succeeded"}`))
		default:
			t.Errorf("unexpected %s %s", r.Method, r.URL.Path)
			w.WriteHeader(404)
		}
	}))
	defer server.Close()

	cfg := stripeTestConfig(server.URL)
	provider := stripeProvider{}
	params, err := provider.Create(context.Background(), PayRequest{
		PaymentNo: "PAY1", Subject: "Test order", AmountMinor: 1299, Currency: "USD",
	}, cfg)
	if err != nil || params.PayURL != "https://checkout.stripe.test/cs_test" {
		t.Fatalf("create: %+v %v", params, err)
	}
	status, err := provider.Query(context.Background(), "PAY1", cfg)
	if err != nil || !status.Paid || status.ChannelTxnID != "pi_test" {
		t.Fatalf("query: %+v %v", status, err)
	}
	refund, err := provider.Refund(context.Background(), RefundRequest{RefundNo: "RF1", PaymentNo: "PAY1", AmountMinor: 500}, cfg)
	if err != nil || !refund.OK || refund.ChannelRefundID != "re_test" {
		t.Fatalf("refund: %+v %v", refund, err)
	}
}

func TestStripeCallbackSignature(t *testing.T) {
	body := []byte(`{"type":"checkout.session.completed","data":{"object":{"client_reference_id":"PAY9","payment_intent":"pi_9"}}}`)
	ts := time.Now().Unix()
	mac := hmac.New(sha256.New, []byte("whsec_test"))
	fmt.Fprintf(mac, "%d.", ts)
	mac.Write(body)
	header := fmt.Sprintf("t=%d,v1=%s", ts, hex.EncodeToString(mac.Sum(nil)))
	in := CallbackInput{Channel: "stripe", Body: body, Headers: map[string]string{"stripe-signature": header}}
	res, err := (stripeProvider{}).VerifyCallback(in, stripeTestConfig("http://127.0.0.1"))
	if err != nil || !res.Paid || res.PaymentNo != "PAY9" || res.ChannelTxnID != "pi_9" {
		t.Fatalf("callback: %+v %v", res, err)
	}

	bad := CallbackInput{Channel: "stripe", Body: body, Headers: map[string]string{"stripe-signature": fmt.Sprintf("t=%d,v1=deadbeef", ts)}}
	if _, err := (stripeProvider{}).VerifyCallback(bad, stripeTestConfig("http://127.0.0.1")); err == nil {
		t.Fatal("invalid signature must fail")
	}
}

func TestStripeCreateRequiresConfig(t *testing.T) {
	if _, err := (stripeProvider{}).Create(context.Background(), PayRequest{PaymentNo: "P", Currency: "USD", AmountMinor: 1}, map[string]string{}); err == nil {
		t.Fatal("missing secret must fail")
	}
	if _, err := (stripeProvider{}).VerifyCallback(CallbackInput{}, map[string]string{}); err == nil {
		t.Fatal("missing webhook secret must fail")
	}
}

func TestStripeProviderRegistered(t *testing.T) {
	found := false
	for _, name := range ProviderNames() {
		if name == "stripe" {
			found = true
		}
	}
	if !found {
		t.Fatal("stripe provider not registered")
	}
}
