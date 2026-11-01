import { useCallback, useEffect, useState } from 'react'
import { Swiper, SwiperItem, Text, Textarea, View } from '@tarojs/components'
import Taro, { useRouter, useShareAppMessage } from '@tarojs/taro'
import CartOutlined from '@taroify/icons/CartOutlined'

import { Cover, ErrorState, Loading, Money, PrimaryButton, QtyStepper, Section } from '@/components/ui'
import { parseCovers } from '@/lib/cover'
import { formatDate } from '@/lib/date'
import { track } from '@/lib/analytics'
import { setTitle, toast, toastError } from '@/lib/feedback'
import { recordRecentlyViewed } from '@/lib/recently-viewed'
import { fetchProduct, fetchProductReviews, createProductReview } from '@/services/catalog'
import { fetchFlashSales, fetchGroupbuys } from '@/services/marketing'
import { addToCart } from '@/stores/cart'
import { useSession } from '@/stores/session'
import { enableShareMenu } from '@/services/platform'
import type { FlashItem, GroupbuyItem, ProductDetail, ProductReviewList } from '@/types/mall'

export default function ProductPage() {
  const router = useRouter()
  const { authenticated } = useSession()
  const id = router.params.id || ''
  const [product, setProduct] = useState<ProductDetail | null>(null)
  const [reviews, setReviews] = useState<ProductReviewList | null>(null)
  const [flash, setFlash] = useState<FlashItem[]>([])
  const [groupbuys, setGroupbuys] = useState<GroupbuyItem[]>([])
  const [skuId, setSkuId] = useState('')
  const [qty, setQty] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [reviewOpen, setReviewOpen] = useState(false)
  const [reviewRating, setReviewRating] = useState(5)
  const [reviewContent, setReviewContent] = useState('')
  const [reviewBusy, setReviewBusy] = useState(false)

  const load = useCallback(async () => {
    if (!id) {
      setError('缺少商品参数')
      setLoading(false)
      return
    }
    setLoading(true)
    setError('')
    try {
      const detail = await fetchProduct(id)
      setProduct(detail)
      recordRecentlyViewed(detail)
      setTitle(detail.title)
      const firstSku = detail.skus.find((item) => item.available) || detail.skus[0]
      setSkuId(firstSku?.id || '')
      void fetchProductReviews(id).then(setReviews).catch(() => undefined)
      const skuIds = new Set(detail.skus.map((item) => item.id))
      void fetchFlashSales()
        .then((items) => setFlash(items.filter((item) => skuIds.has(item.skuId))))
        .catch(() => undefined)
      void fetchGroupbuys()
        .then((items) => setGroupbuys(items.filter((item) => skuIds.has(item.skuId))))
        .catch(() => undefined)
    } catch (err) {
      setError(err instanceof Error ? err.message : '商品加载失败')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    void load()
    void enableShareMenu()
  }, [load])

  useEffect(() => {
    if (!product?.id) return
    track('product_view', { path: `/subpackages/product/index?id=${id}`, productId: product.id })
  }, [product?.id, id])

  const selectedSku = product?.skus.find((item) => item.id === skuId) || null
  const covers = parseCovers(product?.cover)

  const openGroupbuy = (groupbuy: GroupbuyItem, activityId?: string) => {
    if (!authenticated) {
      toast('请先登录后再参团')
      void Taro.navigateTo({ url: '/pages/login/index' })
      return
    }
    const query = `id=${encodeURIComponent(groupbuy.id)}${activityId ? `&activityId=${encodeURIComponent(activityId)}` : ''}`
    void Taro.navigateTo({ url: `/subpackages/trade/groupbuy/index?${query}` })
  }

  useShareAppMessage(() => ({
    title: product?.title || 'NexMall 商品',
    path: `/subpackages/product/index?id=${encodeURIComponent(id)}`,
    imageUrl: covers[0]?.url,
  }))

  const add = async (): Promise<boolean> => {
    if (!selectedSku || !selectedSku.available) {
      toast('请选择有货的规格')
      return false
    }
    setBusy(true)
    try {
      await addToCart(selectedSku.id, qty)
      track('add_to_cart', { path: `/subpackages/product/index?id=${id}`, productId: id, skuId: selectedSku.id })
      toast('已加入购物车', 'success')
      return true
    } catch (err) {
      toastError(err)
      return false
    } finally {
      setBusy(false)
    }
  }

  const submitReview = async () => {
    const content = reviewContent.trim()
    if (!content) {
      toast('请填写评价内容')
      return
    }
    setReviewBusy(true)
    try {
      await createProductReview(id, { rating: reviewRating, content })
      toast('评价已提交', 'success')
      setReviewOpen(false)
      setReviewContent('')
      setReviews(await fetchProductReviews(id))
    } catch (err) {
      toastError(err)
    } finally {
      setReviewBusy(false)
    }
  }

  if (loading) {
    return (
      <View className="page">
        <Loading />
      </View>
    )
  }

  if (error || !product) {
    return (
      <View className="page">
        <ErrorState message={error || '商品不存在'} onRetry={() => void load()} />
      </View>
    )
  }

  return (
    <View className="page page--flush">
      <View className="page">
        {covers.length > 0 ? (
          <Swiper className="cover-banner" indicatorDots circular>
            {covers.map((cover) => (
              <SwiperItem key={cover.url}>
                <Cover url={cover.url} className="cover" />
              </SwiperItem>
            ))}
          </Swiper>
        ) : (
          <View className="cover-banner">
            <View className="empty">
              <Text>暂无图片</Text>
            </View>
          </View>
        )}

        <View className="section">
          <View className="row row--between">
            <Money
              minor={selectedSku?.baseAmount ?? product.baseAmount}
              currency={selectedSku?.currency || product.currency}
              expert={selectedSku?.currencyExpert || product.currencyExpert}
              className="strong"
            />
            {product.shopName ? <Text className="muted">{product.shopName}</Text> : null}
          </View>
          <Text style={{ fontSize: '34px', fontWeight: 600 }}>{product.title}</Text>
          {product.description ? (
            <View style={{ marginBlockStart: '12px' }}>
              <Text className="muted">{product.description}</Text>
            </View>
          ) : null}
        </View>

        {product.skus.length > 0 ? (
          <Section title="选择规格">
            <View className="chip-row">
              {product.skus.map((item) => (
                <Text
                  key={item.id}
                  className={`chip ${item.id === skuId ? 'chip--active' : ''}`}
                  onClick={() => {
                    if (!item.available) {
                      toast('该规格暂时缺货')
                      return
                    }
                    setSkuId(item.id)
                  }}
                >
                  {item.title}
                  {item.available ? '' : '（缺货）'}
                </Text>
              ))}
            </View>
            <View className="row row--between" style={{ marginBlockStart: '24px' }}>
              <Text className="muted">数量</Text>
              <QtyStepper value={qty} max={99} onChange={setQty} />
            </View>
          </Section>
        ) : null}

        {flash.length > 0 ? (
          <Section title="限时活动">
            {flash.map((item) => (
              <View key={item.id} className="card">
                <View className="row row--between">
                  <Text>{item.title}</Text>
                  <Text className="badge">剩 {item.remaining}</Text>
                </View>
                <View className="row row--between" style={{ marginBlockStart: '12px' }}>
                  <Money minor={item.priceMinor} currency={item.currency} expert={item.currencyExpert} />
                  <Text className="muted tiny">{formatDate(item.endAt)} 结束</Text>
                </View>
              </View>
            ))}
            <Text className="muted tiny">结算时按当前秒杀价计算，名额与库存以下单校验为准。</Text>
          </Section>
        ) : null}

        {groupbuys.length > 0 ? (
          <Section title="拼团">
            {groupbuys.map((item) => {
              const activity = item.activities?.[0]
              return (
                <View key={item.id} className="card">
                  <View className="row row--between">
                    <Text>{item.title}</Text>
                    <Text className="badge badge--success">{item.minMembers} 人成团</Text>
                  </View>
                  <View className="row row--between" style={{ marginBlockStart: '12px' }}>
                    <Money minor={item.priceMinor} currency={item.currency} expert={item.currencyExpert} />
                    <Text className="muted tiny">
                      {activity ? `进度 ${activity.joined}/${activity.target}` : `剩 ${item.remaining} 件`}
                    </Text>
                  </View>
                  <View
                    className="btn btn--ghost btn--small"
                    style={{ marginBlockStart: '16px' }}
                    onClick={() => openGroupbuy(item, activity?.id)}
                  >
                    <Text>{activity ? '参与这个团' : '开团购买'}</Text>
                  </View>
                </View>
              )
            })}
            <Text className="muted tiny">拼团价按规则价结算；支付后等待成团，超时未成团自动退款。</Text>
          </Section>
        ) : null}

        <Section title="商品评价" extra={reviews ? `${reviews.count} 条` : undefined}>
          {authenticated ? (
            reviewOpen ? (
              <View className="card" style={{ marginBlockEnd: '20px' }}>
                <View className="row row--between">
                  <Text className="label">评分</Text>
                  <View className="row" style={{ gap: '10px' }}>
                    {[1, 2, 3, 4, 5].map((value) => (
                      <Text
                        key={value}
                        className={value <= reviewRating ? 'star' : 'star star--off'}
                        onClick={() => setReviewRating(value)}
                      >
                        {value <= reviewRating ? '★' : '☆'}
                      </Text>
                    ))}
                  </View>
                </View>
                <Textarea
                  className="input input--area"
                  style={{ marginBlockStart: '16px' }}
                  value={reviewContent}
                  placeholder="说说商品与物流体验（最多 1000 字）"
                  maxlength={1000}
                  onInput={(event) => setReviewContent(event.detail.value)}
                />
                <View className="row" style={{ gap: '12px', marginBlockStart: '16px' }}>
                  <View className="btn btn--ghost btn--small" onClick={() => setReviewOpen(false)}>
                    <Text>取消</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <PrimaryButton loading={reviewBusy} disabled={reviewBusy} onClick={() => void submitReview()}>
                      提交评价
                    </PrimaryButton>
                  </View>
                </View>
              </View>
            ) : (
              <View
                className="btn btn--ghost btn--small"
                style={{ marginBlockEnd: '20px' }}
                onClick={() => setReviewOpen(true)}
              >
                <Text>写评价</Text>
              </View>
            )
          ) : null}
          {!reviews || reviews.items.length === 0 ? (
            <Text className="muted">暂无评价。只有已完成购买的会员可以发表评价。</Text>
          ) : (
            <View className="card">
              <View className="row row--between">
                <Text className="star">
                  {'★'.repeat(Math.round(reviews.average))}
                  {'☆'.repeat(5 - Math.round(reviews.average))}
                </Text>
                <Text className="muted">{reviews.average.toFixed(1)} 分</Text>
              </View>
              <View className="divider" />
              {reviews.items.map((item) => (
                <View key={item.id} style={{ marginBlockEnd: '20px' }}>
                  <View className="row row--between">
                    <Text className="strong">{item.authorName || '匿名会员'}</Text>
                    <Text className="muted tiny">{formatDate(item.createdAt)}</Text>
                  </View>
                  <Text>{item.content}</Text>
                </View>
              ))}
            </View>
          )}
        </Section>

        <View className="safe-bottom" />
      </View>

      <View className="bottom-bar">
        <View style={{ flexShrink: 0 }} onClick={() => void Taro.switchTab({ url: '/pages/cart/index' })}>
          <View className="row" style={{ gap: '6px' }}>
            <CartOutlined size={18} style={{ color: 'var(--color-muted)' }} />
            <Text className="muted" style={{ whiteSpace: 'nowrap' }}>购物车</Text>
          </View>
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <View
            className={`btn btn--ghost ${busy ? 'btn--disabled' : ''}`}
            style={{ whiteSpace: 'nowrap' }}
            onClick={() => void add()}
          >
            <Text>加入购物车</Text>
          </View>
        </View>
        <View style={{ flex: 1.15, minWidth: 0 }}>
          <PrimaryButton
            loading={busy}
            disabled={!selectedSku?.available}
            onClick={async () => {
              const ok = await add()
              if (ok) void Taro.navigateTo({ url: '/subpackages/trade/checkout/index' })
            }}
          >
            立即购买
          </PrimaryButton>
        </View>
      </View>
    </View>
  )
}
