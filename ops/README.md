# NexMall 两套部署模板（CN / Global）

同一镜像、两套独立 compose 与数据库，所有命令都在仓库根目录执行。先构建商城静态站：

```bash
(cd shop-web && npm run build)   # 产出 shop-web/dist，nginx 只读挂载
```

## 启动

```bash
# 中国区：MySQL 8.4 + Valkey
cp ops/env.cn.example ops/env.cn    # 填值，并把 compose 的 env_file 改成 ./env.cn
docker compose -f ops/docker-compose.cn.yml up -d --build

# 全球区：PostgreSQL 16 + Valkey
cp ops/env.global.example ops/env.global
docker compose -f ops/docker-compose.global.yml up -d --build
```

首次初始化：SSH 隧道到 `127.0.0.1:18080`（CN）/ `18081`（Global）走向导，或 `docker compose run --rm server init --config ...`。保持 `setup.allow_remote=false`，不要公开 8080。

两套模板默认都占用宿主 `:80`，同一台机器只能起一套（或自行改端口/域名）。

## 两份配置差异

| 项 | CN | Global |
|---|---|---|
| 数据库 | MySQL 8.4 | PostgreSQL 16 |
| server 宿主端口 | 127.0.0.1:18080 | 127.0.0.1:18081 |
| 市场/币种 | CN / CNY（P0 需补 `biz_market` 数据） | EU / EUR（出厂已种） |
| 支付 | mock；预留微信支付 | mock；预留 Stripe/PayPal |
| 边缘 nginx | 微信校验文件、中文注释 | 安全响应头、CDN/HSTS |
| 合规 | ICP 备案、微信域名校验 | GDPR/cookie 同意、DPA |
| 环境文件 | `ops/env.cn.example` | `ops/env.global.example` |
| nginx | `ops/nginx.cn.conf` | `ops/nginx.global.conf` |

## 上线前检查

- [ ] 迁移：`nexadmin-server migrate --status` 无待执行 / checksum 异常；全新库先按 `internal/docs/framework-patches.md` 绕开框架迁移排序缺陷。
- [ ] CORS：`NEXADMIN_SERVER_CORS_ORIGINS` 只列真实 Origin（精确匹配），不要 `*`。
- [ ] trusted_proxies：含 nginx 网段（模板为 `172.28.0.0/24` / `172.29.0.0/24`）与 CDN 回源网段，否则限流按代理 IP 合并。
- [ ] 域名/证书：`ops/nginx.*.conf` 的 `server_name` 与 env 里的 `example.*` 全部替换；证书覆盖 api/www（及店铺泛域名）。
- [ ] 回调地址：微信支付 / OAuth / 邮件链接在渠道后台登记为 `https://api.<domain>/...`，证书与备案有效。
- [ ] 发信域名 SPF / DKIM / DMARC 通过；短信签名与模板已审核。
- [ ] 备份：数据库 + `data/`（`secret.key`、`jwt.secret`、`uploads`）+ `config/`，并实际演练一次 `restore`。
- [ ] CN：`ops/verify/WW_verify_*.txt` 已就位；Global：cookie 同意与隐私/法务页已上线。
- [ ] `shop-web/dist` 是本次构建产物（`/assets/` 一年 immutable，`index.html` 不缓存）。

本机没有 Docker，未执行 `docker compose config`；上线前请自行跑 `docker compose -f ops/docker-compose.cn.yml config -q` 与 global 版各一次。
