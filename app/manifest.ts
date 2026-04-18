import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Memoria Zootopia',
    short_name: 'Zootopia',
    description: 'Juego de memoria con personajes de Zootopia',
    start_url: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#fef9c3',
    theme_color: '#ea580c',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
    ],
  }
}
