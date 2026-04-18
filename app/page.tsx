'use client'

import Image from 'next/image'
import { useState, useEffect, useCallback, useRef } from 'react'

// ─── Constants ────────────────────────────────────────────────────────────────

const ALL_CHARACTERS = [
  { id: 'judy', name: 'Judy' },
  { id: 'nick', name: 'Nick' },
  { id: 'finnick', name: 'Finnick' },
  { id: 'flash', name: 'Flash' },
  { id: 'clawhauser', name: 'Clawhauser' },
  { id: 'gazelle', name: 'Gazelle' },
  { id: 'mrbig', name: 'Mr. Big' },
  { id: 'bellwether', name: 'Bellwether' },
  { id: 'bogo', name: 'Bogo' },
  { id: 'yax', name: 'Yax' },
  { id: 'bonnie', name: 'Bonnie' },
  { id: 'stu', name: 'Stu' },
  { id: 'weaselton', name: 'Weaselton' },
  { id: 'otterton', name: 'Otterton' },
  { id: 'frufru', name: 'Fru Fru' },
  { id: 'koslov', name: 'Koslov' },
  { id: 'lionheart', name: 'Lionheart' },
  { id: 'nangi', name: 'Nangi' },
  { id: 'delgato', name: 'Delgato' },
  { id: 'moosebridge', name: 'Moosebridge' },
]

const PAIRS = 8
const STORAGE_KEY = 'zootopia-memory-history'

// ─── Types ────────────────────────────────────────────────────────────────────

interface Card {
  uid: number
  characterId: string
  name: string
  isFlipped: boolean
  isMatched: boolean
}

