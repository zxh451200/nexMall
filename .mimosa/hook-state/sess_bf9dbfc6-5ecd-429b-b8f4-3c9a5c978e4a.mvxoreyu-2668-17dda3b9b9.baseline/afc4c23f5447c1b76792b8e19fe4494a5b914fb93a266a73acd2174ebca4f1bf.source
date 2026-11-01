package trade

import (
	"context"
	"net/http"
	"testing"
	"time"

	"github.com/DATA-DOG/go-sqlmock"
	"gorm.io/driver/mysql"
	"gorm.io/gorm"

	"nextMall--git/core/response"
	"nextMall--git/pkg/idgen"
	payclient "nextMall--git/plugins/payment"
)

const (
	testOrderID  idgen.ID = 900001
	testGroupID  idgen.ID = 900002
	testTenantID idgen.ID = 900003
)

var testNow = time.Date(2025, 1, 1, 0, 0, 0, 0, time.UTC)

func TestMain(m *testing.M) {
	if err := idgen.Init(1); err != nil {
		panic(err)
	}
	m.Run()
}

// refundMockDB 用 sqlmock 提供不连库的 GORM 连接；真实迁移与唯一索引见文件末尾的跳过用例。
func refundMockDB(t *testing.T) (*gorm.DB, sqlmock.Sqlmock) {
	t.Helper()
	sqlDB, mock, err := sqlmock.New()
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = sqlDB.Close() })
	db, err := gorm.Open(mysql.New(mysql.Config{Conn: sqlDB, SkipInitializeWithVersion: true}), &gorm.Config{
		DisableAutomaticPing: true,
		NowFunc:              func() time.Time { return testNow },
	})
	if err != nil {
		t.Fatal(err)
	}
	return db, mock
}

func orderRow(status string, total, refunded int64) *sqlmock.Rows {
	return sqlmock.NewRows([]string{
		"id", "tenant_id", "group_id", "shop_tid", "order_no", "status",
		"total_minor", "refunded_minor", "currency", "currency_expert", "created_at", "updated_at",
	}).AddRow(
		int64(testOrderID), int64(testTenantID), int64(testGroupID), int64(testTenantID), "O-TEST", status,
		total, refunded, "USD", 2, testNow, testNow,
	)
}

func refundRow(id idgen.ID, amount int64, reason, status, idem string) *sqlmock.Rows {
	return sqlmock.NewRows([]string{
		"id", "created_at", "updated_at", "tenant_id", "order_id", "group_id",
		"amount_minor", "currency", "currency_expert", "reason", "status", "idem_key",
	}).AddRow(
		int64(id), testNow, testNow, int64(testTenantID), int64(testOrderID), int64(testGroupID),
		amount, "USD", 2, reason, status, idem,
	)
}

func TestRefundAmount(t *testing.T) {
	cases := []struct {
		name      string
		total     int64
		refunded  int64
		requested int64
		want      int64
		wantCode  int
	}{
		{"部分退款", 1000, 0, 300, 300, 0},
		{"第二次部分退款累计", 1000, 300, 700, 700, 0},
		{"超额退款", 1000, 300, 701, 0, http.StatusBadRequest},
		{"负数金额", 1000, 0, -1, 0, http.StatusBadRequest},
		{"零表示退剩余全额", 1000, 250, 0, 750, 0},
		{"已无剩余可退", 1000, 1000, 0, 0, http.StatusConflict},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			got, err := refundAmount(tc.total, tc.refunded, tc.requested)
			if tc.wantCode == 0 {
				if err != nil {
					t.Fatalf("unexpected error: %v", err)
				}
				if got != tc.want {
					t.Fatalf("amount = %d, want %d", got, tc.want)
				}
				return
			}
			if err == nil {
				t.Fatalf("want error %d, got amount %d", tc.wantCode, got)
			}
			e, ok := err.(*response.Error)
			if !ok || e.Status != tc.wantCode {
				t.Fatalf("error = %#v, want status %d", err, tc.wantCode)
			}
		})
	}
}

// stubPay 用接缝替身脱离支付插件：queryPayment/createRefund 都按成功回包。
func stubPay(t *testing.T) {
	t.Helper()
	oldQ, oldC := queryPaymentFn, createRefundFn
	queryPaymentFn = func(ctx context.Context, bizType, bizNo string) (*payclient.OrderView, error) {
		return &payclient.OrderView{PaymentNo: "PAY1", Channel: "mock", Status: payclient.StatusPaid}, nil
	}
	createRefundFn = func(ctx context.Context, in payclient.RefundInput) (*payclient.RefundView, error) {
		return &payclient.RefundView{RefundNo: "RF1", Status: "succeeded"}, nil
	}
	t.Cleanup(func() { queryPaymentFn, createRefundFn = oldQ, oldC })
}

