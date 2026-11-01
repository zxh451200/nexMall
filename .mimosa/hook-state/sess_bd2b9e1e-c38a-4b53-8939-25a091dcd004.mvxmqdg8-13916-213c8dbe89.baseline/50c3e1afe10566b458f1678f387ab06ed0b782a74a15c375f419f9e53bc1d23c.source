package trade

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"math/big"
	"sort"
	"strconv"
	"strings"
	"time"

	"gorm.io/gorm"
	"gorm.io/gorm/clause"

	"nextMall--git/core/response"
	"nextMall--git/internal/modules/catalog"
	"nextMall--git/internal/modules/member"
	"nextMall--git/internal/modules/pricing"
	"nextMall--git/internal/modules/promo"
	"nextMall--git/pkg/idgen"
	payclient "nextMall--git/plugins/payment"
)

// Service 是交易业务层：购物车、结算拆单、模拟支付、商家订单。
type Service struct{ db *gorm.DB }

func NewService(db *gorm.DB) *Service { return &Service{db: db} }

// AddItem 加入购物车。购物车是平台级对象，游客用 anonToken 标识。
func (s *Service) AddItem(ctx context.Context, f AddItemForm) (*CartView, error) {
	skuID, err := idgen.Parse(f.SKUID)
	if err != nil || skuID == 0 {
		return nil, response.BadRequest("error.bad_request")
	}
	sell, err := catalog.NewService(s.db).Sellable(ctx, skuID)
	if err != nil {
		return nil, err
	}
	if sell.ProductStatus != catalog.StatusActive || sell.SKUStatus != catalog.StatusActive {
		return nil, response.NotFound("catalog.product_not_found")
	}

	token := strings.TrimSpace(f.AnonToken)
	if token == "" {
		token = newToken()
	}
	cart, err := s.cartByToken(ctx, token, sell.Currency, sell.Expert)
	if err != nil {
		return nil, err
	}
	if cart.Currency != sell.Currency {
		return nil, response.BadRequest("trade.currency_mismatch")
	}

	var item CartItem
	err = s.db.WithContext(ctx).Where("cart_id = ? AND sku_id = ?", int64(cart.ID), int64(skuID)).Take(&item).Error
	switch {
	case err == nil:
		qty := item.Qty + f.Qty
		if qty > 99 {
			return nil, response.BadRequest("trade.qty_too_large")
		}
		if err := s.db.WithContext(ctx).Model(&CartItem{}).Where("id = ?", int64(item.ID)).Update("qty", qty).Error; err != nil {
			return nil, err
		}
	case err == gorm.ErrRecordNotFound:
		it := CartItem{
			CartID: cart.ID, ShopTID: sell.TenantID, SKUID: sell.SKUID, ProductID: sell.ProductID,
			Title: sell.Title, Qty: f.Qty, UnitMinor: sell.UnitAmount,
			Currency: sell.Currency, CurrencyExpert: sell.Expert,
		}
		if err := s.db.WithContext(ctx).Create(&it).Error; err != nil {
			return nil, err
		}
	default:
		return nil, err
	}
	return s.cartView(ctx, cart)
}

// GetCart 按 anonToken 取购物车；不存在时返回空车而不是 404。
func (s *Service) GetCart(ctx context.Context, token string) (*CartView, error) {
	return s.GetCartMarket(ctx, token, "")
}

// GetCartMarket 在购物车展示时按市场换算价格；market 为空保持基准币种。
// 报价失败不阻塞购物车，退回基准价，结算页仍会按市场重新报价并校验。
func (s *Service) GetCartMarket(ctx context.Context, token, market string) (*CartView, error) {
	v, err := s.GetCartBase(ctx, token)
	if err != nil || strings.TrimSpace(market) == "" || len(v.Items) == 0 || len(v.Items) > 50 {
		return v, err
	}
	items := make([]pricing.QuoteItem, 0, len(v.Items))
	for _, it := range v.Items {
		items = append(items, pricing.QuoteItem{SKUID: it.SKUID.String(), Qty: it.Qty})
	}
	quote, err := pricing.NewService(s.db).Quote(ctx, pricing.QuoteInput{Market: market, Items: items})
	if err != nil {
		return v, nil
	}
	lines := make(map[idgen.ID]pricing.QuoteLine, len(quote.Lines))
	for _, line := range quote.Lines {
		lines[line.SKUID] = line
	}
	v.Currency, v.CurrencyExpert, v.TotalMinor = quote.Currency, quote.CurrencyExpert, 0
	for i := range v.Items {
		if line, ok := lines[v.Items[i].SKUID]; ok {
			v.Items[i].UnitMinor = line.UnitMinor
			v.Items[i].TotalMinor = line.LineMinor
			v.Items[i].Currency = quote.Currency
			v.Items[i].CurrencyExpert = quote.CurrencyExpert
		}
		v.TotalMinor += v.Items[i].TotalMinor
	}
	return v, nil
}

