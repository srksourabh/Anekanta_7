'use client'

import { useEffect, useRef } from 'react'

interface SketchProps {
  className?: string
}

export const Sketch = ({ className = "" }: SketchProps) => {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!containerRef.current) return

    let p5Instance: { remove: () => void } | null = null

    import('p5').then(({ default: p5 }) => {
      if (!containerRef.current) return

    const sketch = (p: InstanceType<typeof p5>) => {
      interface Square {
        x: number
        y: number
        width: number
        height: number
        color?: string
      }

      let squares: Square[] = []
      let canvasSize: number
      const white = '#F9F8F6' // alabaster
      // Anekanta palette — teal, charcoal accents, warm taupe
      const colors = ['#2B6B5E', '#1A1A1A', '#EBE5DE', '#E8F0EE', '#6C6863']

      const getSize = () => {
        const container = containerRef.current
        if (!container) return 300
        return p.min(container.clientWidth, container.clientHeight)
      }

      p.setup = () => {
        canvasSize = getSize()
        const canvas = p.createCanvas(canvasSize, canvasSize)
        canvas.style('display', 'block')
        generateMondrian()
      }

      p.draw = () => {
        drawMondrian()
        p.noLoop()
      }

      const generateMondrian = () => {
        const size = canvasSize
        const step = size / 7 // 7 for the 7 lenses

        squares = [{
          x: 0,
          y: 0,
          width: size,
          height: size
        }]

        for (let i = step; i < size; i += step) {
          splitSquaresWith({ y: i })
          splitSquaresWith({ x: i })
        }

        const numColored = p.floor(p.random(3, 6))
        for (let i = 0; i < numColored; i++) {
          const randomSquare = squares[p.floor(p.random(squares.length))]
          randomSquare.color = colors[i % colors.length]
        }
      }

      const splitSquaresWith = (coordinates: { x?: number; y?: number }) => {
        const { x, y } = coordinates

        for (let i = squares.length - 1; i >= 0; i--) {
          const square = squares[i]

          if (x && x > square.x && x < square.x + square.width) {
            if (p.random() > 0.5) {
              squares.splice(i, 1)
              splitOnX(square, x)
            }
          }

          if (y && y > square.y && y < square.y + square.height) {
            if (p.random() > 0.5) {
              squares.splice(i, 1)
              splitOnY(square, y)
            }
          }
        }
      }

      const splitOnX = (square: Square, splitAt: number) => {
        squares.push({
          x: square.x,
          y: square.y,
          width: square.width - (square.width - splitAt + square.x),
          height: square.height
        })
        squares.push({
          x: splitAt,
          y: square.y,
          width: square.width - splitAt + square.x,
          height: square.height
        })
      }

      const splitOnY = (square: Square, splitAt: number) => {
        squares.push({
          x: square.x,
          y: square.y,
          width: square.width,
          height: square.height - (square.height - splitAt + square.y)
        })
        squares.push({
          x: square.x,
          y: splitAt,
          width: square.width,
          height: square.height - splitAt + square.y
        })
      }

      const drawMondrian = () => {
        p.background(white)
        p.strokeWeight(3)
        p.stroke('#1A1A1A')

        for (const square of squares) {
          if (square.color) {
            p.fill(square.color)
          } else {
            p.fill(white)
          }
          p.rect(square.x, square.y, square.width, square.height)
        }
      }

      p.windowResized = () => {
        canvasSize = getSize()
        p.resizeCanvas(canvasSize, canvasSize)
        squares = []
        generateMondrian()
        p.redraw()
      }

      p.mousePressed = () => {
        squares = []
        generateMondrian()
        p.redraw()
      }
    }

    p5Instance = new p5(sketch, containerRef.current)
    })

    return () => {
      p5Instance?.remove()
    }
  }, [])

  return (
    <div
      ref={containerRef}
      className={`flex items-center justify-center ${className}`}
    />
  )
}
