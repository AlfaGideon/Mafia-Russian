/// <reference types="vitest/config" />
import { createReadStream, cpSync, existsSync, statSync } from 'node:fs'
import { extname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

const repoRoot = fileURLToPath(new URL('../../', import.meta.url))
const artRoot = resolve(repoRoot, 'art/dark-streets-assets')
const distArtRoot = resolve(repoRoot, 'apps/web/dist/art')
const collectionBuild = process.env.VITE_COLLECTION_PAGE === 'true'

function serveAssetLibrary(): Plugin {
  return {
    name: 'serve-asset-library',
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const pathname = (request.url ?? '').split('?')[0]
        if (!pathname.startsWith('/art/')) {
          next()
          return
        }
        let relativePath: string
        try {
          relativePath = decodeURIComponent(pathname.slice('/art/'.length))
        } catch {
          next()
          return
        }
        const filePath = resolve(artRoot, relativePath)
        if (
          !filePath.startsWith(`${artRoot}${sep}`) ||
          !existsSync(filePath) ||
          !statSync(filePath).isFile()
        ) {
          next()
          return
        }
        response.statusCode = 200
        response.setHeader('Content-Type', extname(filePath) === '.png' ? 'image/png' : 'application/octet-stream')
        response.setHeader('Cache-Control', 'no-cache')
        createReadStream(filePath).on('error', next).pipe(response)
      })
    },
  }
}

function bundleAssetLibrary(): Plugin {
  return {
    name: 'bundle-asset-library',
    apply: 'build',
    closeBundle() {
      if (existsSync(artRoot)) cpSync(artRoot, distArtRoot, { recursive: true })
    },
  }
}

export default defineConfig({
  plugins: [react(), serveAssetLibrary(), bundleAssetLibrary()],
  build: {
    rollupOptions: {
      input: collectionBuild
        ? {
            main: resolve(repoRoot, 'apps/web/index.html'),
            collection: resolve(repoRoot, 'apps/web/collection.html'),
          }
        : undefined,
    },
  },
  base: process.env.VITE_BASE ?? '/',
  server: {
    host: '0.0.0.0',
    allowedHosts: true,
    fs: {
      allow: ['../..'],
    },
  },
  preview: {
    allowedHosts: true,
  },
  test: {
    environment: 'node',
  },
})
