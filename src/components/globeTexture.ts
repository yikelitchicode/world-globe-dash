import { CanvasTexture, ClampToEdgeWrapping, LinearFilter, SRGBColorSpace } from 'three'
import { createWorldCanvasPath } from './worldMap'

function createCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas
}

function drawOcean(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const ocean = ctx.createLinearGradient(0, 0, width, height)
  ocean.addColorStop(0, '#0d2945')
  ocean.addColorStop(0.5, '#10355b')
  ocean.addColorStop(1, '#081a31')
  ctx.fillStyle = ocean
  ctx.fillRect(0, 0, width, height)

  const bloom = ctx.createRadialGradient(width * 0.58, height * 0.36, 0, width * 0.58, height * 0.36, width * 0.34)
  bloom.addColorStop(0, 'rgba(110, 195, 255, 0.28)')
  bloom.addColorStop(1, 'rgba(110, 195, 255, 0)')
  ctx.fillStyle = bloom
  ctx.fillRect(0, 0, width, height)

  const worldPath = createWorldCanvasPath(ctx, width, height)
  worldPath.drawGraticule()
  ctx.strokeStyle = 'rgba(179, 224, 255, 0.06)'
  ctx.lineWidth = 1
  ctx.stroke()
}

function drawLand(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const worldPath = createWorldCanvasPath(ctx, width, height)
  worldPath.drawLand()
  ctx.fillStyle = '#4f8d68'
  ctx.fill()

  ctx.save()
  worldPath.drawLand()
  ctx.clip()

  const climate = ctx.createLinearGradient(0, 0, 0, height)
  climate.addColorStop(0, 'rgba(210, 226, 199, 0.5)')
  climate.addColorStop(0.2, 'rgba(154, 188, 126, 0.18)')
  climate.addColorStop(0.5, 'rgba(121, 163, 109, 0.08)')
  climate.addColorStop(0.68, 'rgba(154, 124, 72, 0.28)')
  climate.addColorStop(1, 'rgba(217, 232, 242, 0.35)')
  ctx.fillStyle = climate
  ctx.fillRect(0, 0, width, height)

  const relief = ctx.createLinearGradient(width * 0.2, height * 0.12, width * 0.86, height * 0.7)
  relief.addColorStop(0, 'rgba(212, 217, 183, 0.22)')
  relief.addColorStop(0.45, 'rgba(146, 112, 70, 0.22)')
  relief.addColorStop(1, 'rgba(54, 79, 65, 0.1)')
  ctx.fillStyle = relief
  ctx.fillRect(0, 0, width, height)
  ctx.restore()

  worldPath.drawBorders()
  ctx.strokeStyle = 'rgba(221, 247, 225, 0.12)'
  ctx.lineWidth = 0.7
  ctx.stroke()

  worldPath.drawLand()
  ctx.strokeStyle = 'rgba(214, 255, 221, 0.18)'
  ctx.lineWidth = 1.2
  ctx.stroke()
}

function drawIceCaps(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const north = ctx.createLinearGradient(0, 0, 0, height * 0.2)
  north.addColorStop(0, 'rgba(222, 244, 255, 0.95)')
  north.addColorStop(1, 'rgba(222, 244, 255, 0)')
  ctx.fillStyle = north
  ctx.fillRect(0, 0, width, height * 0.24)

  const south = ctx.createLinearGradient(0, height, 0, height * 0.74)
  south.addColorStop(0, 'rgba(222, 244, 255, 0.9)')
  south.addColorStop(1, 'rgba(222, 244, 255, 0)')
  ctx.fillStyle = south
  ctx.fillRect(0, height * 0.72, width, height * 0.28)
}

