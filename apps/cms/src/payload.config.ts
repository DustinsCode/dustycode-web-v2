import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { s3Storage } from '@payloadcms/storage-s3'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { Users } from './collections/Users'
import { Media } from './collections/Media'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const serverURL = process.env.PAYLOAD_PUBLIC_SERVER_URL || 'http://localhost:3000'
const webOrigins = (process.env.WEB_ORIGINS || 'http://localhost:4321')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)

export default buildConfig({
  serverURL,
  cors: [serverURL, ...webOrigins],
  csrf: [serverURL, ...webOrigins],
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  collections: [Users, Media],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
    // The augmentation lives in payload-declare.d.ts so apps/web can import these types
    // without needing to resolve the 'payload' module itself.
    declare: false,
  },
  db: postgresAdapter({
    pool: {
      // DATABASE_URL wins locally; on Netlify, Netlify Database provides NETLIFY_DB_URL.
      connectionString: process.env.DATABASE_URL || process.env.NETLIFY_DB_URL || '',
    },
    migrationDir: path.resolve(dirname, 'migrations'),
  }),
  sharp,
  plugins: [
    s3Storage({
      // Browser uploads straight to R2, bypassing Netlify's ~6 MB function body limit.
      clientUploads: true,
      collections: {
        media: {
          // Serve files directly from the public R2 URL instead of proxying through Payload.
          disablePayloadAccessControl: true,
          generateFileURL: ({ filename, prefix }) =>
            [process.env.R2_PUBLIC_URL, prefix, filename].filter(Boolean).join('/'),
        },
      },
      bucket: process.env.R2_BUCKET || '',
      config: {
        endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
        region: 'auto',
        forcePathStyle: true,
        // AWS SDK v3 adds a CRC32 checksum of an empty body to presigned URLs by default,
        // which R2 rejects for browser uploads. Only send checksums when an operation needs one.
        requestChecksumCalculation: 'WHEN_REQUIRED',
        responseChecksumValidation: 'WHEN_REQUIRED',
        credentials: {
          accessKeyId: process.env.R2_ACCESS_KEY_ID || '',
          secretAccessKey: process.env.R2_SECRET_ACCESS_KEY || '',
        },
      },
    }),
  ],
})
