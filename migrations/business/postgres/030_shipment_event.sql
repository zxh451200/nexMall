-- 物流轨迹：按 (shipment_id, event_key) 去重，支持重复同步；不覆盖承运商原始报文。
CREATE TABLE biz_shipment_event (
  id BIGINT NOT NULL,
  tenant_id BIGINT NOT NULL,
  shipment_id BIGINT NOT NULL,
  carrier VARCHAR(32) NOT NULL DEFAULT '',
  tracking_no VARCHAR(64) NOT NULL DEFAULT '',
  event_key VARCHAR(64) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT '',
  description VARCHAR(255) NOT NULL DEFAULT '',
  location VARCHAR(120) NOT NULL DEFAULT '',
  occurred_at TIMESTAMP(3) NOT NULL,
  raw TEXT NOT NULL,
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id)
);
CREATE UNIQUE INDEX uk_biz_shipment_event_key ON biz_shipment_event (tenant_id, shipment_id, event_key);
CREATE INDEX idx_biz_shipment_event_time ON biz_shipment_event (shipment_id, occurred_at);