function drawActiveCountry(ctx: CanvasRenderingContext2D, width: number, height: number, activeCode?: string) {
  if (!activeCode) {
    return
  }

  const worldPath = createWorldCanvasPath(ctx, width, height)

  ctx.save()
  worldPath.drawCountry(activeCode)
  ctx.globalCompositeOperation = 'screen'
  ctx.strokeStyle = 'rgba(78, 241, 255, 0.42)'
  ctx.lineWidth = 6
  ctx.shadowColor = 'rgba(78, 241, 255, 0.85)'
  ctx.shadowBlur = 24
  ctx.stroke()
  ctx.restore()

  ctx.save()
  ctx.filter = 'blur(10px)'
  worldPath.drawCountry(activeCode)
  ctx.strokeStyle = 'rgba(170, 247, 255, 0.55)'
  ctx.lineWidth = 3.4
  ctx.stroke()
  ctx.restore()

  worldPath.drawCountry(activeCode)
  ctx.fillStyle = 'rgba(195, 245, 255, 0.2)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(240, 254, 255, 0.94)'
  ctx.lineWidth = 1.9
  ctx.stroke()
}

function makeColorTexture(activeCode?: string) {
  const width = 1536
  const height = 768
  const canvas = createCanvas(width, height)
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('無法建立地球貼圖的 Canvas context')
  }

  drawOcean(ctx, width, height)
  drawLand(ctx, width, height)
  drawActiveCountry(ctx, width, height, activeCode)
  drawIceCaps(ctx, width, height)

  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.wrapS = ClampToEdgeWrapping
  texture.wrapT = ClampToEdgeWrapping
  texture.minFilter = LinearFilter
  texture.magFilter = LinearFilter
  texture.needsUpdate = true
  return texture
}

function makeBumpTexture() {
  const width = 1024
  const height = 512
  const canvas = createCanvas(width, height)
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('無法建立地球凹凸貼圖的 Canvas context')
  }

  ctx.fillStyle = '#252525'
  ctx.fillRect(0, 0, width, height)

  const worldPath = createWorldCanvasPath(ctx, width, height)
  worldPath.drawLand()
  ctx.fillStyle = '#777777'
  ctx.fill()

  ctx.save()
  worldPath.drawLand()
  ctx.clip()

  const terrain = ctx.createLinearGradient(0, 0, width, height)
  terrain.addColorStop(0, 'rgba(196,196,196,0.24)')
  terrain.addColorStop(0.3, 'rgba(230,230,230,0.08)')
  terrain.addColorStop(0.55, 'rgba(255,255,255,0.3)')
  terrain.addColorStop(1, 'rgba(120,120,120,0.14)')
  ctx.fillStyle = terrain
  ctx.fillRect(0, 0, width, height)
  ctx.restore()

  worldPath.drawBorders()
  ctx.strokeStyle = 'rgba(210,210,210,0.14)'
  ctx.lineWidth = 0.45
  ctx.stroke()

  const texture = new CanvasTexture(canvas)
  texture.wrapS = ClampToEdgeWrapping
  texture.wrapT = ClampToEdgeWrapping
  texture.minFilter = LinearFilter
  texture.magFilter = LinearFilter
  texture.needsUpdate = true
  return texture
}

function makeRoughnessTexture() {
  const width = 1024
  const height = 512
  const canvas = createCanvas(width, height)
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('無法建立地球粗糙度貼圖的 Canvas context')
  }

  ctx.fillStyle = '#1e1e1e'
  ctx.fillRect(0, 0, width, height)
  const worldPath = createWorldCanvasPath(ctx, width, height)
  worldPath.drawLand()
  ctx.fillStyle = '#8a8a8a'
  ctx.fill()

  worldPath.drawBorders()
  ctx.strokeStyle = 'rgba(215,215,215,0.08)'
  ctx.lineWidth = 0.45
  ctx.stroke()

  const texture = new CanvasTexture(canvas)
  texture.wrapS = ClampToEdgeWrapping
  texture.wrapT = ClampToEdgeWrapping
  texture.minFilter = LinearFilter
  texture.magFilter = LinearFilter
  texture.needsUpdate = true
  return texture
}

export function createGlobeTextures(activeCode?: string) {
  return {
    map: makeColorTexture(activeCode),
    bumpMap: makeBumpTexture(),
    roughnessMap: makeRoughnessTexture(),
  }
}