// GetCartBase 返回购物车原始基准价（加入/删除后的即时响应使用）。
func (s *Service) GetCartBase(ctx context.Context, token string) (*CartView, error) {
	cart, err := s.cartByToken(ctx, strings.TrimSpace(token), "", 0)
	if err != nil {
		if e, ok := err.(*response.Error); ok && e.Status == 404 {
			return &CartView{AnonToken: token, Items: []CartItemView{}}, nil
		}
		return nil, err
	}
	return s.cartView(ctx, cart)
}

// RemoveItem 删除购物车中的某个 SKU。
func (s *Service) RemoveItem(ctx context.Context, token string, skuID idgen.ID) (*CartView, error) {
	cart, err := s.cartByToken(ctx, token, "", 0)
	if err != nil {
		return nil, err
	}
	if err := s.db.WithContext(ctx).Where("cart_id = ? AND sku_id = ?", int64(cart.ID), int64(skuID)).
		Delete(&CartItem{}).Error; err != nil {
		return nil, err
	}
	return s.cartView(ctx, cart)
}

// SetItemQty 覆盖购物车中某个 SKU 的数量；0 不允许，删除请走 RemoveItem。
func (s *Service) SetItemQty(ctx context.Context, token string, skuID idgen.ID, qty int64) (*CartView, error) {
	if qty < 1 {
		return nil, response.BadRequest("trade.qty_invalid")
	}
	if qty > 99 {
		return nil, response.BadRequest("trade.qty_too_large")
	}
	cart, err := s.cartByToken(ctx, token, "", 0)
	if err != nil {
		return nil, err
	}
	res := s.db.WithContext(ctx).Model(&CartItem{}).
		Where("cart_id = ? AND sku_id = ?", int64(cart.ID), int64(skuID)).Update("qty", qty)
	if res.Error != nil {
		return nil, res.Error
	}
	if res.RowsAffected == 0 {
		return nil, response.NotFound("trade.cart_item_not_found")
	}
	return s.cartView(ctx, cart)
}

