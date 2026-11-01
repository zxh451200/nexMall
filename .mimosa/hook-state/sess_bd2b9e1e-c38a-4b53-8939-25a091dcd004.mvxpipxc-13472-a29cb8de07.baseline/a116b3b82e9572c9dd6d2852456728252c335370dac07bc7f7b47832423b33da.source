package catalog

import (
	"errors"
	"fmt"
	"time"

	"gorm.io/gorm"

	"nextMall--git/core/database"
	"nextMall--git/pkg/idgen"
)

// seedDemoProducts 给首个在营店铺补一套演示商品（含动态 SVG 封面、分类与库存），
// 让新装的商城前台开箱就有像样的货架。按 SKU 编码幂等：已存在（哪怕被改过）一律跳过。
// 没有任何店铺时静默返回——商家入驻后下一次启动会自动补上。
func seedDemoProducts(db *gorm.DB) error {
	var shop struct {
		TenantID int64 `gorm:"column:tenant_id"`
	}
	// 店铺是平台档案：owner_tid 指向店主租户，商品的 shop_tid / tenant_id 都用店主租户。
	// 优先挂到演示店铺（handle=demo-shop），否则取第一个有名字的在营店铺，最后兜底取第一行。
	if err := db.Raw("SELECT owner_tid AS tenant_id FROM biz_shop WHERE handle = 'demo-shop' AND owner_tid > 0").
		Scan(&shop).Error; err != nil {
		return err
	}
	if shop.TenantID == 0 {
		if err := db.Raw("SELECT owner_tid AS tenant_id FROM biz_shop WHERE status = 'active' AND name <> '' AND owner_tid > 0 ORDER BY id LIMIT 1").
			Scan(&shop).Error; err != nil {
			return err
		}
	}
	if shop.TenantID == 0 {
		if err := db.Raw("SELECT owner_tid AS tenant_id FROM biz_shop WHERE owner_tid > 0 ORDER BY id LIMIT 1").Scan(&shop).Error; err != nil {
			return err
		}
	}
	if shop.TenantID == 0 {
		return nil
	}
	tenant := idgen.ID(shop.TenantID)

	// 自愈：把此前挂到其它店铺的演示商品搬正（SKU 编码由本种子固定，可安全识别）。
	var strays []SKU
	if err := db.Where("sku_code LIKE ? AND tenant_id <> ?", "DEMO-%", int64(tenant)).Find(&strays).Error; err != nil {
		return err
	}
	for _, s := range strays {
		if err := deleteProductTree(db, s.ProductID, s.ID); err != nil {
			return err
		}
	}

	// 自愈：清理 e2e 导入测试留下的垃圾商品（SKU 编码固定为 E2E- 前缀，e2e 重跑会再建）。
	var e2e []SKU
	if err := db.Where("sku_code LIKE ?", "E2E-%").Find(&e2e).Error; err != nil {
		return err
	}
	seenProduct := make(map[idgen.ID]bool, len(e2e))
	for _, s := range e2e {
		if seenProduct[s.ProductID] {
			continue
		}
		seenProduct[s.ProductID] = true
		if err := deleteProductTree(db, s.ProductID, s.ID); err != nil {
			return err
		}
	}
	// 只剩标题、没有 SKU 的导入残留一并清掉。
	if err := db.Where("title LIKE ?", "E2E 导入%").Delete(&Product{}).Error; err != nil {
		return err
	}

	// 自愈：清掉演示店铺里既无封面也无分类的非演示商品（e2e 各流程留下的测试商品，
	// 特征由本种子定义：有真实运营意图的商品应当有封面或分类）。只动锚定租户。
	var swept []Product
	if err := db.Where(
		"tenant_id = ? AND category_id = 0 AND (cover IS NULL OR cover IN ('', '[]')) AND title NOT LIKE ?",
		int64(tenant), "DEMO-%",
	).Find(&swept).Error; err != nil {
		return err
	}
	for _, p := range swept {
		var skuRows []SKU
		if err := db.Where("product_id = ?", int64(p.ID)).Find(&skuRows).Error; err != nil {
			return err
		}
		for _, s := range skuRows {
			if err := deleteProductTree(db, p.ID, s.ID); err != nil {
				return err
			}
		}
		// 无 SKU 的裸商品直接删
		if err := db.Delete(&Product{}, int64(p.ID)).Error; err != nil {
			return err
		}
	}

	categoryIDs, err := seedDemoCategories(db)
	if err != nil {
		return err
	}

	cover := func(n int) string {
		return fmt.Sprintf(`[{"url":"/api/v1/mall/demo-art/demo-%d.svg"}]`, n)
	}
	type demoItem struct {
		code, title, desc, category string
		minor                       int64
	}
	demos := []demoItem{
		{"DEMO-001", "山雾系列 · 手冲咖啡壶", "304 不锈钢滤网，木纹手柄，350ml，一人食的清晨仪式感。", "咖啡器具", 6800},
		{"DEMO-002", "极简陶瓷马克杯 · 暖白", "1280℃ 高温烧制，杯壁 4mm 厚握感温润，可进洗碗机。", "水具", 8900},
		{"DEMO-003", "航空级铝保温杯 500ml", "6 小时保温 / 12 小时保冷，一键开合，单手可操作。", "保温杯", 15900},
		{"DEMO-004", "胡桃木手机支架", "整块北美胡桃木，三档角度可调，底部防滑硅胶垫。", "支架与收纳", 6900},
		{"DEMO-005", "香薰蜡烛 · 雪松林", "大豆蜡 + 雪松 / 岩兰草精油，燃烧约 45 小时。", "香薰蜡烛", 12800},
		{"DEMO-006", "帆布托特包 · 原色", "16 安粗帆布，内袋隔层，可装 14 寸笔记本。", "背包", 9900},
		{"DEMO-007", "旅行收纳套装 · 三件", "防水涤纶，网面透气，大中小三号按行李箱尺寸设计。", "收纳压缩", 7900},
		{"DEMO-008", "亚麻餐垫 · 莫兰迪绿", "天然亚麻双层缝制，可机洗，四片装。", "收纳小件", 4500},
		{"DEMO-009", "珐琅铸铁炖锅 24cm", "双层珐琅，锁水蓄热，可直接进烤箱。", "锅具", 42900},
		{"DEMO-010", "骨瓷餐盘四件套", "含骨量 45%，薄壁透光，边缘加固不易崩。", "餐具", 19800},
		{"DEMO-011", "手吹玻璃杯 · 琥珀", "一色一杯，杯壁气泡为手工痕迹，两只装。", "水具", 12600},
		{"DEMO-012", "樱桃木整木砧板", "整料不开拼接，食品级矿物油养护，带挂孔。", "厨房工具", 15800},
		{"DEMO-013", "陶瓷调味罐三件套", "釉面内胆不串味，配竹盖与小勺。", "收纳小件", 8900},
		{"DEMO-014", "20 寸静音轮登机箱", "三段铝框，万向静音轮，TSA 海关锁。", "行李箱", 32900},
		{"DEMO-015", "速干浴巾 · 大码", "珊瑚绒双面吸水，拧后近乎半干，附收纳袋。", "毛巾浴巾", 6900},
		{"DEMO-016", "衣物压缩袋六件套", "免泵手卷排气，大中小各两，装箱容量翻倍。", "衣物收纳", 9900},
		{"DEMO-017", "户外保温壶 1L", "316 不锈钢内胆，24 小时保温，壶盖可当杯。", "保温杯", 14900},
		{"DEMO-018", "无火香薰藤条 · 白茶", "挥发速度可调，一瓶约 60 天，无明火。", "无火香薰", 11800},
		{"DEMO-019", "静音香薰机 300ml", "超声波雾化，二段亮度，水尽自动断电。", "香薰机", 16800},
		{"DEMO-020", "手工冷制皂 · 雪松薄荷", "冷制 45 天熟成，无色素，起泡网随附。", "手工皂", 4900},
		{"DEMO-021", "氮化镓 65W 双口充电器", "C+A 双口智能分配，折叠插脚，笔记本可充。", "充电器", 12900},
		{"DEMO-022", "桌面线缆收纳架", "铝合金一体成型，六个线槽，底部防滑。", "桌面整理", 7900},
		{"DEMO-023", "声波电动牙刷 · 两支装", "每分钟 38000 次声波，四种模式，一次充电用 30 天。", "电动牙刷", 29900},
		{"DEMO-024", "负离子速干吹风机", "1800W 恒温不烫发，磁吸风嘴，折叠收纳。", "吹风机", 19900},
		{"DEMO-025", "黄铜钢笔 · F 尖", "黄铜笔身随使用氧化变色，可按需换墨囊。", "书写工具", 15800},
		{"DEMO-026", "点阵方格笔记本 A5", "120g 不洇墨纸，180° 平摊，点阵/方格各半。", "本册纸品", 4900},
		{"DEMO-027", "天然橡胶瑜伽垫 6mm", "双面防滑纹路，回弹不塌陷，附收纳带。", "瑜伽器材", 12900},
		{"DEMO-028", "针织运动护膝 · 一双", "立体编织贴合膝型，跑步与深蹲都用得上。", "运动护具", 6900},
		{"DEMO-029", "宠物循环饮水机 2L", "三重滤芯静音循环，缺水自动断电。", "喂食饮水", 16900},
		{"DEMO-030", "逗猫棒替换头六件套", "羽毛与铃铛混合，手柄可收纳全部替换头。", "玩具", 5900},
		{"DEMO-031", "琴叶榕盆栽 · 中号", "带素烧陶盆发货，室内散射光即可。", "盆栽绿植", 8900},
		{"DEMO-032", "素烧陶土花盆 · 三只", "透气粗陶，带排水孔与托盘。", "花盆花器", 4500},
		{"DEMO-033", "木浆棉洗碗刷", "木浆棉吸水不沾油，竹柄可换头。", "厨房清洁", 3900},
		{"DEMO-034", "免打孔浴室置物架", "太空铝承重 15kg，转角与直排两装。", "浴室用品", 7900},
		{"DEMO-035", "水洗棉四件套 · 1.8m", "40 支双面磨毛，被套拉链隐藏式。", "床品四件套", 25900},
		{"DEMO-036", "短绒防滑地垫 · 玄关", "1.2cm 短绒藏灰，可机洗，底部点塑防滑。", "地毯地垫", 13900},
		{"DEMO-037", "静音无线键鼠套装", "2.4G 单接收器，剪刀脚矮键程。", "键鼠周边", 19900},
		{"DEMO-038", "快客杯 · 一壶两杯", "便携旅行茶具，壶杯嵌套收纳，带布包。", "茶具", 11800},
		{"DEMO-039", "迷你便携榨汁杯", "380ml 随行，六叶刀头，Type-C 充电。", "便携榨汁", 9900},
		{"DEMO-040", "旅行分装瓶六件套", "硅胶挤压不漏液，可上飞机，带网袋。", "旅行洗护", 5900},
	}

	for i, d := range demos {
		var n int64
		if err := db.Model(&SKU{}).Where("sku_code = ? AND tenant_id = ?", d.code, int64(tenant)).
			Count(&n).Error; err != nil {
			return err
		}
		if n > 0 {
			// 演示商品的分类由本种子定义（历史版本挂在一级、现在挂二级叶子），
			// 每次启动按映射收敛；真实上架的商品不带 DEMO- 编码，不受影响。
			if err := db.Model(&Product{}).
				Where("tenant_id = ? AND id IN (?)", int64(tenant),
					db.Model(&SKU{}).Select("product_id").Where("sku_code = ? AND tenant_id = ?", d.code, int64(tenant))).
				Update("category_id", categoryIDs[d.category]).Error; err != nil {
				return err
			}
			continue
		}
		p := Product{
			ShopTID: tenant, Title: d.title, Status: StatusActive,
			CategoryID: categoryIDs[d.category],
			Cover:      cover(i + 1), BaseAmount: d.minor, Currency: "CNY", CurrencyExpert: 2,
			Description: d.desc,
		}
		p.TenantID = tenant
		if err := db.Create(&p).Error; err != nil {
			return err
		}
		sku := SKU{
			ProductID: p.ID, SKUCode: d.code, Title: d.title,
			BaseAmount: d.minor, Currency: "CNY", CurrencyExpert: 2, Status: StatusActive,
		}
		sku.TenantID = tenant
		if err := db.Create(&sku).Error; err != nil {
			return err
		}
		inv := Inventory{SKUID: sku.ID, WarehouseID: 0, QtyOnHand: 99}
		inv.TenantID = tenant
		if err := db.Create(&inv).Error; err != nil {
			return err
		}
	}
	if err := seedDemoReviews(db, tenant); err != nil {
		return err
	}
	return seedDemoMarketing(db, tenant)
}

