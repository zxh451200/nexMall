package catalog

// import_source.go 把「商品导入」注册到导入中心插件(nexadmin add module 的用户区扩展点)。
// 插件负责文件解析/模板/错误报告,本文件只写逐行业务逻辑:
// 按 sku_code 幂等 upsert(存在则更新标题/价格/库存,不存在则建 SPU+SKU+库存)。

import (
	"context"
	"errors"
	"strconv"
	"strings"

	"gorm.io/gorm"

	"nextMall--git/core/tenant"
	imports "nextMall--git/plugins/imports"
)

// registerImportSource 在 catalog 模块 Register 时调用一次。
func registerImportSource(db *gorm.DB) {
	_ = imports.RegisterSource(imports.Source{
		Name:  "products",
		Title: "商品导入",
		Columns: []imports.Column{
			{Key: "title", Label: "商品标题", Required: true, Example: "云南小粒咖啡"},
			{Key: "price", Label: "价格(元)", Required: true, Example: "29.90"},
			{Key: "currency", Label: "币种", Example: "CNY"},
			{Key: "stock", Label: "库存", Example: "100"},
			{Key: "sku_code", Label: "SKU编码(重复则更新)", Example: "SKU-001"},
		},
		Handler: func(ctx context.Context, row int, r map[string]string) error {
			title := strings.TrimSpace(r["title"])
			priceStr := strings.TrimSpace(r["price"])
			currency := strings.ToUpper(strings.TrimSpace(r["currency"]))
			stockStr := strings.TrimSpace(r["stock"])
			skuCode := strings.TrimSpace(r["sku_code"])

			// 价格:元 → minor units(两位小数;非法即该行失败)。
			priceF, perr := strconv.ParseFloat(priceStr, 64)
			if perr != nil || priceF < 0 {
				return errors.New("价格必须是 non-negative 数字,如 29.90")
			}
			minor := int64(priceF*100 + 0.5)
			if currency == "" {
				currency = "CNY"
			}
			stock := int64(0)
			if stockStr != "" {
				v, serr := strconv.ParseInt(stockStr, 10, 64)
				if serr != nil || v < 0 {
					return errors.New("库存必须是 non-negative 整数")
				}
				stock = v
			}
			if skuCode == "" {
				// 未给 SKU 编码:用标题生成稳定占位(同标题重复导入 = 更新同一 SKU)。
				skuCode = "IMP-" + idgenShort(title)
			}
			return upsertImportedProduct(ctx, db, title, minor, currency, stock, skuCode)
		},
	})
}

// upsertImportedProduct 按 (tenant, sku_code) 幂等:存在则更新,不存在则建 Product + SKU + Inventory。
func upsertImportedProduct(ctx context.Context, db *gorm.DB, title string, minor int64, currency string, stock int64, skuCode string) error {
	return db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var sku SKU
		err := tx.Where("sku_code = ?", skuCode).Take(&sku).Error
		if err == nil {
			// 已存在:更新标题与价格(库存不动——导入不应覆盖手工盘点的库存语义,除非是新行)。
			if err := tx.Model(&SKU{}).Where("id = ?", int64(sku.ID)).
				Updates(map[string]any{"title": title, "base_amount": minor, "currency": currency}).Error; err != nil {
				return err
			}
			return tx.Model(&Product{}).Where("id = ?", int64(sku.ProductID)).
				Update("title", title).Error
		}
		if err != gorm.ErrRecordNotFound {
			return err
		}
		// 新建:shop_tid = 当前租户(TenantModel 自动填 tenant_id,shop_tid 冗余列需显式)。
		tid, _ := tenant.From(ctx)
		p := Product{
			ShopTID: tid, Title: title, Status: StatusActive,
			BaseAmount: minor, Currency: currency, CurrencyExpert: 2,
		}
		if err := tx.Create(&p).Error; err != nil {
			return err
		}
		s := SKU{
			ProductID: p.ID, SKUCode: skuCode, Title: title,
			BaseAmount: minor, Currency: currency, CurrencyExpert: 2, Status: StatusActive,
		}
		s.TenantID = tid
		if err := tx.Create(&s).Error; err != nil {
			return err
		}
		inv := Inventory{SKUID: s.ID, QtyOnHand: stock}
		inv.TenantID = tid
		return tx.Create(&inv).Error
	})
}

func idgenShort(s string) string {
	h := 0
	for _, c := range s {
		h = h*31 + int(c)
	}
	if h < 0 {
		h = -h
	}
	return strconv.FormatInt(int64(h%100000000), 10)
}