func TestRefundPartialTwiceAccumulates(t *testing.T) {
	db, mock := refundMockDB(t)
	svc := NewService(db)
	stubPay(t)

	// 第一笔：建 pending 退款单 →（替身的渠道退款）→ finalizeRefund 落账 → 回读。
	mock.ExpectBegin()
	mock.ExpectQuery("SELECT \\* FROM `biz_trade_order` WHERE id = \\?").WillReturnRows(orderRow(OrderPaid, 1000, 0))
	mock.ExpectExec("INSERT INTO `biz_refund`").WillReturnResult(sqlmock.NewResult(101, 1))
	mock.ExpectCommit()
	mock.ExpectBegin()
	mock.ExpectQuery("SELECT \\* FROM `biz_refund` WHERE id = \\?").WillReturnRows(refundRow(101, 400, "第一笔", RefundPending, ""))
	mock.ExpectQuery("SELECT \\* FROM `biz_trade_order` WHERE id = \\?").WillReturnRows(orderRow(OrderPaid, 1000, 0))
	mock.ExpectExec("UPDATE `biz_trade_order` SET `refunded_minor`=\\?,`updated_at`=\\? WHERE id = \\?").
		WillReturnResult(sqlmock.NewResult(1, 1))
	mock.ExpectExec("UPDATE `biz_refund` SET `status`=\\?,`updated_at`=\\? WHERE id = \\?").
		WillReturnResult(sqlmock.NewResult(1, 1))
	mock.ExpectCommit()
	mock.ExpectQuery("SELECT \\* FROM `biz_refund` WHERE id = \\?").WillReturnRows(refundRow(101, 400, "第一笔", RefundSucceeded, ""))

	first, err := svc.Refund(context.Background(), testOrderID, RefundForm{AmountMinor: 400, Reason: "第一笔"})
	if err != nil {
		t.Fatalf("first refund: %v", err)
	}
	if first.AmountMinor != 400 || first.Status != RefundSucceeded {
		t.Fatalf("first refund = %+v", first)
	}

	// 第二笔：累计后达到全额，订单翻 refunded。
	mock.ExpectBegin()
	mock.ExpectQuery("SELECT \\* FROM `biz_trade_order` WHERE id = \\?").WillReturnRows(orderRow(OrderPaid, 1000, 400))
	mock.ExpectExec("INSERT INTO `biz_refund`").WillReturnResult(sqlmock.NewResult(102, 1))
	mock.ExpectCommit()
	mock.ExpectBegin()
	mock.ExpectQuery("SELECT \\* FROM `biz_refund` WHERE id = \\?").WillReturnRows(refundRow(102, 600, "第二笔", RefundPending, ""))
	mock.ExpectQuery("SELECT \\* FROM `biz_trade_order` WHERE id = \\?").WillReturnRows(orderRow(OrderPaid, 1000, 400))
	mock.ExpectExec("UPDATE `biz_trade_order` SET `refunded_minor`=\\?,`status`=\\?,`updated_at`=\\? WHERE id = \\?").
		WillReturnResult(sqlmock.NewResult(1, 1))
	mock.ExpectExec("UPDATE `biz_refund` SET `status`=\\?,`updated_at`=\\? WHERE id = \\?").
		WillReturnResult(sqlmock.NewResult(1, 1))
	mock.ExpectCommit()
	mock.ExpectQuery("SELECT \\* FROM `biz_refund` WHERE id = \\?").WillReturnRows(refundRow(102, 600, "第二笔", RefundSucceeded, ""))

	second, err := svc.Refund(context.Background(), testOrderID, RefundForm{AmountMinor: 600, Reason: "第二笔"})
	if err != nil {
		t.Fatalf("second refund: %v", err)
	}
	if second.AmountMinor != 600 {
		t.Fatalf("second refund amount = %d, want 600", second.AmountMinor)
	}
	if err := mock.ExpectationsWereMet(); err != nil {
		t.Fatal(err)
	}
}