// demoFlashRow / demoGroupbuyRow 是营销表的最小种子映射（模型分属 pricing / trade 包，
// catalog 不能反向导入；种子只写这几列，其余走默认值）。
type demoFlashRow struct {
	database.PlatformModel
	TenantID       int64     `gorm:"column:tenant_id"`
	SKUID          int64     `gorm:"column:sku_id"`
	Title          string    `gorm:"column:title"`
	PriceMinor     int64     `gorm:"column:price_minor"`
	Currency       string    `gorm:"column:currency"`
	CurrencyExpert int       `gorm:"column:currency_expert"`
	StartAt        time.Time `gorm:"column:start_at"`
	EndAt          time.Time `gorm:"column:end_at"`
	Quota          int64     `gorm:"column:quota"`
	SoldQty        int64     `gorm:"column:sold_qty"`
	PerOrderLimit  int       `gorm:"column:per_order_limit"`
	Status         string    `gorm:"column:status"`
}

func (demoFlashRow) TableName() string { return "biz_flash_sale" }

type demoGroupbuyRow struct {
	database.PlatformModel
	TenantID       int64     `gorm:"column:tenant_id"`
	SKUID          int64     `gorm:"column:sku_id"`
	Title          string    `gorm:"column:title"`
	PriceMinor     int64     `gorm:"column:price_minor"`
	Currency       string    `gorm:"column:currency"`
	CurrencyExpert int       `gorm:"column:currency_expert"`
	MinMembers     int       `gorm:"column:min_members"`
	PerOrderLimit  int       `gorm:"column:per_order_limit"`
	StartAt        time.Time `gorm:"column:start_at"`
	EndAt          time.Time `gorm:"column:end_at"`
	Quota          int64     `gorm:"column:quota"`
	SoldQty        int64     `gorm:"column:sold_qty"`
	Status         string    `gorm:"column:status"`
}