// Checkout 把购物车结算成一个父单 + 按店铺拆分的子单，并在同一事务里锁定库存。
// memberID 由 handler 从 member.OptionalMember() 注入的登录态读取：匿名下单为 0，会员下单记到父单上。
func (s *Service) Checkout(ctx context.Context, f CheckoutForm, memberID idgen.ID) (*CheckoutResult, error) {
	idemKey := strings.TrimSpace(f.IdemKey)
	if idemKey != "" {
		var rec Idem
		if err := s.db.WithContext(ctx).Where("scope = ? AND idem_key = ?", "checkout", idemKey).Take(&rec).Error; err == nil {
			var out CheckoutResult
			if json.Unmarshal([]byte(rec.RespJSON), &out) == nil {
				return &out, nil
			}
		}
	}

	// 游客必须留邮箱；登录会员可留空，服务端取会员邮箱（小程序占位邮箱视为空）。
	buyerEmail, err := s.checkoutBuyerEmail(ctx, f.Email, memberID)
	if err != nil {
		return nil, err
	}

	// 地址是可选的：nil 或全空都当作「不保存地址」，老调用方不传 address 行为不变。
	// 地址非法在事务之前直接 400，不建单。
	addr, err := normalizeAddress(f.Address)
	if err != nil {
		return nil, err
	}

	cart, err := s.cartByToken(ctx, f.AnonToken, "", 0)
	if err != nil {
		return nil, err
	}
	if cart.Status != CartOpen {
		return nil, response.Conflict("trade.cart_checked_out")
	}
	var items []CartItem
	if err := s.db.WithContext(ctx).Where("cart_id = ?", int64(cart.ID)).Order("id").Find(&items).Error; err != nil {
		return nil, err
	}
	if len(items) == 0 {
		return nil, response.BadRequest("trade.cart_empty")
	}

	// 报价在事务之前完成：市场 / 币种 / SKU 任一不合法都直接 400，不建单。
	// 单价、税额、汇率都以报价为准（下单锁价 + 锁汇），购物车快照只用于确定 SKU 与数量。
	// 报价币种允许与购物车基准币种不同：跨境市场（如 CNY 商品 × US 市场）依赖
	// pricing 的汇率换算，quote.Currency 即订单币种；购物车的基准币种在加入时已
	// 由 cartByToken 保证统一，这里不再与报价币种强绑。
	quote, err := s.quoteCart(ctx, items, f)
	if err != nil {
		return nil, err
	}
	quoted := make(map[idgen.ID]pricing.QuoteLine, len(quote.Lines))
	for _, line := range quote.Lines {
		quoted[line.SKUID] = line
	}
	for _, it := range items {
		if _, ok := quoted[it.SKUID]; !ok {
			return nil, response.BadRequest("trade.quote_failed")
		}
	}

	byShop := map[idgen.ID][]CartItem{}
	for _, it := range items {
		byShop[it.ShopTID] = append(byShop[it.ShopTID], it)
	}
	// 店铺顺序固定（按租户 ID 升序）：折扣余数补到第一张有商品小计的子单，父子总额才能稳定复现。
	shopIDs := make([]idgen.ID, 0, len(byShop))
	for shopTID := range byShop {
		shopIDs = append(shopIDs, shopTID)
	}
	sort.Slice(shopIDs, func(i, j int) bool { return shopIDs[i] < shopIDs[j] })
	shopSubtotals := make([]int64, len(shopIDs))
	for i, shopTID := range shopIDs {
		for _, it := range byShop[shopTID] {
			shopSubtotals[i] += quoted[it.SKUID].LineMinor
		}
	}

	// 券在事务前校验（不消耗次数）：不可用直接 400，不建单。
	// 折扣按小计计算，最终夹到 [0, 订单总额]；并发抢券的闸门在事务里的条件更新。
	var coupon *promo.Coupon
	var discount int64
	if code := promo.NormalizeCode(f.CouponCode); code != "" {
		eval, err := promo.NewService(s.db).Evaluate(ctx, code, quote.SubtotalMinor)
		if err != nil {
			return nil, err
		}
		if !eval.Valid || eval.Coupon == nil {
			return nil, couponInvalid(eval.Reason)
		}
		coupon = eval.Coupon
		discount = eval.DiscountMinor
	}

	// 会员等级折扣在券之前扣减：按报价总额 × 档位基点（half-even），夹到 [0, 报价总额]。
	// 游客（memberID=0）或档位折扣为 0 时恒为 0，匿名下单金额与不接等级前完全一致。
	var tierDiscount int64
	if memberID != 0 {
		tv, err := member.NewTierService(s.db).TierOf(ctx, memberID)
		if err != nil {
			return nil, err
		}
		tierDiscount = tierDiscountOf(quote.TotalMinor, tv.DiscountBp)
	}
	if discount < 0 {
		discount = 0
	}
	// 券最多扣到剩余应付（总额 - 等级折扣），保证父单与子单总额都不会为负。
	if remaining := quote.TotalMinor - tierDiscount; discount > remaining {
		discount = remaining
	}
	tierAllocated, allocated := allocateShopDiscounts(tierDiscount, discount, shopSubtotals)

	out := &CheckoutResult{
		TotalMinor:    checkoutTotal(quote.TotalMinor, tierDiscount, discount),
		DiscountMinor: discount, TierDiscountMinor: tierDiscount, TaxMinor: quote.TaxMinor,
		Currency: quote.Currency, CurrencyExpert: quote.CurrencyExpert,
	}
	if coupon != nil {
		out.CouponCode = coupon.Code
	}
	err = s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		// 先抢占次数：条件更新是并发安全的唯一闸门，RowsAffected=0 说明券已被抢完。
		if coupon != nil {
			res := tx.Exec(
				"UPDATE biz_coupon SET used_qty = used_qty + 1, updated_at = ? WHERE id = ? AND (total_qty = 0 OR used_qty < total_qty)",
				time.Now().UTC(), int64(coupon.ID),
			)
			if res.Error != nil {
				return res.Error
			}
			if res.RowsAffected == 0 {
				return couponInvalid(promo.ReasonSoldOut)
			}
			// 每人限用次数：上面的 UPDATE 已锁住券行，同一张券的并发结算在这里串行，
			// 因此先计数再插入不会让同一会员超用（超用时整单回滚，used_qty 一并还回去）。
			// 每人限用次数必须有会员身份：游客不带令牌就能无限复用，等于绕过 PerMember。
			if coupon.PerMember > 0 && memberID == 0 {
				return couponInvalid(promo.ReasonLoginRequired)
			}
			if memberID != 0 && coupon.PerMember > 0 {
				var used int64
				if err := tx.Model(&promo.CouponUse{}).
					Where("coupon_id = ? AND member_id = ?", int64(coupon.ID), int64(memberID)).
					Count(&used).Error; err != nil {
					return err
				}
				if used >= int64(coupon.PerMember) {
					return couponInvalid(promo.ReasonPerMember)
				}
			}
		}

		g := &Group{
			GroupNo: newNo("G"), IdemKey: idemKey, AnonToken: cart.AnonToken, MemberID: memberID,
			BuyerEmail: buyerEmail,
			TotalMinor: out.TotalMinor, DiscountMinor: discount, TierDiscountMinor: tierDiscount,
			TaxMinor: quote.TaxMinor,
			Currency: quote.Currency, CurrencyExpert: quote.CurrencyExpert,
			Status: GroupPending, PayStatus: PayUnpaid,
		}
		if err := tx.Create(g).Error; err != nil {
			return err
		}
		out.GroupID, out.GroupNo = g.ID, g.GroupNo

		for i, shopTID := range shopIDs {
			its := byShop[shopTID]
			shopSubtotal := shopSubtotals[i]
			var shopTax int64
			for _, it := range its {
				shopTax += quoted[it.SKUID].TaxMinor
			}
			shopDiscount := allocated[i]
			shopTierDiscount := tierAllocated[i]
			shopTotal := shopSubtotal + shopTax // 不含税展示：总额 = 小计 + 税
			if quote.PriceDisplay == pricing.DisplayTaxInclusive {
				shopTotal = shopSubtotal // 含税展示：税已包含在小计里
			}
			shopTotal -= shopDiscount     // 子单总额扣除分摊的券折扣
			shopTotal -= shopTierDiscount // 再扣除分摊的等级折扣
			o := &Order{
				GroupID: g.ID, ShopTID: shopTID, OrderNo: newNo("O"), Status: OrderPending,
				TotalMinor: shopTotal, DiscountMinor: shopDiscount, TierDiscountMinor: shopTierDiscount,
				TaxMinor: shopTax,
				Currency: quote.Currency, CurrencyExpert: quote.CurrencyExpert,
			}
			o.TenantID = shopTID // 显式赋值：TenantModel.BeforeCreate 不会覆盖非零值
			if err := tx.Create(o).Error; err != nil {
				return err
			}
			// 同一次结算的各子订单共用同一份地址快照，但每单各存一行（一单一地址）。
			if addr != nil {
				m := addr.model(o.ID, shopTID)
				if err := tx.Create(m).Error; err != nil {
					return err
				}
			}
			view := OrderView{
				ID: o.ID, OrderNo: o.OrderNo, GroupID: g.ID, CouponCode: out.CouponCode, Status: o.Status,
				TotalMinor: shopTotal, DiscountMinor: shopDiscount, TierDiscountMinor: shopTierDiscount,
				TaxMinor: shopTax,
				Currency: o.Currency, CurrencyExpert: o.CurrencyExpert,
				Refunds:   []RefundView{},
				CreatedAt: o.CreatedAt,
			}
			if addr != nil {
				view.Address = addr.view()
			}
			for _, it := range its {
				line := quoted[it.SKUID]
				oi := &OrderItem{
					OrderID: o.ID, GroupID: g.ID, SKUID: it.SKUID, ProductID: it.ProductID,
					Title: it.Title, Qty: it.Qty, UnitMinor: line.UnitMinor,
					TotalMinor: line.LineMinor, TaxMinor: line.TaxMinor, FxRate: quote.FxRate,
					Currency: quote.Currency, CurrencyExpert: quote.CurrencyExpert,
				}
				oi.TenantID = shopTID
				oi.FlashSaleID = line.FlashSaleID
				if err := tx.Create(oi).Error; err != nil {
					return err
				}
				// 秒杀配额与库存一样在事务内抢占：配额不足整单回滚。
				if err := pricing.ReserveFlashInTx(tx, line.FlashSaleID, it.Qty, line.FlashPerOrderLimit); err != nil {
					return err
				}
				if err := catalog.LockInTx(tx, shopTID, it.SKUID, it.Qty); err != nil {
					return err
				}
				view.Items = append(view.Items, OrderItemView{
					SKUID: it.SKUID, Title: it.Title, Qty: it.Qty,
					UnitMinor: line.UnitMinor, TotalMinor: line.LineMinor, TaxMinor: line.TaxMinor,
				})
			}
			out.Orders = append(out.Orders, view)
		}

		if coupon != nil {
			use := &promo.CouponUse{
				CouponID: coupon.ID, Code: coupon.Code, GroupID: g.ID,
				MemberID: memberID, AmountMinor: discount,
			}
			if err := tx.Create(use).Error; err != nil {
				return err
			}
		}

		if err := tx.Model(&Cart{}).Where("id = ?", int64(cart.ID)).Update("status", CartChecked).Error; err != nil {
			return err
		}
		if idemKey != "" {
			raw, _ := json.Marshal(out)
			rec := &Idem{Scope: "checkout", IdemKey: idemKey, ReqHash: cart.AnonToken, RespJSON: string(raw)}
			if err := tx.Create(rec).Error; err != nil {
				return err
			}
		}
		return nil
	})
	if err != nil {
		return nil, err
	}
	return out, nil
}

