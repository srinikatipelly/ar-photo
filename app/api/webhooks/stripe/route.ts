import { NextRequest, NextResponse } from 'next/server'
import { generateQRWithLogo } from '@/lib/qr'
import { stripe } from '@/lib/stripe'
import { supabaseAdmin } from '@/lib/supabase'
import { getPublicUrl, uploadBuffer } from '@/lib/r2'
import { generateFrameId } from '@/lib/utils'
import { createAlbum, AlbumValidationError } from '@/lib/create-album'
import { getMagnetOption } from '@/lib/site-content'
import { sendCustomerConfirmationEmail, sendAdminOrderNotification } from '@/lib/resend'

/** `items` metadata is a JSON array of [photoKey, videoKey] pairs (see /api/checkout). */
function parseMagnetItems(raw: string | undefined): { photoKey: string; videoKey: string }[] | null {
  try {
    const parsed: unknown = JSON.parse(raw ?? '')
    if (!Array.isArray(parsed) || parsed.length === 0) return null
    const items = parsed.map((p) => ({ photoKey: p?.[0], videoKey: p?.[1] }))
    return items.every((i) => typeof i.photoKey === 'string' && typeof i.videoKey === 'string') ? items : null
  } catch {
    return null
  }
}

export async function POST(req: NextRequest) {
  const body = await req.text()
  const signature = req.headers.get('stripe-signature') ?? ''
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET ?? ''

  let event: ReturnType<typeof stripe.webhooks.constructEvent>

  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret)
  } catch (err) {
    console.error('Webhook signature verification failed:', err)
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
  }

  if (event.type !== 'checkout.session.completed') {
    return NextResponse.json({ received: true })
  }

  const session = event.data.object
  const {
    photoKey,
    videoKey,
    targetKey,
    customerEmail,
    customerName,
    mobile,
    deliveryAddress,
    kind,
    magnetOption,
    items: itemsJson,
  } = session.metadata ?? {}
  const isDigital = kind === 'digital'
  const isMagnets = kind === 'magnets'

  const magnetPack = isMagnets ? getMagnetOption(magnetOption) : undefined
  const magnetItems = isMagnets ? parseMagnetItems(itemsJson) : null

  const missing = isMagnets
    ? !targetKey || !customerEmail || !magnetPack || !magnetItems
    : !photoKey || !targetKey || !customerEmail
  if (missing) {
    console.error('Missing metadata on checkout session', session.id)
    return NextResponse.json({ error: 'Missing metadata' }, { status: 400 })
  }

  try {
    // Idempotency: Stripe may deliver this event more than once. If we've already
    // processed this session, don't create a duplicate frame / re-send emails.
    const { data: existing } = await supabaseAdmin
      .from('frames')
      .select('frame_id')
      .eq('stripe_session_id', session.id)
      .maybeSingle()

    if (existing) {
      return NextResponse.json({ received: true, frameId: existing.frame_id, duplicate: true })
    }

    const host = new URL(process.env.NEXT_PUBLIC_APP_URL ?? 'https://localhost:3000').host
    const protocol = (process.env.NEXT_PUBLIC_APP_URL ?? '').startsWith('https') ? 'https' : 'http'

    // ── AR fridge magnets: one album (one QR, one photo+video pair per magnet) ──
    if (isMagnets && magnetPack && magnetItems) {
      let album
      try {
        album = await createAlbum({
          items: magnetItems,
          targetKey: targetKey!,
          origin: `${protocol}://${host}`,
          customerName: customerName ?? '',
          customerEmail: customerEmail!,
          source: 'magnets',
          allowMissingVideo: true,
          payment: { stripeSessionId: session.id, pricePaid: session.amount_total ?? 0 },
        })
      } catch (err) {
        // Bad metadata will never succeed on retry; anything else (DB blip) should.
        if (err instanceof AlbumValidationError) {
          console.error('Magnet order rejected', session.id, err)
          return NextResponse.json({ error: err.message }, { status: 400 })
        }
        throw err
      }

      await Promise.all([
        sendCustomerConfirmationEmail({
          to: customerEmail!,
          name: customerName ?? '',
          frameId: album.frameId,
          magnets: { packName: magnetPack.name },
          needsVideo: magnetItems.some((i) => !i.videoKey),
        }),
        sendAdminOrderNotification({
          frameId: album.frameId,
          customerName: customerName ?? '',
          customerEmail: customerEmail!,
          mobile: mobile ?? '',
          deliveryAddress: deliveryAddress ?? '',
          photoUrl: getPublicUrl(magnetItems[0].photoKey),
          videoUrl: magnetItems[0].videoKey ? getPublicUrl(magnetItems[0].videoKey) : '',
          qrDataUrl: album.qrDataUrl,
          magnets: {
            packName: magnetPack.name,
            items: magnetItems.map((i) => ({
              photoUrl: getPublicUrl(i.photoKey),
              videoUrl: i.videoKey ? getPublicUrl(i.videoKey) : '',
            })),
          },
        }),
      ])

      return NextResponse.json({ received: true, frameId: album.frameId })
    }

    const frameId = generateFrameId()
    const arUrl = `${protocol}://${host}/ar?frame=${frameId}`

    const { dataUrl: qrDataUrl, buffer: qrBuffer } = await generateQRWithLogo(arUrl)

    // Upload QR PNG to R2
    const qrKey = `qr/${frameId}.png`
    await uploadBuffer(qrKey, qrBuffer, 'image/png')
    const qrUrl = getPublicUrl(qrKey)

    const frame = {
      frame_id: frameId,
      customer_email: customerEmail,
      customer_name: customerName ?? '',
      photo_url: getPublicUrl(photoKey!),
      video_url: videoKey ? getPublicUrl(videoKey) : '',
      target_url: getPublicUrl(targetKey!),
      // 'pending' until we've made the video (scripts/attach-video.ts activates it).
      status: videoKey ? 'active' : 'pending',
      plan: 'single',
      scan_count: 0,
      payment_status: 'paid',
      stripe_session_id: session.id,
      price_paid: session.amount_total ?? 0,
      qr_url: qrUrl,
      created_at: new Date().toISOString(),
    }

    const { error } = await supabaseAdmin.from('frames').insert(frame)
    if (error) {
      console.error('Supabase insert error:', error)
      // Don't return an error — still send the email so the customer isn't left hanging
    }

    await Promise.all([
      sendCustomerConfirmationEmail({ to: customerEmail!, name: customerName ?? '', frameId, isDigital, needsVideo: !videoKey }),
      sendAdminOrderNotification({
        frameId,
        customerName: customerName ?? '',
        customerEmail: customerEmail!,
        mobile: mobile ?? '',
        deliveryAddress: deliveryAddress ?? '',
        photoUrl: getPublicUrl(photoKey!),
        videoUrl: videoKey ? getPublicUrl(videoKey) : '',
        qrDataUrl,
        isDigital,
      }),
    ])

    return NextResponse.json({ received: true, frameId })
  } catch (error) {
    console.error('Webhook processing error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Webhook processing failed.' },
      { status: 500 },
    )
  }
}