func (demoGroupbuyRow) TableName() string { return "biz_groupbuy" }

// seedDemoMarketing 给演示商品补一条秒杀与一条拼团规则，让「今日特惠」开箱非空。
// 活动窗口自愈：已存在但过期（或 24h 内到期）时把结束时间顺延 7 天，演示永远在线。
func seedDemoMarketing(db *gorm.DB, tenant idgen.ID) error {
	type skuRef struct {
		id       idgen.ID
		title    string
		minor    int64
		flashMinor int64
		groupMinor int64
	}
	flashPrices := map[string]int64{"DEMO-003": 12900} // 保温杯 15900 → 秒杀 12900
	groupPrices := map[string]int64{"DEMO-001": 5980}  // 咖啡壶 6800 → 拼团 5980
	refs := map[string]skuRef{}
	for _, code := range []string{"DEMO-003", "DEMO-001"} {
		var row struct {
			ID       idgen.ID `gorm:"column:id"`
			Title    string   `gorm:"column:title"`
			Minor    int64    `gorm:"column:base_amount"`
		}
		if err := db.Raw("SELECT id, title, base_amount AS minor FROM biz_product_sku WHERE sku_code = ? AND tenant_id = ?",
			code, int64(tenant)).Scan(&row).Error; err != nil {
			return err
		}
		if row.ID != 0 {
			refs[code] = skuRef{id: row.ID, title: row.Title, minor: row.Minor, flashMinor: flashPrices[code], groupMinor: groupPrices[code]}
		}
	}

	now := time.Now().UTC()
	// 秒杀：保温杯 15900 → 12900
	if ref, ok := refs["DEMO-003"]; ok && ref.flashMinor > 0 {
		var existing demoFlashRow
		err := db.Where("tenant_id = ? AND sku_id = ?", int64(tenant), int64(ref.id)).
			Order("id DESC").First(&existing).Error
		switch {
		case errors.Is(err, gorm.ErrRecordNotFound):
			row := demoFlashRow{
				TenantID: int64(tenant), SKUID: int64(ref.id),
				Title: "限时秒杀 · " + ref.title, PriceMinor: ref.flashMinor,
				Currency: "CNY", CurrencyExpert: 2,
				StartAt: now.Add(-time.Hour), EndAt: now.Add(7 * 24 * time.Hour),
				PerOrderLimit: 2, Status: "active",
			}
			if err := db.Create(&row).Error; err != nil {
				return err
			}
		case err != nil:
			return err
		case existing.EndAt.Before(now.Add(24*time.Hour)) || existing.PriceMinor <= 0:
			// 自愈：窗口过期或历史脏数据（价格为 0）一并修正
			if err := db.Model(&demoFlashRow{}).Where("id = ?", int64(existing.ID)).
				Updates(map[string]any{"end_at": now.Add(7 * 24 * time.Hour), "price_minor": ref.flashMinor}).Error; err != nil {
				return err
			}
		}
	}
	// 拼团：咖啡壶 6800 → 5980，2 人成团
	if ref, ok := refs["DEMO-001"]; ok && ref.groupMinor > 0 {
		var existing demoGroupbuyRow
		err := db.Where("tenant_id = ? AND sku_id = ?", int64(tenant), int64(ref.id)).
			Order("id DESC").First(&existing).Error
		switch {
		case errors.Is(err, gorm.ErrRecordNotFound):
			row := demoGroupbuyRow{
				TenantID: int64(tenant), SKUID: int64(ref.id),
				Title: "拼团优惠 · " + ref.title, PriceMinor: ref.groupMinor,
				Currency: "CNY", CurrencyExpert: 2, MinMembers: 2, PerOrderLimit: 5,
				StartAt: now.Add(-time.Hour), EndAt: now.Add(7 * 24 * time.Hour),
				Status: "active",
			}
			if err := db.Create(&row).Error; err != nil {
				return err
			}
		case err != nil:
			return err
		case existing.EndAt.Before(now.Add(24*time.Hour)) || existing.PriceMinor <= 0:
			if err := db.Model(&demoGroupbuyRow{}).Where("id = ?", int64(existing.ID)).
				Updates(map[string]any{"end_at": now.Add(7 * 24 * time.Hour), "price_minor": ref.groupMinor}).Error; err != nil {
				return err
			}
		}
	}
	return nil
}