// couponInvalid 把券不可用原因放进 response.Error.Reason（机器可读），文案 key 保持 trade.coupon_invalid。
func couponInvalid(reason string) *response.Error {
	e := response.BadRequest("trade.coupon_invalid")
	if reason == "" {
		reason = promo.ReasonNotFound
	}
	e.Reason = reason
	return e
}

// splitDiscount 按店铺小计比例拆分折扣：先向下取整，余数全部补到第一单，
// 保证各子单折扣之和恰好等于父单折扣（父子总额一致）。
func splitDiscount(discount int64, weights []int64) []int64 {
	out := make([]int64, len(weights))
	if discount <= 0 || len(weights) == 0 {
		return out
	}
	var sum int64
	for _, w := range weights {
		if w > 0 {
			sum += w
		}
	}
	if sum <= 0 {
		return out
	}
	var allocated int64
	for i, w := range weights {
		if w <= 0 {
			continue
		}
		out[i] = mulDivFloor(discount, w, sum)
		allocated += out[i]
	}
	// 整数余数补齐；补到第一张有商品小计的子单，避免小计为 0 的子单被补成负数。
	addTo := 0
	for addTo < len(weights) && weights[addTo] <= 0 {
		addTo++
	}
	out[addTo] += discount - allocated
	return out
}

