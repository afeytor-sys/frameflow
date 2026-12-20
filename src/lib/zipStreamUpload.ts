/**
 * Streams a ZIP of photos directly to Cloudflare R2 via S3 multipart upload.
 *
 * Architecture:
 *   fflate Zip (STORE mode, no re-compression)
 *     → PassThrough stream (64 MB buffer)
 *       → @aws-sdk/lib-storage Upload (managed multipart, 10 MB parts)
 *         → R2
 *
 * The Upload and ZIP generation run concurrently via Promise.all.
 * Photos are fetched from R2 one at a time (streaming chunk-by-chunk),
 * bounding memory to roughly one photo at a time.
 *
 * A presigned GET URL (24 h expiry) is returned once the upload is complete.
 * The browser receives the correct Content-Type and Content-Disposition headers
 * from the presigned URL — no proxy needed.
 */

import { PassThrough } from 'node:stream'
import { Zip, ZipPassThrough } from 'fflate'
import { Upload } from '@aws-sdk/lib-storage'
import { r2, R2_BUCKET } from '@/lib/r2'
import { attachmentDisposition } from '@/lib/contentDisposition'
import type { BatchPhoto } from './zipBatcher'

const PART_SIZE = 10 * 1024 * 1024  // 10 MB per multipart part
const STREAM_HWM  = 16 * 1024 * 1024 // 16 MB PassThrough HWM — keeps peak RAM low on Hobby (1 GB)

/**
 * Streams a ZIP of photos to R2 and returns the R2 object key.
 * The caller is responsible for generating presigned download URLs from the key.
 */
export async function streamZipToR2(
  photos: BatchPhoto[],
  key: string,
  filename: string,
): Promise<string> {
  const passThrough = new PassThrough({ highWaterMark: STREAM_HWM })

  const upload = new Upload({
    client: r2,
    params: {
      Bucket: R2_BUCKET,
      Key: key,
      Body: passThrough,
      ContentType: 'application/zip',
      ContentDisposition: attachmentDisposition(filename),
    },
    partSize: PART_SIZE,
    queueSize: 1,          // one part in flight — halves peak upload-buffer RAM
    leavePartsOnError: false,
  })

  await Promise.all([
    writeZipToStream(photos, passThrough),
    upload.done(),
  ])

  // Return the R2 key — presigned URLs are generated on demand by the download page.
  return key
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

async function writeZipToStream(
  photos: BatchPhoto[],
  out: PassThrough,
): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    // Track whether the last write to PassThrough signalled backpressure.
    // Checked after each photo so we drain before fetching the next one.
    let needsDrain = false

    const zip = new Zip((err, chunk, final) => {
      if (err) {
        out.destroy(err)
        reject(err)
        return
      }
      // Use the Uint8Array directly — no Buffer.from() copy.
      const ok = out.write(chunk)
      if (!ok) needsDrain = true   // PassThrough buffer is full; drain before next photo
      if (final) {
        out.end()
        resolve()
      }
    })

    ;(async () => {
      for (const photo of photos) {
        // Strip path separators (ZIP-slip prevention) and sanitize filename.
        const safeName =
          (photo.filename || 'photo.jpg')
            .replace(/[/\\:*?"<>|]/g, '_')
            .replace(/^\.+/, '_') || 'photo.jpg'

          const res = await fetch(photo.storage_url, {
            signal: AbortSignal.timeout(60_000),
          })
          if (!res.ok || !res.body) {
            throw new Error(`Failed to fetch photo ${safeName}: HTTP ${res.status}`)
          }

          const entry = new ZipPassThrough(safeName) // STORE — images are pre-compressed
          zip.add(entry)

          // Stream the response body in chunks to avoid loading full photo into memory.
          const reader = res.body.getReader()
          while (true) {
            const { done, value } = await reader.read()
            if (done) {
              entry.push(new Uint8Array(0), true) // signal EOF for this entry
              break
            }
            entry.push(value, false)
          }

        // After each photo: if the PassThrough signalled backpressure, wait
        // for it to drain before fetching the next photo. This keeps RAM bounded
        // to ≈ one photo in flight + the 16 MB PassThrough buffer.
        if (needsDrain) {
          needsDrain = false
          await new Promise<void>(r => out.once('drain', r))
        }
      }

      zip.end()
    })().catch((err) => {
      out.destroy(err)
      reject(err)
    })
  })
}