// demoReviewRow 是 biz_review 的种子侧最小映射（review 模型在 review 包，catalog 不能反向导入）。
type demoReviewRow struct {
	database.PlatformModel
	ProductID  int64  `gorm:"column:product_id"`
	ShopTID    int64  `gorm:"column:shop_tid"`
	MemberID   int64  `gorm:"column:member_id"`
	OrderID    int64  `gorm:"column:order_id"`
	Rating     int    `gorm:"column:rating"`
	Content    string `gorm:"column:content"`
	AuthorName string `gorm:"column:author_name"`
	Status     string `gorm:"column:status"`
}

func (demoReviewRow) TableName() string { return "biz_review" }

// seedDemoReviews 给演示商品补几条已发布评价（合成负数 order_id，永不与真实订单冲突），
// 让前台商品卡片与详情页开箱就有评分。按 (order_id, product_id) 幂等。
func seedDemoReviews(db *gorm.DB, tenant idgen.ID) error {
	var products []Product
	if err := db.Where("tenant_id = ?", int64(tenant)).Find(&products).Error; err != nil {
		return err
	}
	reviews := []struct {
		content, author string
		rating          int
	}{
		{"包装很仔细，做工比图片还好，物流两天就到了。", "脉动**", 5},
		{"性价比很高，质感在线，已经回购第二件。", "Lena**", 4},
		{"送朋友的，对方很喜欢，会再来。", "小**熊", 5},
	}
	for i, p := range products {
		for j, r := range reviews {
			if (i+j)%2 == 0 && j == 2 {
				continue // 每个商品 1-2 条，错开分布
			}
			orderID := int64(-100 - i*10 - j) // 合成负数：永不与真实订单 ID 冲突
			var n int64
			if err := db.Model(&demoReviewRow{}).Where("order_id = ? AND product_id = ?", orderID, int64(p.ID)).
				Count(&n).Error; err != nil {
				return err
			}
			if n > 0 {
				continue
			}
			rv := demoReviewRow{
				ProductID: int64(p.ID), ShopTID: int64(tenant), MemberID: 0, OrderID: orderID,
				Rating: r.rating, Content: r.content, AuthorName: r.author, Status: "published",
			}
			if err := db.Create(&rv).Error; err != nil {
				return err
			}
		}
	}
	return nil
}

