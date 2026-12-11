import { NextRequest, NextResponse } from 'next/server'
import { stripe } from '@/lib/stripe'
import { getMagnetOption } from '@/lib/site-content'

// /api/upload-url names every upload `${type}s/<nanoid>.<ext>`, so a key we issued
// always starts with one of these. The browser tells us the keys, so check them.
const KEY_RE = {
  photo: /^photos\/[A-Za-z0-9_-]+\.[^/\\]{1,16}$/,
  video: /^videos\/[A-Za-z0-9_-]+\.[^/\\]{1,16}$/,
  target: /^targets\/[A-Za-z0-9_-]+\.[^/\\]{1,16}$/,
}

// Stripe metadata values are capped at 500 characters.
const METADATA_VALUE_MAX = 500

export async function POST(req: NextRequest) {
  try {
    const {
      photoKey,
      videoKey,
      targetKey,
      customerEmail,
      customerName,
      mobile,
      deliveryAddress,
      postalAddress,
      kind,
      magnetOption,
      items,
    } = await req.json()

    // 'magnets' = a pack of AR fridge magnets: several photo + video pairs that
    // share one combined .mind target (an "album" behind a single QR code).
    const isMagnets = kind === 'magnets'

    if (!customerEmail || !targetKey) {
      return NextResponse.json({ error: 'targetKey and customerEmail are required.' }, { status: 400 })
    }
    if (!KEY_RE.target.test(targetKey)) {
      return NextResponse.json({ error: 'Invalid AR target.' }, { status: 400 })
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://localhost:3000'

    // Metadata the webhook needs to create the frame / album + notify admin.
    // Stripe metadata: max 50 keys, 500 chars per value — addresses fit fine.
    const common = {
      targetKey,
      customerEmail,
      customerName: (customerName ?? '').slice(0, 200),
      mobile: (mobile ?? '').slice(0, 40),
      deliveryAddress: (deliveryAddress ?? '').slice(0, 500),
      postalAddress: (postalAddress ?? '').slice(0, 500),
    }

    let lineItems
    let metadata: Record<string, string>
    let cancelQuery = '?cancelled=1'

    if (isMagnets) {
      const pack = getMagnetOption(magnetOption)
      if (!pack) {
        return NextResponse.json({ error: 'Please choose a magnet option.' }, { status: 400 })
      }

      // The price comes from the pack definition on the server, never from the
      // browser — and the number of uploaded pairs must match what the pack sells.
      const pairs: unknown = items
      if (
        !Array.isArray(pairs) ||
        pairs.length !== pack.count ||
        !pairs.every(
          (p) =>
            p &&
            typeof p.photoKey === 'string' &&
            typeof p.videoKey === 'string' &&
            KEY_RE.photo.test(p.photoKey) &&
            // '' = no video sent; we make one from their photos.
            (p.videoKey === '' || KEY_RE.video.test(p.videoKey)),
        )
      ) {
        return NextResponse.json(
          {
            error: `${pack.name} needs exactly ${pack.count} photo + video ${pack.count === 1 ? 'pair' : 'pairs'}.`,
          },
          { status: 400 },
        )
      }

      const itemsJson = JSON.stringify(
        (pairs as { photoKey: string; videoKey: string }[]).map((p) => [p.photoKey, p.videoKey]),
      )
      if (itemsJson.length > METADATA_VALUE_MAX) {
        return NextResponse.json({ error: 'Too many files for one order.' }, { status: 400 })
      }

      lineItems = [
        {
          price_data: {
            currency: 'aud' as const,
            unit_amount: pack.price * 100,
            product_data: {
              name: `${pack.name} (delivered)`,
              description: `${pack.count} custom photo ${pack.count === 1 ? 'magnet' : 'magnets'}, each with its own AR video behind one QR code. Delivery within Australia included.`,
            },
          },
          quantity: 1,
        },
      ]
      metadata = { ...common, kind: 'magnets', magnetOption: pack.key, items: itemsJson }
      cancelQuery = '?kind=magnets&cancelled=1'
    } else {
      // The video is optional: without one we make it from their photos.
      if (!photoKey) {
        return NextResponse.json(
          { error: 'photoKey, targetKey and customerEmail are required.' },
          { status: 400 },
        )
      }

      // 'digital' = Digital AR Only (QR by email, no physical frame / delivery).
      const isDigital = kind === 'digital'

      // $69 sale price, delivered — delivery is bundled into the frame price, so there is no
      // separate shipping line. DELIVERY_PRICE_CENTS is deliberately no longer read;
      // leaving it set in the environment has no effect.
      const framePrice = parseInt(process.env.FRAME_PRICE_CENTS ?? '6900', 10)
      const digitalPrice = parseInt(process.env.DIGITAL_PRICE_CENTS ?? '1900', 10)

      lineItems = isDigital
        ? [
            {
              price_data: {
                currency: 'aud' as const,
                unit_amount: digitalPrice,
                product_data: {
                  name: 'Digital AR Experience (QR by email)',
                  description:
                    'Your photo + video brought to life in AR. QR code delivered by email - no physical frame.',
                },
              },
              quantity: 1,
            },
          ]
        : [
            {
              price_data: {
                currency: 'aud' as const,
                unit_amount: framePrice,
                product_data: {
                  name: 'Personalised AR Photo Frame (6×8, delivered)',
                  description:
                    'Your 6×8 photo frame with an embedded AR video experience. Delivery within Australia included. Dispatched in 2-3 business days.',
                },
              },
              quantity: 1,
            },
          ]
      metadata = { ...common, photoKey, videoKey: videoKey ?? '', kind: isDigital ? 'digital' : 'frame' }
      if (isDigital) cancelQuery = '?kind=digital&cancelled=1'
    }

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'payment',
      customer_email: customerEmail,
      line_items: lineItems,
      metadata,
      allow_promotion_codes: true,
      success_url: `${appUrl}/order/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appUrl}/landing/order${cancelQuery}`,
    })

    return NextResponse.json({ url: session.url })
  } catch (error) {
    console.error('Checkout session error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Unable to create checkout session.' },
      { status: 500 },
    )
  }
}