func TestRefundFullByZero(t *testing.T) {
	db, mock := refundMockDB(t)
	svc := NewService(db)
	stubPay(t)

	mock.ExpectBegin()
	mock.ExpectQuery("SELECT \\* FROM `biz_trade_order` WHERE id = \\?").WillReturnRows(orderRow(OrderShipped, 1000, 250))
	mock.ExpectExec("INSERT INTO `biz_refund`").WillReturnResult(sqlmock.NewResult(103, 1))
	mock.ExpectCommit()
	mock.ExpectBegin()
	mock.ExpectQuery("SELECT \\* FROM `biz_refund` WHERE id = \\?").WillReturnRows(refundRow(103, 750, "全额退款", RefundPending, ""))
	mock.ExpectQuery("SELECT \\* FROM `biz_trade_order` WHERE id = \\?").WillReturnRows(orderRow(OrderShipped, 1000, 250))
	mock.ExpectExec("UPDATE `biz_trade_order` SET `refunded_minor`=\\?,`status`=\\?,`updated_at`=\\? WHERE id = \\?").
		WillReturnResult(sqlmock.NewResult(1, 1))
	mock.ExpectExec("UPDATE `biz_refund` SET `status`=\\?,`updated_at`=\\? WHERE id = \\?").
		WillReturnResult(sqlmock.NewResult(1, 1))
	mock.ExpectCommit()
	mock.ExpectQuery("SELECT \\* FROM `biz_refund` WHERE id = \\?").WillReturnRows(refundRow(103, 750, "全额退款", RefundSucceeded, ""))

	v, err := svc.Refund(context.Background(), testOrderID, RefundForm{Reason: "全额退款"})
	if err != nil {
		t.Fatalf("refund: %v", err)
	}
	if v.AmountMinor != 750 {
		t.Fatalf("amount = %d, want 750", v.AmountMinor)
	}
	if err := mock.ExpectationsWereMet(); err != nil {
		t.Fatal(err)
	}
}

func TestRefundOverAmountDoesNotWrite(t *testing.T) {
	db, mock := refundMockDB(t)
	svc := NewService(db)

	mock.ExpectBegin()
	mock.ExpectQuery("SELECT \\* FROM `biz_trade_order` WHERE id = \\?").WillReturnRows(orderRow(OrderPaid, 1000, 200))
	mock.ExpectRollback()

	_, err := svc.Refund(context.Background(), testOrderID, RefundForm{AmountMinor: 801})
	e, ok := err.(*response.Error)
	if !ok || e.Status != http.StatusBadRequest {
		t.Fatalf("error = %v, want 400", err)
	}
	if err := mock.ExpectationsWereMet(); err != nil {
		t.Fatal(err)
	}
}

func TestRefundIdempotentReplay(t *testing.T) {
	db, mock := refundMockDB(t)
	svc := NewService(db)

	mock.ExpectBegin()
	mock.ExpectQuery("SELECT \\* FROM `biz_trade_order` WHERE id = \\?").WillReturnRows(orderRow(OrderRefunded, 1000, 1000))
	mock.ExpectQuery("SELECT \\* FROM `biz_refund` WHERE order_id = \\? AND idem_key = \\?").
		WillReturnRows(refundRow(7001, 1000, "首次退款", RefundSucceeded, "dup-1"))
	mock.ExpectCommit()
	// 幂等重放路径还会在事务外按订单+idemKey 回读退款单。
	mock.ExpectQuery("SELECT \\* FROM `biz_refund` WHERE order_id = \\? AND idem_key = \\?").
		WillReturnRows(refundRow(7001, 1000, "首次退款", RefundSucceeded, "dup-1"))

	// 重放时金额与首次不同，也必须返回首次结果，不写新退款。
	v, err := svc.Refund(context.Background(), testOrderID, RefundForm{AmountMinor: 100, IdemKey: "dup-1"})
	if err != nil {
		t.Fatalf("replay: %v", err)
	}
	if v.ID != 7001 || v.AmountMinor != 1000 || v.Reason != "首次退款" {
		t.Fatalf("replay view = %+v", v)
	}
	if err := mock.ExpectationsWereMet(); err != nil {
		t.Fatal(err)
	}
}

// TestRefundAgainstRealDatabase 需要真实 MySQL/PostgreSQL：验证 006 迁移、唯一索引冲突与
// SELECT ... FOR UPDATE 的并发串行化，sqlmock 无法覆盖。主会话统一 migrate 后再执行。
func TestRefundAgainstRealDatabase(t *testing.T) {
	t.Skip("需要真实数据库（迁移 006 / uk_biz_refund_idem / 行锁并发），不连库时不执行")
}
