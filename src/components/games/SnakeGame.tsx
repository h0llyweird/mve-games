import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, Play, RefreshCw, Trophy, Clock, Zap } from 'lucide-react';

import { advance, east, initialBody, placeFood, size as GRID_SIZE, type Point } from './snakeRules';

interface SnakeGameProps {
  onBack: () => void;
  playAudio: (type: 'click' | 'flip' | 'success' | 'error' | 'levelUp' | 'victory' | 'move') => void;
  updateXp: (amount: number) => void;
  recordGamePlayed: (gameType: 'snake', score: number) => void;
}

const keys: Record<string, Point> = {
  ArrowUp: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 }, ArrowRight: east
};
const controls: Record<string, string> = { w: 'ArrowUp', s: 'ArrowDown', a: 'ArrowLeft', d: 'ArrowRight' };

export default function SnakeGame({ onBack, playAudio, updateXp, recordGamePlayed }: SnakeGameProps) {
  const [snake, setSnake] = useState(initialBody);
  const [food, setFood] = useState<Point | null>({ x: 5, y: 5 });
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(() => Number(localStorage.getItem('snake_highscore')) || 0);
  const [phase, setPhase] = useState<'ready' | 'playing' | 'paused' | 'over'>('ready');
  const [gameTime, setGameTime] = useState(0);
  const [moves, setMoves] = useState(0);
  const direction = useRef(east);
  const turns = useRef<Point[]>([]);
  const touch = useRef<Point | null>(null);
  const isPlaying = phase === 'playing';
  const isGameOver = phase === 'over';
  const speed = Math.max(65, 150 - Math.floor(score / 50) * 10);

  function startGame() {
    playAudio('click');
    direction.current = east;
    turns.current = [];
    setSnake(initialBody);
    setFood(placeFood(initialBody));
    setScore(0);
    setMoves(0);
    setGameTime(0);
    setPhase('playing');
  }

  function steer(next: Point) {
    const queue = turns.current;
    const last = queue[queue.length - 1] || direction.current;
    if (queue.length < 2 && last.x * next.x + last.y * next.y === 0) queue.push(next);
  }

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => setGameTime(t => t + 1), 1000);
    const pause = () => { if (document.hidden) setPhase('paused'); };
    document.addEventListener('visibilitychange', pause);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', pause);
    };
  }, [isPlaying]);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setTimeout(() => {
      direction.current = turns.current.shift() || direction.current;
      const next = advance(snake, direction.current, food);
      const points = score + (next.ate ? (moves < 16 ? 20 : 10) : 0);
      const pellet = next.ate ? placeFood(next.body) : food;
      setSnake(next.body);
      setScore(points);
      setMoves(next.ate ? 0 : moves + 1);
      setFood(pellet);
      if (next.crashed || !pellet) {
        setPhase('over');
        if (points > highScore) {
          setHighScore(points);
          localStorage.setItem('snake_highscore', String(points));
        }
        recordGamePlayed('snake', points);
        updateXp(Math.floor(points / 10));
        playAudio(next.crashed ? 'error' : 'victory');
      } else if (next.ate) playAudio('success');
    }, speed);
    return () => clearTimeout(timer);
  }, [isPlaying, snake, food, speed, score, moves, highScore]);

  useEffect(() => {
    const handle = (event: KeyboardEvent) => {
      if (phase !== 'playing' && phase !== 'paused') return;
      if (event.code === 'Space' && !(event.target instanceof HTMLButtonElement)) {
        event.preventDefault();
        if (!event.repeat) setPhase(phase === 'paused' ? 'playing' : 'paused');
      }
      const next = keys[controls[event.key.toLowerCase()] || event.key];
      if (next && isPlaying) { event.preventDefault(); steer(next); }
    };
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, [phase, isPlaying]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <button 
            aria-label="Back to arcade" onClick={onBack}
            className="p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          
          <h1 className="text-2xl font-black text-white uppercase tracking-wider">Snake Rush</h1>
          
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/5 border border-white/10">
            <Trophy className="w-4 h-4 text-amber-400" />
            <span className="text-sm font-bold text-white">{highScore}</span>
          </div>
        </div>

        {/* Stats */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-500/30">
              <Zap className="w-4 h-4 text-emerald-400" />
              <span className="text-lg font-black text-emerald-400">{score}</span>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 border border-white/10">
              <Clock className="w-4 h-4 text-slate-400" />
              <span className="text-sm font-mono text-slate-300">{formatTime(gameTime)}</span>
            </div>
          </div>
          
          <div className="flex gap-2">
            <button
              onClick={() => isPlaying ? setPhase('paused') : phase === 'paused' ? setPhase('playing') : startGame()}
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-black font-bold flex items-center gap-2"
            >
              <Play className="w-4 h-4" />
              {isPlaying ? 'Pause' : phase === 'paused' ? 'Resume' : 'Start'}
            </button>
          </div>
        </div>

        {/* Game Board */}
        <div className="relative bg-black/40 rounded-2xl border border-white/10 p-4 mb-4">
          <div 
            className="snake-arena relative mx-auto rounded-xl overflow-hidden"
            onPointerDown={e => {
              if (!isPlaying) return;
              touch.current = { x: e.clientX, y: e.clientY };
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerCancel={() => { touch.current = null; }}
            onPointerUp={e => {
              const start = touch.current;
              touch.current = null;
              if (!start || !isPlaying) return;
              const dx = e.clientX - start.x, dy = e.clientY - start.y;
              if (Math.max(Math.abs(dx), Math.abs(dy)) >= 10)
                steer(Math.abs(dx) > Math.abs(dy) ? { x: Math.sign(dx), y: 0 } : { x: 0, y: Math.sign(dy) });
            }}
          >
            {/* Food */}
            {food && (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="absolute w-[5%] h-[5%] rounded-full border-2 border-black/40"
                style={{
                  background: moves < 16 ? '#ffd166' : '#ff7689',
                  left: `${(food.x / GRID_SIZE) * 100}%`,
                  top: `${(food.y / GRID_SIZE) * 100}%`,
                  padding: '1px'
                }}
              />
            )}

            {/* Snake */}
            {snake.map((seg, idx) => (
              <div
                key={idx}
                className="absolute w-[5%] h-[5%]"
                style={{
                  left: `${(seg.x / GRID_SIZE) * 100}%`,
                  top: `${(seg.y / GRID_SIZE) * 100}%`,
                  padding: '1px'
                }}
              >
                <div 
                  className={`w-full h-full rounded-sm ${idx === 0 ? 'bg-emerald-400 shadow-lg shadow-emerald-400/50' : 'bg-emerald-600'}`}
                />
              </div>
            ))}

            {/* Game Over Overlay */}
            {isGameOver && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="absolute inset-0 bg-black/80 flex items-center justify-center"
              >
                <div className="text-center">
                  <h2 className="text-3xl font-black text-red-500 mb-2">{food ? 'GAME OVER' : 'BOARD CLEARED'}</h2>
                  <p className="text-white mb-4">Score: <span className="text-emerald-400 font-bold">{score}</span></p>
                  <button
                    onClick={phase === 'paused' ? () => setPhase('playing') : startGame}
                    className="px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-black font-bold flex items-center gap-2 mx-auto"
                  >
                    <RefreshCw className="w-4 h-4" />
                    Play Again
                  </button>
                </div>
              </motion.div>
            )}

            {/* Start Overlay */}
            {!isPlaying && !isGameOver && (
              <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                <div className="text-center">
                  <p className="text-slate-400 mb-4">{phase === 'paused' ? 'Paused' : 'Collect the glowing pellets'}</p>
                  <button
                    onClick={phase === 'paused' ? () => setPhase('playing') : startGame}
                    className="px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-black font-bold flex items-center gap-2 mx-auto"
                  >
                    <Play className="w-4 h-4" />
                    {phase === 'paused' ? 'Resume game' : 'Start game'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Instructions */}
        <div className="text-center text-slate-500 text-sm">
          <p>Swipe or use arrow keys / WASD to turn. Space pauses.</p>
          <p>Gold pellets score 20 points. After 16 moves they turn pink and score 10.</p>
        </div>
      </div>
    </div>
  );
}