interface GameRecord {
  id: string
  date: string
  score: number
  moves: number
  seconds: number
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function createDeck(): Card[] {
  const chars = shuffle(ALL_CHARACTERS).slice(0, PAIRS)
  return shuffle([...chars, ...chars]).map((c, i) => ({
    uid: i,
    characterId: c.id,
    name: c.name,
    isFlipped: false,
    isMatched: false,
  }))
}

function calcScore(moves: number, seconds: number): number {
  const extraMoves = Math.max(0, moves - PAIRS)
  return Math.max(50, 800 - extraMoves * 25 - Math.floor(seconds * 0.8))
}

function stars(score: number): number {
  if (score >= 700) return 3
  if (score >= 450) return 2
  return 1
}

function fmt(s: number): string {
  const m = Math.floor(s / 60)
  const sec = s % 60
  return m > 0 ? `${m}:${sec.toString().padStart(2, '0')}` : `${sec}s`
}

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleString('es', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function loadHistory(): GameRecord[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
  } catch {
    return []
  }
}

function saveRecord(r: GameRecord) {
  const h = loadHistory()
  localStorage.setItem(STORAGE_KEY, JSON.stringify([r, ...h].slice(0, 100)))
}

// Placeholder cards rendered on SSR/before hydration (avoids blank grid flash)
const PLACEHOLDERS: Card[] = Array.from({ length: PAIRS * 2 }, (_, i) => ({
  uid: i,
  characterId: '',
  name: '',
  isFlipped: false,
  isMatched: false,
}))

// ─── Component ────────────────────────────────────────────────────────────────

export default function Home() {
  const [view, setView] = useState<'game' | 'history'>('game')
  const [cards, setCards] = useState<Card[]>(PLACEHOLDERS)
  const [flipped, setFlipped] = useState<number[]>([])
  const [locked, setLocked] = useState(false)
  const [moves, setMoves] = useState(0)
  const [seconds, setSeconds] = useState(0)
  const [timerOn, setTimerOn] = useState(false)
  const [won, setWon] = useState(false)
  const [winScore, setWinScore] = useState(0)
  const [history, setHistory] = useState<GameRecord[]>([])
  const [confirmClear, setConfirmClear] = useState(false)

  const movesRef = useRef(0)
  const secondsRef = useRef(0)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // Load history + SW on mount
  useEffect(() => {
    setHistory(loadHistory())
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {})
    }
  }, [])

  // Timer
  useEffect(() => {
    if (timerOn) {
      timerRef.current = setInterval(() => {
        secondsRef.current += 1
        setSeconds(secondsRef.current)
      }, 1000)
    } else {
      if (timerRef.current) clearInterval(timerRef.current)
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current) }
  }, [timerOn])

  const handleWin = useCallback(() => {
    setTimerOn(false)
    const score = calcScore(movesRef.current, secondsRef.current)
    setWinScore(score)
    setWon(true)
    const record: GameRecord = {
      id: crypto.randomUUID(),
      date: new Date().toISOString(),
      score,
      moves: movesRef.current,
      seconds: secondsRef.current,
    }
    saveRecord(record)
    setHistory(loadHistory())
  }, [])

  const init = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current)
    movesRef.current = 0
    secondsRef.current = 0
    setCards(createDeck())
    setFlipped([])
    setMoves(0)
    setSeconds(0)
    setTimerOn(false)
    setLocked(false)
    setWon(false)
    setWinScore(0)
  }, [])

  useEffect(() => { init() }, [init])

  const handleFlip = (uid: number) => {
    if (locked) return
    const card = cards.find(c => c.uid === uid)
    if (!card || card.isFlipped || card.isMatched || !card.characterId) return
    if (flipped.length >= 2) return

    if (!timerOn) setTimerOn(true)

    const newFlipped = [...flipped, uid]
    setCards(prev => prev.map(c => c.uid === uid ? { ...c, isFlipped: true } : c))
    setFlipped(newFlipped)

    if (newFlipped.length === 2) {
      const newMoves = movesRef.current + 1
      movesRef.current = newMoves
      setMoves(newMoves)
      setLocked(true)

      const a = cards.find(c => c.uid === newFlipped[0])!
      const b = cards.find(c => c.uid === newFlipped[1])!

      if (a.characterId === b.characterId) {
        const alreadyMatched = cards.filter(c => c.isMatched).length
        setTimeout(() => {
          setCards(prev =>
            prev.map(c => newFlipped.includes(c.uid) ? { ...c, isMatched: true } : c)
          )
          setFlipped([])
          setLocked(false)
          // alreadyMatched + 2 new = total matched after this pair
          if (alreadyMatched + 2 >= PAIRS * 2) handleWin()
        }, 500)
      } else {
        setTimeout(() => {
          setCards(prev =>
            prev.map(c => newFlipped.includes(c.uid) ? { ...c, isFlipped: false } : c)
          )
          setFlipped([])
          setLocked(false)
        }, 900)
      }
    }
  }

  const clearHistory = () => {
    localStorage.removeItem(STORAGE_KEY)
    setHistory([])
    setConfirmClear(false)
  }

  const matched = cards.filter(c => c.isMatched).length / 2
  const winStars = stars(winScore)

  // ─── Render ─────────────────────────────────────────────────────────────────

  return (
    <div
      className="min-h-dvh flex flex-col select-none"
      style={{ background: 'linear-gradient(160deg,#fef9c3 0%,#fed7aa 55%,#fecdd3 100%)' }}
    >
      {/* ── Header ── */}
      <header className="flex items-center justify-between px-4 pt-5 pb-2">
        <div className="flex items-center gap-2">
          <span style={{ fontSize: '1.6rem' }}>🦊</span>
          <span className="font-black text-lg tracking-tight" style={{ color: '#c2410c' }}>
            Memoria Zootopia
          </span>
        </div>
        {/* Tab pills */}
        <div
          className="flex rounded-full p-0.5"
          style={{ background: 'rgba(234,88,12,0.15)' }}
        >
          {(['game', 'history'] as const).map(v => (
            <button
              key={v}
              onClick={() => setView(v)}
              className="rounded-full px-3 py-1 text-xs font-bold transition-all"
              style={{
                background: view === v ? '#ea580c' : 'transparent',
                color: view === v ? 'white' : '#9a3412',
              }}
            >
              {v === 'game' ? '🎮 Jugar' : '🏆 Historial'}
            </button>
          ))}
        </div>
      </header>

      {/* ── Game View ── */}
      {view === 'game' && (
        <div className="flex flex-col items-center flex-1 px-3 pb-6">
          {/* Stats bar */}
          <div className="flex gap-3 mb-4 mt-1">
            {[
              { label: 'Pares', value: `${matched}/${PAIRS}` },
              { label: 'Movimientos', value: moves },
              { label: 'Tiempo', value: fmt(seconds) },
            ].map(s => (
              <div
                key={s.label}
                className="flex flex-col items-center px-3 py-1.5 rounded-xl"
                style={{ background: 'rgba(234,88,12,0.12)' }}
              >
                <span className="text-xs font-medium" style={{ color: '#9a3412' }}>
                  {s.label}
                </span>
                <span className="text-base font-black" style={{ color: '#c2410c' }}>
                  {s.value}
                </span>
              </div>
            ))}
          </div>

          {/* Card grid — 4×4 */}
          <div className="grid grid-cols-4 gap-2 w-full max-w-sm">
            {cards.map(card => (
              <button
                key={card.uid}
                onClick={() => handleFlip(card.uid)}
                className="aspect-[3/4] rounded-xl focus:outline-none touch-manipulation"
                style={{ perspective: '700px' }}
                aria-label={card.isFlipped || card.isMatched ? card.name : 'Carta oculta'}
              >
                <div
                  className="relative w-full h-full"
                  style={{
                    transformStyle: 'preserve-3d',
                    transition: 'transform 0.38s cubic-bezier(.4,0,.2,1)',
                    transform:
                      card.isFlipped || card.isMatched
                        ? 'rotateY(180deg)'
                        : 'rotateY(0)',
                  }}
                >
                  {/* Back */}
                  <div
                    className="absolute inset-0 rounded-xl flex items-center justify-center shadow-md"
                    style={{
                      backfaceVisibility: 'hidden',
                      background: 'linear-gradient(135deg,#7c3aed,#4f46e5)',
                    }}
                  >
                    <span style={{ fontSize: '1.5rem' }}>🌿</span>
                  </div>

                  {/* Front — only render when card has a character loaded */}
                  {card.characterId && (
                    <div
                      className="absolute inset-0 rounded-xl overflow-hidden shadow-md flex flex-col"
                      style={{
                        backfaceVisibility: 'hidden',
                        transform: 'rotateY(180deg)',
                        outline: card.isMatched ? '3px solid #22c55e' : 'none',
                        outlineOffset: 2,
                      }}
                    >
                      <div className="flex-1 relative bg-white">
                        <Image
                          src={`/characters/${card.characterId}.png`}
                          alt={card.name}
                          fill
                          className="object-contain p-1"
                          sizes="80px"
                        />
                      </div>
                      <div
                        className="text-center"
                        style={{
                          background: card.isMatched ? '#22c55e' : '#ea580c',
                          padding: '2px 0',
                        }}
                      >
                        <span
                          className="text-white font-bold"
                          style={{ fontSize: '0.58rem' }}
                        >
                          {card.name}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </button>
            ))}
          </div>

          <button
            onClick={init}
            className="mt-5 font-bold rounded-full shadow-md active:scale-95 transition-transform"
            style={{
              background: '#ea580c',
              color: '#fff',
              padding: '0.65rem 2rem',
              fontSize: '0.95rem',
            }}
          >
            Nueva partida
          </button>
        </div>
      )}

      {/* ── History View ── */}
      {view === 'history' && (
        <div className="flex flex-col flex-1 px-4 pb-6 gap-3">
          <div className="flex items-center justify-between mt-1 mb-1">
            <span className="font-black text-base" style={{ color: '#c2410c' }}>
              Últimas partidas
            </span>
            {history.length > 0 && (
              confirmClear ? (
                <div className="flex gap-2">
                  <button
                    onClick={clearHistory}
                    className="text-xs font-bold px-3 py-1 rounded-full"
                    style={{ background: '#ef4444', color: 'white' }}
                  >
                    Confirmar
                  </button>
                  <button
                    onClick={() => setConfirmClear(false)}
                    className="text-xs font-bold px-3 py-1 rounded-full"
                    style={{ background: '#e5e7eb', color: '#374151' }}
                  >
                    Cancelar
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setConfirmClear(true)}
                  className="text-xs font-semibold px-3 py-1 rounded-full"
                  style={{ background: 'rgba(239,68,68,0.12)', color: '#dc2626' }}
                >
                  Limpiar historial
                </button>
              )
            )}
          </div>

          {history.length === 0 ? (
            <div
              className="flex-1 flex flex-col items-center justify-center gap-3"
              style={{ color: '#9a3412', opacity: 0.6 }}
            >
              <span style={{ fontSize: '3rem' }}>🎴</span>
              <span className="font-semibold text-sm">
                Aún no hay partidas jugadas
              </span>
            </div>
          ) : (
            <div className="flex flex-col gap-2 overflow-y-auto">
              {history.map((r, i) => {
                const s = stars(r.score)
                return (
                  <div
                    key={r.id}
                    className="flex items-center gap-3 rounded-2xl px-4 py-3"
                    style={{ background: 'rgba(255,255,255,0.7)' }}
                  >
                    {/* Rank */}
                    <div
                      className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-black shrink-0"
                      style={{
                        background: i === 0 ? '#fbbf24' : i === 1 ? '#d1d5db' : i === 2 ? '#b45309' : '#f3f4f6',
                        color: i < 3 ? 'white' : '#6b7280',
                      }}
                    >
                      {i + 1}
                    </div>

                    {/* Stars + score */}
                    <div className="flex flex-col flex-1 min-w-0">
                      <div className="flex items-center gap-1">
                        <span style={{ fontSize: '0.85rem' }}>
                          {'⭐'.repeat(s)}{'☆'.repeat(3 - s)}
                        </span>
                        <span className="font-black text-sm" style={{ color: '#c2410c' }}>
                          {r.score} pts
                        </span>
                      </div>
                      <span className="text-xs" style={{ color: '#9a3412' }}>
                        {r.moves} movs · {fmt(r.seconds)} · {fmtDate(r.date)}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* ── Win Modal ── */}
      {won && (
        <div
          className="fixed inset-0 flex items-center justify-center z-50 p-5"
          style={{ background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(4px)' }}
        >
          <div
            className="rounded-3xl p-7 text-center w-full max-w-xs shadow-2xl"
            style={{ background: '#fff' }}
          >
            <div style={{ fontSize: '3.5rem', lineHeight: 1 }}>🎉</div>
            <h2
              className="font-black mt-3 mb-1"
              style={{ fontSize: '1.6rem', color: '#c2410c' }}
            >
              ¡Ganaste!
            </h2>

            {/* Stars */}
            <div className="text-4xl my-2">
              {'⭐'.repeat(winStars)}{'☆'.repeat(3 - winStars)}
            </div>

            {/* Score */}
            <div
              className="text-3xl font-black my-1"
              style={{ color: '#ea580c' }}
            >
              {winScore} puntos
            </div>

            {/* Stats */}
            <div
              className="flex justify-center gap-6 mt-2 mb-5 text-sm"
              style={{ color: '#9a3412' }}
            >
              <span>🎯 {moves} movs</span>
              <span>⏱ {fmt(seconds)}</span>
            </div>

            <button
              onClick={() => { init(); setView('game') }}
              className="w-full font-black rounded-2xl shadow-md active:scale-95 transition-transform"
              style={{
                background: 'linear-gradient(135deg,#f97316,#dc2626)',
                color: 'white',
                padding: '0.85rem',
                fontSize: '1.05rem',
              }}
            >
              Jugar de nuevo 🦊
            </button>

            <button
              onClick={() => setView('history')}
              className="w-full mt-2 font-semibold rounded-2xl active:scale-95 transition-transform"
              style={{
                background: 'rgba(234,88,12,0.1)',
                color: '#ea580c',
                padding: '0.7rem',
                fontSize: '0.9rem',
              }}
            >
              Ver historial 🏆
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