// deleteProductTree 按商品 + SKU 删除整棵商品树（库存 → SKU → 商品）。
// 只用于种子自愈（DEMO-/E2E- 前缀的可识别测试数据），不用于业务删除。
func deleteProductTree(db *gorm.DB, productID, skuID idgen.ID) error {
	if err := db.Where("sku_id = ?", int64(skuID)).Delete(&Inventory{}).Error; err != nil {
		return err
	}
	if err := db.Delete(&SKU{}, int64(skuID)).Error; err != nil {
		return err
	}
	return db.Delete(&Product{}, int64(productID)).Error
}

// demoCategoryTree 是演示商城的两级分类（前台左栏与悬浮面板靠它撑出密度）。
// 名称即幂等键：已存在不动，缺失补齐；父级为空表示一级分类。
var demoCategoryTree = []struct {
	name     string
	children []string
}{
	{"厨房餐桌", []string{"锅具", "餐具", "水具", "厨房工具", "收纳小件"}},
	{"杯壶饮品", []string{"保温杯", "咖啡器具", "茶具", "便携榨汁"}},
	{"出行旅行", []string{"行李箱", "背包", "收纳压缩", "旅行洗护"}},
	{"居家香氛", []string{"香薰蜡烛", "无火香薰", "香薰机", "手工皂"}},
	{"桌面数码", []string{"充电器", "支架与收纳", "桌面整理", "键鼠周边"}},
	{"个护小电", []string{"电动牙刷", "吹风机", "剃须护理", "按摩器械"}},
	{"家纺布艺", []string{"床品四件套", "毛巾浴巾", "抱枕坐垫", "地毯地垫"}},
	{"清洁收纳", []string{"衣物收纳", "厨房清洁", "浴室用品", "除尘工具"}},
	{"文具办公", []string{"书写工具", "本册纸品", "文件夹具", "打印耗材"}},
	{"运动健身", []string{"瑜伽器材", "随身小器械", "运动护具", "水壶配件"}},
	{"宠物生活", []string{"喂食饮水", "出行牵引", "清洁美容", "玩具"}},
	{"绿植园艺", []string{"盆栽绿植", "花盆花器", "园艺工具", "营养土肥"}},
}

