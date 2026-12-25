import { useMemo, useState } from 'react'
import { Chess } from 'chess.js'
import { RotateCcw, Undo2, Crown, CircleHelp, Github, Sparkles, Volume2, VolumeX } from 'lucide-react'

const glyphs = {
  w: { k: '♔', q: '♕', r: '♖', b: '♗', n: '♘', p: '♙' },
  b: { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' },
}
const files = 'abcdefgh'

function App() {
  const [game, setGame] = useState(() => new Chess())
  const [selected, setSelected] = useState(null)
  const [legalMoves, setLegalMoves] = useState([])
  const [history, setHistory] = useState([])
  const [promotion, setPromotion] = useState(null)
  const [flipped, setFlipped] = useState(false)
  const [sound, setSound] = useState(true)
  const [notice, setNotice] = useState('Select a piece to see its legal moves.')

  const turn = game.turn()
  const board = game.board()
  const lastMove = game.history({ verbose: true }).at(-1)
  const checkedKing = useMemo(() => {
    if (!game.isCheck()) return null
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const p = board[r][c]
      if (p?.type === 'k' && p.color === turn) return `${files[c]}${8-r}`
    }
    return null
  }, [game, board, turn])

  const status = game.isCheckmate() ? `Checkmate — ${turn === 'w' ? 'Black' : 'White'} wins!`
    : game.isStalemate() ? 'Draw by stalemate.'
    : game.isThreefoldRepetition() ? 'Draw by threefold repetition.'
    : game.isInsufficientMaterial() ? 'Draw — insufficient material.'
    : game.isDraw() ? 'The game is drawn.'
    : game.isCheck() ? `${turn === 'w' ? 'White' : 'Black'} is in check.`
    : `${turn === 'w' ? 'White' : 'Black'} to move`

  function playMove(from, to, promotionPiece = 'q') {
    try {
      const move = game.move({ from, to, promotion: promotionPiece })
      if (!move) return false
      setHistory(h => [...h, move])
      setSelected(null); setLegalMoves([]); setPromotion(null)
      setNotice(move.san + (game.isCheckmate() ? ' — checkmate!' : game.isCheck() ? ' — check!' : ''))
      return true
    } catch { return false }
  }

  function chooseSquare(square) {
    if (game.isGameOver() || promotion) return
    const piece = game.get(square)
    if (selected) {
      if (square === selected) { setSelected(null); setLegalMoves([]); return }
      const candidate = legalMoves.find(m => m.to === square)
      if (candidate) {
        if (candidate.flags.includes('p')) {
          setPromotion({ from: selected, to: square, color: turn })
        } else playMove(selected, square)
        return
      }
      if (piece?.color === turn) {
        setSelected(square)
        setLegalMoves(game.moves({ square, verbose: true }))
      } else { setSelected(null); setLegalMoves([]) }
      return
    }
    if (piece?.color === turn) {
      setSelected(square)
      setLegalMoves(game.moves({ square, verbose: true }))
    }
  }

  function undo() {
    if (promotion) setPromotion(null)
    const move = game.undo()
    if (move) {
      setHistory(h => h.slice(0, -1))
      setSelected(null); setLegalMoves([])
      setNotice('Last move undone.')
    }
  }
  function restart() {
    setGame(new Chess()); setHistory([]); setSelected(null); setLegalMoves([])
    setPromotion(null); setNotice('New game started. White moves first.')
  }
  function squareName(row, col) { return `${files[col]}${8-row}` }
  const displayRows = flipped ? [...Array(8).keys()].reverse() : [...Array(8).keys()]
  const displayCols = flipped ? [...Array(8).keys()].reverse() : [...Array(8).keys()]

  const captured = useMemo(() => {
    const initial = { w: [], b: [] }
    const start = { p: 8, r: 2, n: 2, b: 2, q: 1, k: 1 }
    const counts = { w: { ...start }, b: { ...start } }
    for (const m of game.history({ verbose: true })) {
      if (m.captured) counts[m.color === 'w' ? 'b' : 'w'][m.captured]--
      if (m.promotion) counts[m.color][m.promotion]++
    }
    for (const color of ['w','b']) {
      for (const type of ['q','r','b','n','p']) {
        const missing = Math.max(0, start[type] - counts[color][type])
        for (let i=0;i<missing;i++) initial[color].push(type)
      }
    }
    return initial
  }, [game])

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="Checkmate home"><span className="brand-mark">♞</span><span>checkmate<span className="brand-dot">.</span></span></a>
        <div className="top-actions"><span className="live-pill"><i /> LOCAL TWO-PLAYER</span><button className="icon-btn" onClick={() => setSound(s => !s)} title={sound ? 'Mute sound' : 'Enable sound'}>{sound ? <Volume2 size={18}/> : <VolumeX size={18}/>}</button></div>
      </header>

      <section className="hero">
        <div><div className="eyebrow"><Sparkles size={14}/> THE CLASSIC, REIMAGINED</div><h1>Make your <em>move.</em></h1><p>A thoughtful game of strategy, right here in your browser.</p></div>
        <div className="hero-stat"><span>GAME MODE</span><strong>♟ &nbsp;Pass & Play</strong></div>
      </section>

      <section className="game-layout">
        <div className="board-column">
          <div className="player-strip">
            <div className="player-avatar black-avatar">♚</div><div className="player-info"><strong>Black</strong><span>{turn === 'b' && !game.isGameOver() ? 'Thinking…' : 'Player 2'}</span></div>
            <span className={`turn-indicator ${turn === 'b' && !game.isGameOver() ? 'active' : ''}`}>{turn === 'b' && !game.isGameOver() ? 'YOUR TURN' : 'WAITING'}</span>
          </div>
          <div className="board-frame">
            <div className="chessboard" role="grid" aria-label="Chess board">
              {displayRows.map((r, ri) => displayCols.map((c, ci) => {
                const sq = squareName(r,c), piece = board[r][c]
                const isLight = (r+c)%2 === 0
                const move = legalMoves.find(m => m.to === sq)
                const isCapture = move && (piece || move.flags.includes('e'))
                const isLast = lastMove && (lastMove.from === sq || lastMove.to === sq)
                const isCheck = checkedKing === sq
                return <button key={sq} role="gridcell" aria-label={`${sq}${piece ? ` ${piece.color === 'w' ? 'white' : 'black'} ${piece.type}` : ''}`} className={`square ${isLight ? 'light' : 'dark'} ${selected===sq?'selected':''} ${isLast?'last-move':''} ${isCheck?'in-check':''}`} onClick={() => chooseSquare(sq)}>
                  {ci===0 && <span className="coord rank">{8-r}</span>}
                  {ri===7 && <span className="coord file">{files[c]}</span>}
                  {piece && <span className={`piece ${piece.color==='w'?'white-piece':'black-piece'}`}>{glyphs[piece.color][piece.type]}</span>}
                  {move && <span className={isCapture?'capture-ring':'move-dot'} />}
                </button>
              })) }
            </div>
          </div>
          <div className="player-strip bottom-player">
            <div className="player-avatar white-avatar">♔</div><div className="player-info"><strong>White</strong><span>{turn === 'w' && !game.isGameOver() ? 'Thinking…' : 'Player 1'}</span></div>
            <span className={`turn-indicator ${turn === 'w' && !game.isGameOver() ? 'active' : ''}`}>{turn === 'w' && !game.isGameOver() ? 'YOUR TURN' : 'WAITING'}</span>
          </div>
          <div className="board-controls"><button onClick={() => setFlipped(f=>!f)}>⇅ &nbsp;Flip board</button><span>Drag-free • tap a piece, then a square</span></div>
        </div>

        <aside className="sidebar">
          <div className="panel status-panel">
            <div className="panel-heading"><span>GAME STATUS</span><span className="status-dot"/></div>
            <div className="status-main"><div className="status-icon">{game.isCheckmate()?'♛':game.isCheck()?'!':'♟'}</div><div><h2>{status}</h2><p>{game.isGameOver() ? 'Start a new game to play again.' : game.isCheck() ? 'Your king is under attack. Find a safe move.' : 'The board is yours. Plan your next move.'}</p></div></div>
            <div className="notice">{notice}</div>
            <div className="action-row"><button className="primary-btn" onClick={restart}><RotateCcw size={16}/> New game</button><button className="secondary-btn" onClick={undo} disabled={!history.length}><Undo2 size={16}/> Undo</button></div>
          </div>

          <div className="panel history-panel">
            <div className="panel-heading"><span>MOVE HISTORY</span><span className="move-count">{history.length} MOVES</span></div>
            {history.length ? <div className="move-list"><div className="move-head"><span>#</span><span>WHITE</span><span>BLACK</span></div>{Array.from({length:Math.ceil(history.length/2)},(_,i)=><div className="move-row" key={i}><span>{i+1}.</span><strong>{history[i*2]?.san || '—'}</strong><strong>{history[i*2+1]?.san || '—'}</strong></div>)}</div> : <div className="empty-history"><div className="empty-icon">♘</div><strong>No moves yet</strong><span>Your match will appear here.</span></div>}
          </div>

          <div className="panel captured-panel">
            <div className="panel-heading"><span>CAPTURED PIECES</span></div>
            <div className="captured-line"><span>White lost</span><div>{captured.w.length ? captured.w.map((p,i)=><span key={i} className="captured-piece">{glyphs.w[p]}</span>) : <span className="none">—</span>}</div></div>
            <div className="captured-line"><span>Black lost</span><div>{captured.b.length ? captured.b.map((p,i)=><span key={i} className="captured-piece dark-captured">{glyphs.b[p]}</span>) : <span className="none">—</span>}</div></div>
          </div>
          <div className="tip"><CircleHelp size={17}/><p><strong>Quick tip</strong><br/>Select any piece to reveal its legal moves. Castling, en passant and promotion are supported.</p></div>
        </aside>
      </section>
      <footer><span>© 2026 CHECKMATE STUDIO</span><span>BUILT FOR THE LOVE OF THE GAME</span></footer>

      {promotion && <div className="modal-backdrop"><div className="promotion-modal"><div className="eyebrow">PAWN PROMOTION</div><h2>Choose your piece</h2><p>Your pawn has reached the final rank.</p><div className="promotion-options">{['q','r','b','n'].map(type=><button key={type} onClick={()=>playMove(promotion.from,promotion.to,type)}><span className={promotion.color==='w'?'white-piece':'black-piece'}>{glyphs[promotion.color][type]}</span><small>{({q:'Queen',r:'Rook',b:'Bishop',n:'Knight'})[type]}</small></button>)}</div></div></div>}
    </main>
  )
}

export default App
