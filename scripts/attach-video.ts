/**
 * Attach a video to an order that was paid without one, and make it live.
 *
 *   npx tsx --env-file=.env.local scripts/attach-video.ts <frameId> <video.mp4> [magnetNumber]
 *
 * magnetNumber (1, 2, …) is only for magnet packs. The order stays 'pending'
 * until every magnet has its video.
 */
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'
import { createClient } from '@supabase/supabase-js'
import { nanoid } from 'nanoid'
import { getPublicUrl, uploadBuffer } from '../lib/r2'

type Item = { photoUrl: string; videoUrl: string }

async function main() {
  const [frameId, file, magnetNumber] = process.argv.slice(2)
  if (!frameId || !file) throw new Error('Usage: attach-video.ts <frameId> <video.mp4> [magnetNumber]')

  const ext = extname(file).toLowerCase()
  if (ext !== '.mp4' && ext !== '.mov') throw new Error('The video must be an .mp4 or .mov file.')

  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
  const { data: frame, error } = await db
    .from('frames')
    .select('plan, items, status')
    .eq('frame_id', frameId)
    .single()
  if (error || !frame) throw new Error(`Order ${frameId} not found.`)
  if (frame.status === 'deleted') throw new Error('This order was deleted by the customer.')

  const items = frame.plan === 'album' ? (frame.items as Item[]) : null
  const index = Number(magnetNumber ?? 1) - 1
  if (items && !items[index]) throw new Error(`Magnet number must be 1 to ${items.length}.`)

  const key = `videos/${nanoid()}${ext}`
  await uploadBuffer(key, await readFile(file), ext === '.mov' ? 'video/quicktime' : 'video/mp4')
  const url = getPublicUrl(key)

  if (items) items[index].videoUrl = url
  const complete = items ? items.every((i) => i.videoUrl) : true
  const update = {
    ...(items ? { items, video_url: items[0].videoUrl } : { video_url: url }),
    status: complete ? 'active' : 'pending',
  }

  const { error: updateError } = await db.from('frames').update(update).eq('frame_id', frameId)
  if (updateError) throw new Error(updateError.message)

  console.log(complete ? `Done. ${frameId} is now live.` : `Saved. ${frameId} still needs more videos.`)
}

main().catch((e) => {
  console.error(e.message)
  process.exit(1)
})
