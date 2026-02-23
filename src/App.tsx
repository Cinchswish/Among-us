/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Stage, Layer, Rect, Circle, Group, Text } from 'react-konva';
import { motion, AnimatePresence } from 'motion/react';
import { Skull, Play, RotateCcw, XCircle, Map as MapIcon, CheckCircle2, Megaphone, MessageSquare } from 'lucide-react';
import { Role, GameStatus, Player, Task, Point } from './types';
import { SKELD_MAP, COLORS, MAP_WIDTH, MAP_HEIGHT } from './constants';

const PLAYER_SIZE = 20;
const VISION_RADIUS = 350;
const KILL_DISTANCE = 70;
const REPORT_DISTANCE = 150;
const TASK_DISTANCE = 60;
const BOT_SPEED = 1.2;
const PLAYER_SPEED = 2.5;
const KILL_COOLDOWN_TIME = 25000; // 25 seconds

export default function App() {
  const [gameStatus, setGameStatus] = useState<GameStatus>(GameStatus.Lobby);
  const [players, setPlayers] = useState<Player[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [playerRole, setPlayerRole] = useState<Role>(Role.Crewmate);
  const [winner, setWinner] = useState<string | null>(null);
  const [viewPos, setViewPos] = useState<Point>({ x: 0, y: 0 });
  const [killCooldown, setKillCooldown] = useState(0);
  const [showMap, setShowMap] = useState(false);
  const [votes, setVotes] = useState<{ [key: string]: string }>({});
  const [votedOut, setVotedOut] = useState<Player | null>(null);
  const [meetingTimer, setMeetingTimer] = useState(0);
  const [discussion, setDiscussion] = useState<{ sender: string; text: string; color: string }[]>([]);
  const [killStun, setKillStun] = useState(0);
  const [selectedVote, setSelectedVote] = useState<string | null>(null);
  const [isVoteConfirmed, setIsVoteConfirmed] = useState(false);
  const [playerInput, setPlayerInput] = useState('');

  const stageRef = useRef<any>(null);
  const requestRef = useRef<number>(null);
  const keysPressed = useRef<{ [key: string]: boolean }>({});

  const initGame = useCallback((role: Role) => {
    const initialPlayers: Player[] = [];
    const impostorIndex = role === Role.Impostor ? 0 : Math.floor(Math.random() * 9) + 1;

    const getSafeSpawn = () => {
      let x, y;
      do {
        x = SKELD_MAP.spawnPoint.x + (Math.random() - 0.5) * 600;
        y = SKELD_MAP.spawnPoint.y + (Math.random() - 0.5) * 600;
      } while (checkCollision(x, y));
      return { x, y };
    };

    for (let i = 0; i < 10; i++) {
      const spawn = getSafeSpawn();
      initialPlayers.push({
        id: `p${i}`,
        name: i === 0 ? '你 (You)' : `船员 ${i}`,
        role: i === impostorIndex ? Role.Impostor : Role.Crewmate,
        isBot: i !== 0,
        color: COLORS[i],
        x: spawn.x,
        y: spawn.y,
        isDead: false,
        killCooldown: 0,
        taskTimer: 0,
        memory: {
          seenPlayers: {},
          seenBodies: {},
        },
      });
    }

    // Randomly pick 10 tasks and ensure they are not inside walls
    const shuffledTasks = [...SKELD_MAP.tasks].sort(() => 0.5 - Math.random());
    const selectedTasks = shuffledTasks.slice(0, 10).map(task => {
      let tx = task.x;
      let ty = task.y;
      
      // Robust check: if inside wall, find nearest empty space
      let attempts = 0;
      while (checkCollision(tx, ty) && attempts < 30) {
        tx += (Math.random() - 0.5) * 80;
        ty += (Math.random() - 0.5) * 80;
        attempts++;
      }
      return { ...task, x: tx, y: ty, completed: false };
    });

    setPlayers(initialPlayers);
    setTasks(selectedTasks);
    setPlayerRole(initialPlayers[0].role);
    setGameStatus(GameStatus.Playing);
    setKillCooldown(0);
    setWinner(null);
    setVotes({});
    setVotedOut(null);
    setDiscussion([]);
    setKillStun(0);
    setSelectedVote(null);
    setIsVoteConfirmed(false);
  }, []);

  const handleKeyDown = (e: KeyboardEvent) => {
    keysPressed.current[e.key.toLowerCase()] = true;
  };

  const handleKeyUp = (e: KeyboardEvent) => {
    keysPressed.current[e.key.toLowerCase()] = false;
  };

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  const checkCollision = (x: number, y: number) => {
    for (const wall of SKELD_MAP.walls) {
      if (
        x + PLAYER_SIZE > wall.x &&
        x - PLAYER_SIZE < wall.x + wall.width &&
        y + PLAYER_SIZE > wall.y &&
        y - PLAYER_SIZE < wall.y + wall.height
      ) {
        return true;
      }
    }
    return false;
  };

  // Line of Sight Check
  const hasLOS = (p1: Point, p2: Point) => {
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    if (distance > VISION_RADIUS) return false;
    
    const steps = Math.ceil(distance / 10);
    for (let i = 1; i < steps; i++) {
      const checkX = p1.x + (dx * i) / steps;
      const checkY = p1.y + (dy * i) / steps;
      
      for (const wall of SKELD_MAP.walls) {
        if (
          checkX > wall.x &&
          checkX < wall.x + wall.width &&
          checkY > wall.y &&
          checkY < wall.y + wall.height
        ) {
          return false;
        }
      }
    }
    return true;
  };

  // Victory Condition Effect
  useEffect(() => {
    if (gameStatus !== GameStatus.Playing) return;

    const aliveCrew = players.filter(p => p.role === Role.Crewmate && !p.isDead).length;
    const aliveImpostors = players.filter(p => p.role === Role.Impostor && !p.isDead).length;
    const allTasksDone = tasks.length > 0 && tasks.every(t => t.completed);

    if (aliveImpostors === 0 || allTasksDone) {
      setTimeout(() => {
        setWinner('船员 (Crewmates)');
        setGameStatus(GameStatus.GameOver);
      }, 1000); // Small delay for better feel
    } else if (aliveImpostors >= aliveCrew) {
      setTimeout(() => {
        setWinner('伪装者 (Impostors)');
        setGameStatus(GameStatus.GameOver);
      }, 1000);
    }
  }, [players, tasks, gameStatus]);

  const updateGame = useCallback(() => {
    if (gameStatus !== GameStatus.Playing) return;

    let bodyFoundByBot = false;
    let botCompletedTask = false;

    setPlayers(prevPlayers => {
      const newPlayers = [...prevPlayers];
      const player = newPlayers[0];

      // Player movement
      if (player.isDead) {
        let dx = 0, dy = 0;
        if (keysPressed.current['w'] || keysPressed.current['arrowup']) dy -= PLAYER_SPEED;
        if (keysPressed.current['s'] || keysPressed.current['arrowdown']) dy += PLAYER_SPEED;
        if (keysPressed.current['a'] || keysPressed.current['arrowleft']) dx -= PLAYER_SPEED;
        if (keysPressed.current['d'] || keysPressed.current['arrowright']) dx += PLAYER_SPEED;
        player.x += dx;
        player.y += dy;
      } else if (killStun <= 0) {
        let dx = 0, dy = 0;
        if (keysPressed.current['w'] || keysPressed.current['arrowup']) dy -= PLAYER_SPEED;
        if (keysPressed.current['s'] || keysPressed.current['arrowdown']) dy += PLAYER_SPEED;
        if (keysPressed.current['a'] || keysPressed.current['arrowleft']) dx -= PLAYER_SPEED;
        if (keysPressed.current['d'] || keysPressed.current['arrowright']) dx += PLAYER_SPEED;

        if (!checkCollision(player.x + dx, player.y)) player.x += dx;
        if (!checkCollision(player.x, player.y + dy)) player.y += dy;
      }

      // Bot movement & Logic
      for (let i = 1; i < newPlayers.length; i++) {
        const bot = newPlayers[i];
        if (bot.isDead) continue;

        // Bot LOS check for bodies (Crewmates report, Impostors might self-report)
        for (let j = 0; j < newPlayers.length; j++) {
          const target = newPlayers[j];
          if (target.isDead) {
            const d = Math.sqrt((bot.x - target.x) ** 2 + (bot.y - target.y) ** 2);
            if (d < REPORT_DISTANCE && hasLOS(bot, target)) {
              // Bots report bodies they see
              bodyFoundByBot = true;
              if (bot.memory) bot.memory.seenBodies[target.id] = true;
            }
          } else if (target.id !== bot.id) {
            // Memory: track seen players
            if (hasLOS(bot, target)) {
              if (bot.memory) {
                bot.memory.seenPlayers[target.id] = { x: target.x, y: target.y, time: Date.now() };
              }
            }
          }
        }

        if (bot.role === Role.Impostor) {
          bot.killCooldown = Math.max(0, (bot.killCooldown || 0) - 16);
          let nearestCrew: Player | null = null;
          let minDist = Infinity;
          let witnesses = 0;

          // Check for witnesses before killing
          for (let j = 0; j < newPlayers.length; j++) {
            const other = newPlayers[j];
            if (other.id === bot.id || other.isDead) continue;
            const d = Math.sqrt((bot.x - other.x) ** 2 + (bot.y - other.y) ** 2);
            if (d < VISION_RADIUS && hasLOS(other, bot)) {
              witnesses++;
            }
          }

          for (let j = 0; j < newPlayers.length; j++) {
            if (i === j) continue;
            const target = newPlayers[j];
            if (target.role === Role.Crewmate && !target.isDead) {
              const d = Math.sqrt((bot.x - target.x) ** 2 + (bot.y - target.y) ** 2);
              if (d < minDist) {
                minDist = d;
                nearestCrew = target;
              }
            }
          }

          if (nearestCrew) {
            const angle = Math.atan2(nearestCrew.y - bot.y, nearestCrew.x - bot.x);
            const dx = Math.cos(angle) * BOT_SPEED;
            const dy = Math.sin(angle) * BOT_SPEED;
            
            // Smarter movement: only approach if not being watched or if close enough to kill
            if (witnesses === 0 || minDist < KILL_DISTANCE) {
              if (!checkCollision(bot.x + dx, bot.y)) bot.x += dx;
              if (!checkCollision(bot.x, bot.y + dy)) bot.y += dy;
            } else {
              // Fake doing tasks if being watched
              if (!bot.targetX) {
                const randomTask = tasks[Math.floor(Math.random() * tasks.length)];
                bot.targetX = randomTask.x;
                bot.targetY = randomTask.y;
              }
            }

            if (minDist < KILL_DISTANCE && bot.killCooldown <= 0 && witnesses === 0) {
              nearestCrew.isDead = true;
              bot.x = nearestCrew.x;
              bot.y = nearestCrew.y;
              bot.killCooldown = KILL_COOLDOWN_TIME;
              bot.taskTimer = 1000; // Bot stun after kill
              
              // Occasionally vent after kill
              if (Math.random() > 0.5) {
                const nearestVent = SKELD_MAP.vents.find(v => Math.sqrt((bot.x - v.x) ** 2 + (bot.y - v.y) ** 2) < 100);
                if (nearestVent) {
                  const nextVentId = nearestVent.connections[Math.floor(Math.random() * nearestVent.connections.length)];
                  const nextVent = SKELD_MAP.vents.find(v => v.id === nextVentId);
                  if (nextVent) {
                    bot.x = nextVent.x;
                    bot.y = nextVent.y;
                  }
                }
              }
            }
          }
        } else {
          // Bot task logic
          if (bot.taskTimer && bot.taskTimer > 0) {
            bot.taskTimer -= 16;
            if (bot.taskTimer <= 0) {
              // Bot "completes" a task (shared progress)
              botCompletedTask = true;
              bot.targetX = undefined;
              bot.targetY = undefined;
              bot.taskTimer = 0;
            }
            continue; // Stay still while doing task or stunned
          }

          if (!bot.targetX || !bot.targetY || (Math.abs(bot.x - bot.targetX) < 10 && Math.abs(bot.y - bot.targetY) < 10)) {
            const incompleteTasks = tasks.filter(t => !t.completed);
            if (incompleteTasks.length > 0) {
              const randomTask = incompleteTasks[Math.floor(Math.random() * incompleteTasks.length)];
              bot.targetX = randomTask.x + (Math.random() - 0.5) * 20;
              bot.targetY = randomTask.y + (Math.random() - 0.5) * 20;
            } else {
              bot.targetX = Math.random() * MAP_WIDTH;
              bot.targetY = Math.random() * MAP_HEIGHT;
            }
          }

          const distToTarget = Math.sqrt((bot.x - bot.targetX) ** 2 + (bot.y - bot.targetY) ** 2);
          if (distToTarget < 20) {
            if (!bot.taskTimer) {
              bot.taskTimer = 3000 + Math.random() * 3000; // 3-6 seconds to "do" task
            }
            bot.taskTimer -= 16;
            if (bot.taskTimer <= 0) {
              // Bot "completes" a task (shared progress)
              botCompletedTask = true;
              bot.targetX = undefined;
              bot.targetY = undefined;
              bot.taskTimer = 0;
            }
          } else {
            const angle = Math.atan2(bot.targetY - bot.y, bot.targetX - bot.x);
            const dx = Math.cos(angle) * BOT_SPEED;
            const dy = Math.sin(angle) * BOT_SPEED;
            
            if (checkCollision(bot.x + dx, bot.y + dy)) {
              bot.targetX = Math.random() * MAP_WIDTH;
              bot.targetY = Math.random() * MAP_HEIGHT;
            } else {
              bot.x += dx;
              bot.y += dy;
            }
          }
        }
      }

      const aliveCrew = newPlayers.filter(p => p.role === Role.Crewmate && !p.isDead).length;
      const aliveImpostors = newPlayers.filter(p => p.role === Role.Impostor && !p.isDead).length;

      setViewPos({ x: player.x, y: player.y });
      return newPlayers;
    });

    if (botCompletedTask) {
      setTasks(prev => {
        const available = prev.filter(t => !t.completed);
        if (available.length > 0) {
          const target = available[0];
          return prev.map(t => t.id === target.id ? { ...t, completed: true } : t);
        }
        return prev;
      });
    }

    if (bodyFoundByBot) {
      startMeeting();
    }

    setKillCooldown(prev => Math.max(0, prev - 16));
    setKillStun(prev => Math.max(0, prev - 16));
    requestRef.current = requestAnimationFrame(updateGame);
  }, [gameStatus, tasks, killStun]);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(updateGame);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [updateGame]);

  const handleKill = () => {
    if (playerRole !== Role.Impostor || killCooldown > 0 || players[0].isDead || killStun > 0) return;

    let didKill = false;
    setPlayers(prev => {
      const newPlayers = [...prev];
      const player = newPlayers[0];
      let targetIndex = -1;
      let minDist = KILL_DISTANCE;

      for (let i = 1; i < newPlayers.length; i++) {
        const bot = newPlayers[i];
        if (bot.role === Role.Crewmate && !bot.isDead) {
          const d = Math.sqrt((player.x - bot.x) ** 2 + (player.y - bot.y) ** 2);
          if (d < minDist) {
            minDist = d;
            targetIndex = i;
          }
        }
      }

      if (targetIndex !== -1) {
        newPlayers[targetIndex].isDead = true;
        player.x = newPlayers[targetIndex].x;
        player.y = newPlayers[targetIndex].y;
        didKill = true;
      }
      return newPlayers;
    });

    if (didKill) {
      setKillCooldown(KILL_COOLDOWN_TIME);
      setKillStun(800);
    }
  };

  const handleTask = () => {
    if (playerRole !== Role.Crewmate || players[0].isDead) return;

    setTasks(prev => {
      const newTasks = [...prev];
      const player = players[0];
      let taskCompleted = false;
      for (const task of newTasks) {
        if (!task.completed) {
          const d = Math.sqrt((player.x - task.x) ** 2 + (player.y - task.y) ** 2);
          // Increased interaction distance slightly to avoid wall issues
          if (d < TASK_DISTANCE + 10) {
            task.completed = true;
            taskCompleted = true;
            break;
          }
        }
      }

      if (taskCompleted) {
        const allDone = newTasks.every(t => t.completed);
        if (allDone) {
          setWinner('船员 (Crewmates)');
          setGameStatus(GameStatus.GameOver);
        }
      }
      return newTasks;
    });
  };

  const handleVent = () => {
    if (playerRole !== Role.Impostor || players[0].isDead) return;

    const player = players[0];
    const nearestVent = SKELD_MAP.vents.find(v => Math.sqrt((player.x - v.x) ** 2 + (player.y - v.y) ** 2) < 50);

    if (nearestVent) {
      const nextVentId = nearestVent.connections[Math.floor(Math.random() * nearestVent.connections.length)];
      const nextVent = SKELD_MAP.vents.find(v => v.id === nextVentId);
      if (nextVent) {
        setPlayers(prev => {
          const newPlayers = [...prev];
          newPlayers[0].x = nextVent.x;
          newPlayers[0].y = nextVent.y;
          return newPlayers;
        });
      }
    }
  };
  const handleReport = () => {
    const player = players[0];
    let bodyToReport = false;

    for (let i = 1; i < players.length; i++) {
      const p = players[i];
      if (p.isDead) {
        const d = Math.sqrt((player.x - p.x) ** 2 + (player.y - p.y) ** 2);
        if (d < REPORT_DISTANCE) {
          bodyToReport = true;
          break;
        }
      }
    }

    if (bodyToReport) {
      startMeeting();
    }
  };

  const startMeeting = () => {
    setGameStatus(GameStatus.Meeting);
    setMeetingTimer(25);
    setVotes({});
    setVotedOut(null);
    setSelectedVote(null);
    setIsVoteConfirmed(false);
    setDiscussion([{ sender: '系统', text: '发现尸体！开始紧急会议。', color: '#f97316' }]);
    
    // Teleport everyone to cafeteria for meeting
    setPlayers(prev => prev.map(p => ({
      ...p,
      x: SKELD_MAP.spawnPoint.x + (Math.random() - 0.5) * 300,
      y: SKELD_MAP.spawnPoint.y + (Math.random() - 0.5) * 300,
      taskTimer: 0,
    })));
  };

  const handleVote = (targetId: string) => {
    if (isVoteConfirmed) return;
    setSelectedVote(targetId);
  };

  const confirmVote = () => {
    if (!selectedVote || isVoteConfirmed) return;
    setVotes(prev => ({ ...prev, p0: selectedVote }));
    setIsVoteConfirmed(true);
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!playerInput.trim()) return;
    setDiscussion(prev => [...prev, { sender: '你', text: playerInput, color: '#fff' }]);
    setPlayerInput('');
  };

  useEffect(() => {
    if (gameStatus === GameStatus.Meeting && meetingTimer > 0) {
      const timer = setTimeout(() => {
        setMeetingTimer(meetingTimer - 1);
        
        // Random bot discussion
        if (meetingTimer % 4 === 0 && meetingTimer > 5) {
          const aliveBots = players.filter(p => p.isBot && !p.isDead);
          if (aliveBots.length > 0) {
            const bot = aliveBots[Math.floor(Math.random() * aliveBots.length)];
            const alivePlayers = players.filter(p => !p.isDead && p.id !== bot.id); // Don't suspect self
            
            if (alivePlayers.length > 0) {
              let target = alivePlayers[Math.floor(Math.random() * alivePlayers.length)];
              let message = '';

              // Smarter discussion: use memory
              if (bot.memory && Object.keys(bot.memory.seenPlayers).length > 0) {
                const seenIds = Object.keys(bot.memory.seenPlayers);
                const randomSeenId = seenIds[Math.floor(Math.random() * seenIds.length)];
                const seenTarget = players.find(p => p.id === randomSeenId);
                
                if (seenTarget && !seenTarget.isDead) {
                  const messages = [
                    `我刚才在附近看到过 ${seenTarget.name}。`,
                    `${seenTarget.name} 刚才在做任务吗？`,
                    `我看到 ${seenTarget.name} 往那边走了。`,
                  ];
                  message = messages[Math.floor(Math.random() * messages.length)];
                }
              }

              if (!message) {
                const messages = [
                  `我觉得 ${target.name} 很可疑。`,
                  `${target.name} 刚才在哪里？`,
                  `我看到 ${target.name} 鬼鬼祟祟的。`,
                  `不是我，我刚才在做任务。`,
                  `大家投 ${target.name} 试试？`
                ];
                message = messages[Math.floor(Math.random() * messages.length)];
              }
              
              setDiscussion(prev => [...prev, {
                sender: bot.name,
                text: message,
                color: bot.color
              }]);
            }
          }
        }
      }, 1000);
      return () => clearTimeout(timer);
    } else if (gameStatus === GameStatus.Meeting && meetingTimer === 0) {
      // End meeting and count votes
      const finalVotes = { ...votes };
      players.forEach(p => {
        if (p.isBot && !p.isDead && !finalVotes[p.id]) {
          const alivePlayers = players.filter(ap => !ap.isDead && ap.id !== p.id); // Don't vote for self
          if (alivePlayers.length > 0) {
            const randomTarget = alivePlayers[Math.floor(Math.random() * alivePlayers.length)];
            finalVotes[p.id] = randomTarget.id;
          }
        }
      });

      const voteCounts: { [key: string]: number } = {};
      Object.values(finalVotes).forEach(id => {
        voteCounts[id] = (voteCounts[id] || 0) + 1;
      });

      let maxVotes = 0;
      let ejectedId = null;
      Object.entries(voteCounts).forEach(([id, count]) => {
        if (count > maxVotes) {
          maxVotes = count;
          ejectedId = id;
        }
      });

      if (ejectedId) {
        const ejectedPlayer = players.find(p => p.id === ejectedId);
        if (ejectedPlayer) {
          setVotedOut(ejectedPlayer);
          setPlayers(prev => prev.map(p => p.id === ejectedId ? { ...p, isDead: true } : p));
        }
      }

      setTimeout(() => {
        setGameStatus(GameStatus.Playing);
        setKillCooldown(KILL_COOLDOWN_TIME);
      }, 3000);
    }
  }, [gameStatus, meetingTimer, players, votes]);

  return (
    <div className="relative w-full h-screen bg-neutral-900 overflow-hidden font-sans text-white">
      {gameStatus === GameStatus.Playing && (
        <Stage width={window.innerWidth} height={window.innerHeight} ref={stageRef}>
          <Layer x={window.innerWidth / 2 - viewPos.x} y={window.innerHeight / 2 - viewPos.y}>
            {/* Floor */}
            <Rect x={0} y={0} width={MAP_WIDTH} height={MAP_HEIGHT} fill="#1a1a1a" />
            
            {/* Rooms */}
            {SKELD_MAP.rooms.map((room, i) => (
              <Group key={i}>
                <Rect x={room.rect.x} y={room.rect.y} width={room.rect.width} height={room.rect.height} fill="#242424" stroke="#333" strokeWidth={4} />
                <Text x={room.rect.x + 10} y={room.rect.y + 10} text={room.name} fill="#444" fontSize={16} fontStyle="bold" />
              </Group>
            ))}

            {/* Walls & Obstacles with Shadows */}
            {SKELD_MAP.walls.map((wall, i) => (
              <Group key={i}>
                {/* Wall Shadow */}
                <Rect x={wall.x + 5} y={wall.y + 5} width={wall.width} height={wall.height} fill="black" opacity={0.5} />
                {/* Wall Body */}
                <Rect x={wall.x} y={wall.y} width={wall.width} height={wall.height} fill="#3b3b3b" stroke="#555" strokeWidth={2} />
              </Group>
            ))}

            {/* Tasks */}
            {tasks.map((task, i) => (
              <Circle key={i} x={task.x} y={task.y} radius={12} fill={task.completed ? '#4ade80' : '#facc15'} opacity={0.9} stroke="black" strokeWidth={2} />
            ))}

            {/* Vents */}
            {SKELD_MAP.vents.map((vent, i) => (
              <Group key={i} x={vent.x} y={vent.y}>
                <Circle radius={20} fill="#333" stroke="#1a1a1a" strokeWidth={4} />
                <Rect x={-12} y={-12} width={24} height={24} fill="#222" stroke="#444" strokeWidth={2} cornerRadius={4} />
                <Rect x={-8} y={-4} width={16} height={2} fill="#444" />
                <Rect x={-8} y={0} width={16} height={2} fill="#444" />
                <Rect x={-8} y={4} width={16} height={2} fill="#444" />
              </Group>
            ))}

            {/* Players */}
            {players.map((p) => {
              const dist = Math.sqrt((p.x - players[0].x) ** 2 + (p.y - players[0].y) ** 2);
              const hasLineOfSight = hasLOS(players[0], p);
              const isVisible = hasLineOfSight || players[0].isDead;
              
              if (!isVisible && p.id !== players[0].id) return null;
              
              // Soft visibility transition
              let opacity = 1;
              if (!players[0].isDead && p.id !== players[0].id) {
                if (dist > VISION_RADIUS - 50) {
                  opacity = Math.max(0, 1 - (dist - (VISION_RADIUS - 50)) / 50);
                }
              }

              return (
                <Group key={p.id} x={p.x} y={p.y} opacity={opacity}>
                  {p.isDead ? (
                    <Group>
                      <Circle radius={PLAYER_SIZE} fill={p.color} opacity={0.4} stroke="#444" strokeWidth={2} />
                      <Text text="💀" x={-12} y={-12} fontSize={24} />
                    </Group>
                  ) : (
                    <Group>
                      {/* Among Us Character Design */}
                      {/* Backpack */}
                      <Rect x={-PLAYER_SIZE - 2} y={-12} width={8} height={20} fill={p.color} stroke="#000" strokeWidth={2} cornerRadius={3} />
                      {/* Body */}
                      <Rect x={-PLAYER_SIZE} y={-18} width={PLAYER_SIZE * 1.8} height={PLAYER_SIZE * 1.8} fill={p.color} stroke="#000" strokeWidth={2} cornerRadius={10} />
                      {/* Legs */}
                      <Rect x={-PLAYER_SIZE + 2} y={10} width={10} height={12} fill={p.color} stroke="#000" strokeWidth={2} cornerRadius={3} />
                      <Rect x={PLAYER_SIZE - 12} y={10} width={10} height={12} fill={p.color} stroke="#000" strokeWidth={2} cornerRadius={3} />
                      {/* Visor */}
                      <Rect x={2} y={-10} width={18} height={12} fill="#add8e6" stroke="#000" strokeWidth={2} cornerRadius={6} />
                      {/* Visor Shine */}
                      <Rect x={12} y={-8} width={5} height={3} fill="white" opacity={0.6} cornerRadius={2} />
                    </Group>
                  )}
                  <Text text={p.name} y={-45} align="center" width={100} x={-50} fill={p.role === Role.Impostor && playerRole === Role.Impostor ? '#ef4444' : '#fff'} fontSize={12} fontStyle="bold" />
                </Group>
              );
            })}
          </Layer>

          {/* Fog of War / Vignette */}
          {!players[0]?.isDead && (
            <Layer>
              <Rect width={window.innerWidth} height={window.innerHeight} fill="black" opacity={0.4} listening={false} />
            </Layer>
          )}
        </Stage>
      )}

      <AnimatePresence>
        {gameStatus === GameStatus.Lobby && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 z-50">
            <h1 className="text-7xl font-black tracking-tighter text-white mb-12 italic uppercase">太空 <span className="text-red-600">杀</span> 模拟</h1>
            <div className="flex gap-6">
              <button onClick={() => initGame(Role.Crewmate)} className="px-8 py-4 bg-white text-black font-bold rounded-full hover:bg-emerald-500 hover:text-white transition-all transform hover:scale-105 flex items-center gap-2"><Play size={20} /> 作为船员开始</button>
              <button onClick={() => initGame(Role.Impostor)} className="px-8 py-4 bg-red-600 text-white font-bold rounded-full hover:bg-red-500 transition-all transform hover:scale-105 flex items-center gap-2"><Skull size={20} /> 作为伪装者开始</button>
            </div>
            <p className="mt-8 text-neutral-500 text-sm uppercase tracking-widest">1 玩家 vs 9 机器人 • WASD 移动</p>
          </motion.div>
        )}

        {gameStatus === GameStatus.Meeting && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 flex flex-col items-center justify-center bg-black/95 z-50 p-6">
            <h2 className="text-4xl font-black uppercase italic mb-6 text-orange-500 flex items-center gap-4">
              <Megaphone size={40} /> 紧急会议 (Emergency Meeting)
            </h2>
            
            {votedOut ? (
              <div className="text-center">
                <p className="text-5xl font-bold mb-6">{votedOut.name} 被驱逐了。</p>
                <p className="text-3xl text-neutral-400">
                  {votedOut.role === Role.Impostor ? "他们是伪装者。" : "他们不是伪装者。"}
                </p>
              </div>
            ) : (
              <div className="flex gap-6 w-full max-w-6xl h-[65vh]">
                {/* Voting Area */}
                <div className="flex-1 bg-white/5 rounded-3xl p-6 border border-white/10 flex flex-col">
                  <p className="text-xl mb-6 font-mono text-center">投票剩余时间: {meetingTimer}s</p>
                  <div className="grid grid-cols-2 gap-4 overflow-y-auto flex-1 pr-2">
                    {players.map(p => (
                      <button
                        key={p.id}
                        disabled={p.isDead || isVoteConfirmed}
                        onClick={() => handleVote(p.id)}
                        className={`relative p-4 rounded-xl border-2 transition-all flex items-center gap-4 ${
                          p.isDead ? 'opacity-30 grayscale border-transparent' : 
                          selectedVote === p.id ? 'border-orange-500 bg-orange-500/10' : 
                          votes['p0'] === p.id ? 'border-emerald-500 bg-emerald-500/10' : 'border-white/10 hover:border-white/30 bg-white/5'
                        }`}
                      >
                        <div className="w-10 h-10 rounded-full" style={{ backgroundColor: p.color }} />
                        <span className="font-bold">{p.name} {p.id === 'p0' ? '(你)' : ''}</span>
                        {votes[p.id] && <div className="absolute top-2 right-2 w-3 h-3 bg-emerald-500 rounded-full" />}
                      </button>
                    ))}
                  </div>
                  {selectedVote && !isVoteConfirmed && (
                    <button 
                      onClick={confirmVote}
                      className="mt-4 w-full py-3 bg-orange-600 hover:bg-orange-500 text-white font-black uppercase rounded-xl transition-all"
                    >
                      确认投票 (Confirm Vote)
                    </button>
                  )}
                </div>

                {/* Discussion Area */}
                <div className="w-96 bg-white/5 rounded-3xl p-6 border border-white/10 flex flex-col">
                  <div className="flex items-center gap-2 mb-4 text-neutral-400">
                    <MessageSquare size={18} />
                    <span className="text-sm font-bold uppercase">讨论记录</span>
                  </div>
                  <div className="flex-1 overflow-y-auto space-y-3 pr-2 mb-4">
                    {discussion.map((msg, i) => (
                      <div key={i} className="text-sm">
                        <span className="font-bold" style={{ color: msg.color }}>{msg.sender}: </span>
                        <span className="text-neutral-200">{msg.text}</span>
                      </div>
                    ))}
                  </div>
                  <form onSubmit={handleSendMessage} className="flex gap-2">
                    <input 
                      type="text" 
                      value={playerInput}
                      onChange={(e) => setPlayerInput(e.target.value)}
                      placeholder="输入消息..."
                      className="flex-1 bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-orange-500"
                    />
                    <button type="submit" className="bg-orange-600 p-2 rounded-lg hover:bg-orange-500"><Play size={16} /></button>
                  </form>
                </div>
              </div>
            )}
          </motion.div>
        )}

        {gameStatus === GameStatus.Playing && (
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-6 left-6 flex flex-col gap-2">
              <div className="bg-black/60 backdrop-blur-md border border-white/10 p-4 rounded-2xl">
                <p className="text-xs font-bold text-neutral-400 uppercase tracking-wider mb-1">当前身份</p>
                <p className={`text-xl font-black uppercase ${playerRole === Role.Impostor ? 'text-red-500' : 'text-emerald-500'}`}>
                  {playerRole === Role.Impostor ? '伪装者 (Impostor)' : '船员 (Crewmate)'}
                </p>
              </div>
              <div className="bg-black/60 backdrop-blur-md border border-white/10 p-4 rounded-2xl">
                <p className="text-xs font-bold text-neutral-400 uppercase tracking-wider mb-1">任务进度</p>
                <div className="w-48 h-2 bg-neutral-800 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-500 transition-all duration-500" style={{ width: `${(tasks.filter(t => t.completed).length / tasks.length) * 100}%` }} />
                </div>
                <p className="text-[10px] mt-1 text-neutral-500">{tasks.filter(t => t.completed).length} / {tasks.length} 已完成</p>
              </div>
            </div>

            <div className="absolute bottom-10 right-10 flex gap-4 pointer-events-auto">
              <button onClick={() => setShowMap(!showMap)} className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center shadow-lg hover:bg-blue-500 transition-all active:scale-95"><MapIcon size={28} /></button>
              <button onClick={handleReport} className="w-16 h-16 bg-orange-600 rounded-full flex items-center justify-center shadow-lg hover:bg-orange-500 transition-all active:scale-95"><Megaphone size={28} /></button>
              {playerRole === Role.Impostor ? (
                <div className="flex gap-4">
                  <button onClick={handleVent} className="w-16 h-16 bg-neutral-700 rounded-full flex items-center justify-center shadow-lg hover:bg-neutral-600 transition-all active:scale-95">
                    <MapIcon size={28} className="text-emerald-400" />
                  </button>
                  <button onClick={handleKill} disabled={killCooldown > 0 || players[0].isDead} className={`w-24 h-24 rounded-full flex flex-col items-center justify-center shadow-2xl transition-all active:scale-90 ${killCooldown > 0 || players[0].isDead ? 'bg-neutral-800 opacity-50' : 'bg-red-600 hover:bg-red-500'}`}>
                    <Skull size={32} /><span className="text-[10px] font-bold mt-1 uppercase">击杀 (Kill)</span>
                    {killCooldown > 0 && <span className="text-xs font-bold">{(killCooldown / 1000).toFixed(1)}s</span>}
                  </button>
                </div>
              ) : (
                <button onClick={handleTask} disabled={players[0].isDead} className={`w-24 h-24 rounded-full flex flex-col items-center justify-center shadow-2xl transition-all active:scale-90 ${players[0].isDead ? 'bg-neutral-800 opacity-50' : 'bg-emerald-600 hover:bg-emerald-500'}`}>
                  <CheckCircle2 size={32} /><span className="text-[10px] font-bold mt-1 uppercase">使用 (Use)</span>
                </button>
              )}
              <button onClick={() => setGameStatus(GameStatus.GameOver)} className="w-16 h-16 bg-neutral-800 rounded-full flex items-center justify-center shadow-lg hover:bg-red-600 transition-all active:scale-95"><XCircle size={28} /></button>
            </div>

            {showMap && (
              <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="absolute inset-0 flex items-center justify-center bg-black/80 z-40 pointer-events-auto" onClick={() => setShowMap(false)}>
                <div className="relative bg-neutral-900 p-8 rounded-3xl border border-white/10 max-w-2xl w-full aspect-[4/3]">
                  <h2 className="text-2xl font-black uppercase mb-4 tracking-tight">飞船地图 (The Skeld)</h2>
                  <div className="relative w-full h-full bg-black/40 rounded-xl overflow-hidden border border-white/5">
                    {SKELD_MAP.rooms.map((room, i) => (
                      <div key={i} className="absolute bg-white/5 border border-white/10 flex items-center justify-center text-[8px] font-bold text-neutral-500 uppercase" style={{ left: `${(room.rect.x / MAP_WIDTH) * 100}%`, top: `${(room.rect.y / MAP_HEIGHT) * 100}%`, width: `${(room.rect.width / MAP_WIDTH) * 100}%`, height: `${(room.rect.height / MAP_HEIGHT) * 100}%` }}>{room.name}</div>
                    ))}
                    <div className="absolute w-2 h-2 bg-emerald-500 rounded-full shadow-[0_0_10px_rgba(16,185,129,0.8)]" style={{ left: `${(players[0].x / MAP_WIDTH) * 100}%`, top: `${(players[0].y / MAP_HEIGHT) * 100}%`, transform: 'translate(-50%, -50%)' }} />
                  </div>
                </div>
              </motion.div>
            )}
          </div>
        )}

        {gameStatus === GameStatus.GameOver && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 flex flex-col items-center justify-center bg-black/95 z-50">
            <motion.h2 initial={{ scale: 0.5 }} animate={{ scale: 1 }} className={`text-8xl font-black uppercase italic tracking-tighter mb-4 ${winner?.includes('伪装者') ? 'text-red-600' : 'text-emerald-500'}`}>{winner} 获胜</motion.h2>
            <p className="text-neutral-400 mb-12 text-xl font-medium">任务已结束。</p>
            <button onClick={() => setGameStatus(GameStatus.Lobby)} className="px-10 py-5 bg-white text-black font-bold rounded-full hover:bg-neutral-200 transition-all transform hover:scale-105 flex items-center gap-3"><RotateCcw size={24} /> 返回大厅</button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