// mulDivFloor 计算 a*b/c 的向下取整；用 big.Int 避免大额订单相乘溢出 int64。
func mulDivFloor(a, b, c int64) int64 {
	if a <= 0 || b <= 0 || c <= 0 {
		return 0
	}
	prod := new(big.Int).Mul(big.NewInt(a), big.NewInt(b))
	return new(big.Int).Quo(prod, big.NewInt(c)).Int64()
}

// quoteCart 在事务前按购物车行重新报价：单价、税额与汇率都在这里锁定。
// market / country 缺省由 pricing 按 US 处理；任何报价失败一律映射为 400，不建单。
func (s *Service) quoteCart(ctx context.Context, items []CartItem, f CheckoutForm) (*pricing.Quote, error) {
	in := pricing.QuoteInput{
		Market: f.Market, Country: f.Country,
		Items: make([]pricing.QuoteItem, 0, len(items)),
	}
	for _, it := range items {
		in.Items = append(in.Items, pricing.QuoteItem{SKUID: it.SKUID.String(), Qty: it.Qty})
	}
	q, err := pricing.NewService(s.db).Quote(ctx, in)
	if err != nil {
		return nil, response.BadRequest("trade.quote_failed").Wrap(err)
	}
	return q, nil
}

// shouldEarn 判断这笔父单是否需要发放积分：会员为 0（游客单）不发。
func shouldEarn(memberID idgen.ID) bool { return memberID != 0 }

// earnedAfter 把积分发放结果折算成对外的 pointsEarned：只有会员单且发放成功才返回非零，
// 发放失败按 0 处理——积分是附加权益，绝不能因此让支付失败或回滚。
func earnedAfter(memberID idgen.ID, earned int64, err error) int64 {
	if !shouldEarn(memberID) || err != nil || earned <= 0 {
		return 0
	}
	return earned
}

// earnPoints 在父事务里用嵌套事务（SAVEPOINT）发放积分：积分写失败只回滚积分这一段，
// 已经完成的支付与库存扣减照常提交；错误由调用方吞掉（只体现在 pointsEarned=0）。
func (s *Service) earnPoints(tx *gorm.DB, memberID, groupID idgen.ID, paidMinor int64) (int64, error) {
	var earned int64
	err := tx.Transaction(func(inner *gorm.DB) error {
		n, err := promo.NewService(s.db).EarnInTx(inner, memberID, groupID, paidMinor)
		if err != nil {
			return err
		}
		earned = n
		return nil
	})
	if err != nil {
		return 0, err
	}
	return earned, nil
}

// checkoutBuyerEmail 解析下单邮箱：游客必须提供；登录会员缺省用会员邮箱，
// 小程序占位邮箱不当作可投递邮箱（订单仍可通过会员订单查看）。
func (s *Service) checkoutBuyerEmail(ctx context.Context, input string, memberID idgen.ID) (string, error) {
	email := strings.ToLower(strings.TrimSpace(input))
	if email != "" {
		return email, nil
	}
	if memberID == 0 {
		return "", response.BadRequest("trade.email_required")
	}
	var m member.Member
	if err := s.db.WithContext(ctx).Where("id = ?", int64(memberID)).Take(&m).Error; err != nil {
		return "", err
	}
	if member.IsWechatPlaceholder(m.Email) {
		return "", nil
	}
	return strings.ToLower(strings.TrimSpace(m.Email)), nil
}