// ensureCategory 按名称取分类，缺失则挂在 parent 下新建；parent 为 0 表示一级分类。
// 自愈：历史版本把演示分类建成了平铺（parent_id=0），这里补上父级指向。
func ensureCategory(db *gorm.DB, parent idgen.ID, name string, sort int) (idgen.ID, error) {
	var row Category
	err := db.Where("name = ?", name).Order("id").First(&row).Error
	if err == gorm.ErrRecordNotFound {
		row = Category{ParentID: parent, Name: name, Sort: sort, Status: StatusActive}
		if err := db.Create(&row).Error; err != nil {
			return 0, err
		}
		return row.ID, nil
	}
	if err != nil {
		return 0, err
	}
	if parent != 0 && row.ParentID == 0 {
		if err := db.Model(&Category{}).Where("id = ?", int64(row.ID)).Update("parent_id", int64(parent)).Error; err != nil {
			return 0, err
		}
		row.ParentID = parent
	}
	return row.ID, nil
}

// seedDemoCategories 幂等补齐两级演示分类，返回名称 → ID 映射（一级与二级都在里面）。
// biz_category 是平台级表，类目归平台运营管；这里只补演示启动所需的最小集合。
func seedDemoCategories(db *gorm.DB) (map[string]idgen.ID, error) {
	out := make(map[string]idgen.ID)
	for i, top := range demoCategoryTree {
		parentID, err := ensureCategory(db, 0, top.name, (i+1)*10)
		if err != nil {
			return nil, err
		}
		out[top.name] = parentID
		for j, child := range top.children {
			childID, err := ensureCategory(db, parentID, child, (j+1)*10)
			if err != nil {
				return nil, err
			}
			out[child] = childID
		}
	}
	return out, nil
}
