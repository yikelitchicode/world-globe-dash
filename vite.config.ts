import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) {
            return undefined
          }

          if (id.includes('/@react-three/drei/')) {
            return 'vendor-drei'
          }

          if (id.includes('/three-stdlib/')) {
            return 'vendor-three-stdlib'
          }

          if (id.includes('/camera-controls/')) {
            return 'vendor-camera-controls'
          }

          if (id.includes('/troika-three-text/') || id.includes('/troika-worker-utils/')) {
            return 'vendor-troika'
          }

          if (id.includes('/@monogrid/')) {
            return 'vendor-gainmap'
          }

          if (id.includes('/maath/')) {
            return 'vendor-maath'
          }

          if (id.includes('/hls.js/')) {
            return 'vendor-hls'
          }

          if (id.includes('/suspend-react/')) {
            return 'vendor-suspend'
          }

          if (id.includes('/three/examples/')) {
            return 'vendor-three-extras'
          }

          if (id.includes('/three/')) {
            return 'vendor-three-core'
          }

          if (id.includes('/@react-three/') || id.includes('/stats-gl/') || id.includes('/meshline/')) {
            return 'vendor-r3f'
          }

          if (id.includes('/framer-motion/')) {
            return 'vendor-motion'
          }

          if (id.includes('/react-dom/') || id.includes('/react/')) {
            return 'vendor-react'
          }

          return 'vendor-misc'
        },
      },
    },
  },
})