// ListOrders 是商家订单列表（租户隔离自动生效）。
func (s *Service) ListOrders(ctx context.Context, status, keyword string, page, size int) ([]OrderView, int64, error) {
	q := s.db.WithContext(ctx).Model(&Order{})
	if status != "" {
		q = q.Where("status = ?", status)
	}
	if kw := strings.TrimSpace(keyword); kw != "" {
		like := "%" + kw + "%"
		q = q.Where(
			"order_no LIKE ? OR EXISTS (SELECT 1 FROM biz_trade_group g WHERE g.id = biz_trade_order.group_id AND g.buyer_email LIKE ?)",
			like, like,
		)
	}
	var total int64
	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	var rows []Order
	if err := q.Order("id DESC").Offset((page - 1) * size).Limit(size).Find(&rows).Error; err != nil {
		return nil, 0, err
	}
	groupIDs := make([]idgen.ID, len(rows))
	for i := range rows {
		groupIDs[i] = rows[i].GroupID
	}
	codes, err := s.couponCodesByGroup(ctx, groupIDs)
	if err != nil {
		return nil, 0, err
	}
	out := make([]OrderView, len(rows))
	for i := range rows {
		out[i] = orderView(&rows[i], nil)
		out[i].CouponCode = codes[rows[i].GroupID]
	}
	return out, total, nil
}

// GetOrder 是商家订单详情（含行快照与退款记录）。
func (s *Service) GetOrder(ctx context.Context, id idgen.ID) (*OrderView, error) {
	var o Order
	if err := s.db.WithContext(ctx).Where("id = ?", int64(id)).Take(&o).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			return nil, response.NotFound("trade.order_not_found")
		}
		return nil, err
	}
	var items []OrderItem
	if err := s.db.WithContext(ctx).Where("trade_order_id = ?", int64(o.ID)).Order("id").Find(&items).Error; err != nil {
		return nil, err
	}
	var refunds []Refund
	if err := s.db.WithContext(ctx).Where("order_id = ?", int64(o.ID)).Order("id").Find(&refunds).Error; err != nil {
		return nil, err
	}
	// 地址是可选快照：没有这一行时保持 nil，JSON 里输出 null。
	var addr OrderAddress
	var address *AddressView
	if err := s.db.WithContext(ctx).Where("order_id = ?", int64(o.ID)).Take(&addr).Error; err != nil {
		if err != gorm.ErrRecordNotFound {
			return nil, err
		}
	} else {
		address = addr.view()
	}
	v := orderView(&o, items)
	v.Address = address
	v.Refunds = make([]RefundView, len(refunds))
	for i := range refunds {
		v.Refunds[i] = refundView(&refunds[i])
	}
	codes, err := s.couponCodesByGroup(ctx, []idgen.ID{o.GroupID})
	if err != nil {
		return nil, err
	}
	v.CouponCode = codes[o.GroupID]
	return &v, nil
}

// couponCodesByGroup 批量取父单使用的券码（一次结算最多一张券，同一父单下各子单共享）。
func (s *Service) couponCodesByGroup(ctx context.Context, groupIDs []idgen.ID) (map[idgen.ID]string, error) {
	out := make(map[idgen.ID]string, len(groupIDs))
	if len(groupIDs) == 0 {
		return out, nil
	}
	raw := make([]int64, len(groupIDs))
	for i, id := range groupIDs {
		raw[i] = int64(id)
	}
	var rows []promo.CouponUse
	if err := s.db.WithContext(ctx).Where("group_id IN ?", raw).Find(&rows).Error; err != nil {
		return nil, err
	}
	for i := range rows {
		if _, ok := out[rows[i].GroupID]; !ok {
			out[rows[i].GroupID] = rows[i].Code
		}
	}
	return out, nil
}

// Refund 对已支付订单退款。amountMinor=0 表示退剩余可退额；部分退款可多次累计。
// idemKey 非空时，同键重放直接返回首次结果。
// 流程：本地建 pending 退款单 → 支付插件发起渠道退款（P0 mock 同步返回）→ finalizeRefund 落账。
// 渠道异步化后，payment.refund.succeeded 事件会驱动 finalizeRefund 完成落账。
func (s *Service) Refund(ctx context.Context, orderID idgen.ID, f RefundForm) (*RefundView, error) {
	idemKey := strings.TrimSpace(f.IdemKey)
	var created *Refund
	err := s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var o Order
		if err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).Where("id = ?", int64(orderID)).Take(&o).Error; err != nil {
			if err == gorm.ErrRecordNotFound {
				return response.NotFound("trade.order_not_found")
			}
			return err
		}
		if idemKey != "" {
			// 订单行已加锁，这里用当前读；重放必须排在状态校验之前，
			// 否则全额退款后订单已是 refunded，重放会被误判为不可退。
			var existing Refund
			err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).
				Where("order_id = ? AND idem_key = ?", int64(o.ID), idemKey).Take(&existing).Error
			switch {
			case err == nil:
				return nil // 幂等重放：本地退款单已存在，走最后的回读返回
			case err != gorm.ErrRecordNotFound:
				return err
			}
		}
		if o.Status != OrderPaid && o.Status != OrderShipped && o.Status != OrderDone {
			return response.Conflict("trade.order_not_refundable")
		}
		amount, err := refundAmount(o.TotalMinor, o.RefundedMinor, f.AmountMinor)
		if err != nil {
			return err
		}
		r := &Refund{
			OrderID: o.ID, GroupID: o.GroupID, AmountMinor: amount,
			Currency: o.Currency, CurrencyExpert: o.CurrencyExpert,
			Reason: strings.TrimSpace(f.Reason), Status: RefundPending, IdemKey: idemKey,
			Restocked: f.Restock,
		}
		if r.IdemKey == "" {
			// 空 key 也要占住唯一索引；自动值不可用于重放（重放只认调用方显式传入的 key）。
			r.IdemKey = "auto_" + newToken()
		}
		r.TenantID = o.TenantID // 显式赋值：TenantModel.BeforeCreate 不会覆盖非零值
		if err := tx.Create(r).Error; err != nil {
			return err
		}
		created = r
		return nil
	})
	if err != nil {
		return nil, err
	}
	if created == nil { // 幂等重放：回读现有退款单
		return s.refundViewByIdem(ctx, orderID, idemKey)
	}

	// 渠道退款：支付单按父单幂等键查（金额以支付单为准的口径见插件）。
	pv, err := queryPaymentFn(ctx, payBizType, formatGroupBizNo(created.GroupID))
	if err != nil {
		return nil, err
	}
	if _, err := createRefundFn(ctx, payclient.RefundInput{
		PaymentNo: pv.PaymentNo, BizType: refundBizType, BizNo: strconv.FormatInt(int64(created.ID), 10),
		AmountMinor: created.AmountMinor, Reason: created.Reason,
	}); err != nil {
		// 渠道拒绝/失败：本地退款单保持 pending（插件侧有 failed 审计行）；
		// 用同一 idemKey 重试会复用这张单（幂等）。
		return nil, err
	}
	if err := s.finalizeRefund(ctx, created.ID); err != nil {
		return nil, err
	}
	var done Refund
	if err := s.db.WithContext(ctx).Where("id = ?", int64(created.ID)).Take(&done).Error; err != nil {
		return nil, err
	}
	v := refundView(&done)
	return &v, nil
}

// refundViewByIdem 幂等重放路径：按订单 + idemKey 取回已有退款单。
func (s *Service) refundViewByIdem(ctx context.Context, orderID idgen.ID, idemKey string) (*RefundView, error) {
	var r Refund
	if err := s.db.WithContext(ctx).Where("order_id = ? AND idem_key = ?", int64(orderID), idemKey).Take(&r).Error; err != nil {
		return nil, err
	}
	v := refundView(&r)
	return &v, nil
}

// Refunds 列出某订单的全部退款记录（按发生顺序）。
func (s *Service) Refunds(ctx context.Context, orderID idgen.ID) ([]RefundView, error) {
	var o Order
	if err := s.db.WithContext(ctx).Where("id = ?", int64(orderID)).Take(&o).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			return nil, response.NotFound("trade.order_not_found")
		}
		return nil, err
	}
	var rows []Refund
	if err := s.db.WithContext(ctx).Where("order_id = ?", int64(o.ID)).Order("id").Find(&rows).Error; err != nil {
		return nil, err
	}
	out := make([]RefundView, len(rows))
	for i := range rows {
		out[i] = refundView(&rows[i])
	}
	return out, nil
}

// refundAmount 校验并换算出本次退款额：requested=0 表示退剩余全额。
func refundAmount(total, refunded, requested int64) (int64, error) {
	remaining := total - refunded
	if remaining <= 0 {
		return 0, response.Conflict("trade.order_refunded")
	}
	if requested < 0 || requested > remaining {
		return 0, response.BadRequest("trade.refund_exceeded")
	}
	if requested == 0 {
		return remaining, nil
	}
	return requested, nil
}

// SetStatus 由商家改单：发货 / 完成 / 取消（取消仅在未支付时允许，并释放库存）。
func (s *Service) SetStatus(ctx context.Context, id idgen.ID, status string) error {
	return s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var o Order
		if err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).Where("id = ?", int64(id)).Take(&o).Error; err != nil {
			if err == gorm.ErrRecordNotFound {
				return response.NotFound("trade.order_not_found")
			}
			return err
		}
		// 已全额退款是终态：不允许再发货 / 完成 / 取消。部分退款仍保持 paid/shipped，正常流转。
		if o.Status == OrderRefunded {
			return response.Conflict("trade.illegal_transition")
		}
		switch status {
		case OrderShipped:
			if o.Status != OrderPaid {
				return response.Conflict("trade.illegal_transition")
			}
		case OrderDone:
			if o.Status != OrderShipped {
				return response.Conflict("trade.illegal_transition")
			}
		case OrderCancel:
			if o.Status != OrderPending {
				return response.Conflict("trade.illegal_transition")
			}
			var items []OrderItem
			if err := tx.Where("trade_order_id = ?", int64(o.ID)).Find(&items).Error; err != nil {
				return err
			}
			for _, it := range items {
				if err := catalog.UnlockInTx(tx, it.TenantID, it.SKUID, it.Qty); err != nil {
					return err
				}
			}
		}
		return tx.Model(&Order{}).Where("id = ?", int64(o.ID)).Update("status", status).Error
	})
}

func (s *Service) cartByToken(ctx context.Context, token, currency string, expert int) (*Cart, error) {
	if token == "" {
		return nil, response.NotFound("trade.cart_not_found")
	}
	var c Cart
	err := s.db.WithContext(ctx).Where("anon_token = ? AND status = ?", token, CartOpen).Take(&c).Error
	switch {
	case err == nil:
		return &c, nil
	case err != gorm.ErrRecordNotFound:
		return nil, err
	}
	if currency == "" {
		return nil, response.NotFound("trade.cart_not_found")
	}
	c = Cart{AnonToken: token, Currency: currency, CurrencyExpert: expert, Status: CartOpen}
	if err := s.db.WithContext(ctx).Create(&c).Error; err != nil {
		return nil, err
	}
	return &c, nil
}

func (s *Service) cartView(ctx context.Context, cart *Cart) (*CartView, error) {
	var items []CartItem
	if err := s.db.WithContext(ctx).Where("cart_id = ?", int64(cart.ID)).Order("id").Find(&items).Error; err != nil {
		return nil, err
	}
	out := &CartView{AnonToken: cart.AnonToken, Currency: cart.Currency, CurrencyExpert: cart.CurrencyExpert}
	for _, it := range items {
		line := it.UnitMinor * it.Qty
		out.TotalMinor += line
		out.Items = append(out.Items, CartItemView{
			SKUID: it.SKUID, ShopTid: it.ShopTID, Title: it.Title, Qty: it.Qty,
			UnitMinor: it.UnitMinor, TotalMinor: line,
			Currency: it.Currency, CurrencyExpert: it.CurrencyExpert,
		})
	}
	if out.Items == nil {
		out.Items = []CartItemView{}
	}
	return out, nil
}

func orderView(o *Order, items []OrderItem) OrderView {
	v := OrderView{
		ID: o.ID, OrderNo: o.OrderNo, GroupID: o.GroupID, Status: o.Status,
		TotalMinor: o.TotalMinor, DiscountMinor: o.DiscountMinor, TierDiscountMinor: o.TierDiscountMinor,
		TaxMinor: o.TaxMinor, RefundedMinor: o.RefundedMinor,
		Currency: o.Currency, CurrencyExpert: o.CurrencyExpert,
		Refunds:   []RefundView{},
		CreatedAt: o.CreatedAt,
	}
	for _, it := range items {
		v.Items = append(v.Items, OrderItemView{
			SKUID: it.SKUID, Title: it.Title, Qty: it.Qty,
			UnitMinor: it.UnitMinor, TotalMinor: it.TotalMinor, TaxMinor: it.TaxMinor,
		})
	}
	return v
}

func refundView(r *Refund) RefundView {
	return RefundView{
		ID: r.ID, OrderID: r.OrderID, AmountMinor: r.AmountMinor,
		Currency: r.Currency, CurrencyExpert: r.CurrencyExpert,
		Reason: r.Reason, Status: r.Status, Restocked: r.Restocked, CreatedAt: r.CreatedAt,
	}
}

func newToken() string {
	b := make([]byte, 16)
	_, _ = rand.Read(b)
	return hex.EncodeToString(b)
}

// newNo 生成对用户可见的单号：前缀 + 时间 + 6 字节随机。
func newNo(prefix string) string {
	b := make([]byte, 6)
	_, _ = rand.Read(b)
	return prefix + time.Now().UTC().Format("20060102150405") + strings.ToUpper(hex.EncodeToString(b))
}
