import { useState, useEffect, useRef } from 'react'
import mqtt from 'mqtt'
import './App.css'

interface BrainState {
  state: 'ALPHA' | 'BETA'
  color: string
  timestamp: number
}

interface BandPowers {
  delta: number
  theta: number
  alpha: number
  beta: number
}

interface EEGDataPoint {
  value: number
  timestamp: number
}

function App() {
  const [isConnected, setIsConnected] = useState(false)
  const [currentState, setCurrentState] = useState<BrainState | null>(null)
  const [bandPowers, setBandPowers] = useState<BandPowers | null>(null)
  const [eegData, setEegData] = useState<EEGDataPoint[]>([])
  const [isSimulationRunning, setIsSimulationRunning] = useState(false)
  const [client, setClient] = useState<any>(null)
  
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const animationRef = useRef<number>()
  const particlesRef = useRef<any[]>([])

  // Initialize MQTT connection
  useEffect(() => {
    const mqttClient = mqtt.connect('wss://broker.hivemq.com:8884/mqtt')
    setClient(mqttClient)

    mqttClient.on('connect', () => {
      console.log('✅ Connected to MQTT broker')
      setIsConnected(true)
      mqttClient.subscribe('/eeg/state')
      mqttClient.subscribe('/eeg/bands')
      mqttClient.subscribe('/eeg/raw')
    })

    mqttClient.on('message', (topic, message) => {
      try {
        const data = JSON.parse(message.toString())
        
        switch (topic) {
          case '/eeg/state':
            setCurrentState(data)
            createParticles(data.state)
            break
          case '/eeg/bands':
            setBandPowers(data.bands)
            break
          case '/eeg/raw':
            if (data.eeg_data && Array.isArray(data.eeg_data)) {
              const newData = data.eeg_data.map((value: number) => ({
                value,
                timestamp: Date.now()
              }))
              setEegData(prev => [...prev, ...newData].slice(-200))
            }
            break
        }
      } catch (error) {
        console.error('Error parsing MQTT message:', error)
      }
    })

    mqttClient.on('error', (error) => {
      console.error('MQTT connection error:', error)
      setIsConnected(false)
    })

    return () => {
      mqttClient.end()
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current)
      }
    }
  }, [])

  // Canvas animation for brain waves
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const drawBrainWaves = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      
      // Draw animated background
      drawAnimatedBackground(ctx, canvas)
      
      // Draw brain waves
      drawEEGWaveform(ctx, canvas)
      
      // Draw particles
      drawParticles(ctx, canvas)
      
      animationRef.current = requestAnimationFrame(drawBrainWaves)
    }

    drawBrainWaves()

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current)
      }
    }
  }, [eegData, currentState])

  const drawAnimatedBackground = (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => {
    const time = Date.now() * 0.001
    const gradient = ctx.createRadialGradient(
      canvas.width / 2,
      canvas.height / 2,
      0,
      canvas.width / 2,
      canvas.height / 2,
      canvas.width / 2
    )
    
    if (currentState?.state === 'ALPHA') {
      gradient.addColorStop(0, 'rgba(59, 130, 246, 0.1)')
      gradient.addColorStop(1, 'rgba(37, 99, 235, 0.05)')
    } else if (currentState?.state === 'BETA') {
      gradient.addColorStop(0, 'rgba(239, 68, 68, 0.1)')
      gradient.addColorStop(1, 'rgba(220, 38, 38, 0.05)')
    } else {
      gradient.addColorStop(0, 'rgba(107, 114, 128, 0.1)')
      gradient.addColorStop(1, 'rgba(75, 85, 99, 0.05)')
    }
    
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    // Animated grid lines
    ctx.strokeStyle = currentState?.color ? `${currentState.color}20` : '#ffffff10'
    ctx.lineWidth = 0.5
    
    for (let x = 0; x < canvas.width; x += 50) {
      ctx.beginPath()
      ctx.moveTo(x + Math.sin(time + x * 0.01) * 2, 0)
      ctx.lineTo(x + Math.sin(time + x * 0.01) * 2, canvas.height)
      ctx.stroke()
    }
    
    for (let y = 0; y < canvas.height; y += 50) {
      ctx.beginPath()
      ctx.moveTo(0, y + Math.cos(time + y * 0.01) * 2)
      ctx.lineTo(canvas.width, y + Math.cos(time + y * 0.01) * 2)
      ctx.stroke()
    }
  }

  const drawEEGWaveform = (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => {
    if (eegData.length < 2) return

    const time = Date.now() * 0.002
    const centerY = canvas.height / 2
    const amplitude = 80
    const points: { x: number; y: number }[] = []

    // Create smooth waveform with animation
    for (let i = 0; i < canvas.width; i += 2) {
      const progress = i / canvas.width
      const baseValue = Math.sin(progress * Math.PI * 8 + time) * amplitude
      const noise = Math.sin(progress * Math.PI * 20 + time * 2) * 15
      const brainWave = Math.sin(progress * Math.PI * 4 + time) * 25
      
      let y = centerY + baseValue + noise + brainWave
      
      // Add data influence if available
      if (eegData.length > 0) {
        const dataIndex = Math.floor(progress * (eegData.length - 1))
        const dataValue = eegData[dataIndex]?.value || 0
        y += dataValue * 0.5
      }

      points.push({ x: i, y })
    }

    // Draw the main waveform
    ctx.beginPath()
    ctx.moveTo(points[0].x, points[0].y)
    
    for (let i = 1; i < points.length; i++) {
      const xc = (points[i].x + points[i - 1].x) / 2
      const yc = (points[i].y + points[i - 1].y) / 2
      ctx.quadraticCurveTo(points[i - 1].x, points[i - 1].y, xc, yc)
    }
    
    ctx.strokeStyle = currentState?.color || '#ffffff'
    ctx.lineWidth = 3
    ctx.stroke()

    // Draw glow effect
    ctx.beginPath()
    ctx.moveTo(points[0].x, points[0].y)
    
    for (let i = 1; i < points.length; i++) {
      const xc = (points[i].x + points[i - 1].x) / 2
      const yc = (points[i].y + points[i - 1].y) / 2
      ctx.quadraticCurveTo(points[i - 1].x, points[i - 1].y, xc, yc)
    }
    
    const gradient = ctx.createLinearGradient(0, 0, canvas.width, 0)
    gradient.addColorStop(0, `${currentState?.color || '#ffffff'}40`)
    gradient.addColorStop(1, `${currentState?.color || '#ffffff'}20`)
    
    ctx.strokeStyle = gradient
    ctx.lineWidth = 8
    ctx.stroke()
  }

  const createParticles = (state: string) => {
    const particles = []
    const count = state === 'BETA' ? 50 : 30 // More particles for beta state
    
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * (canvasRef.current?.width || 800),
        y: Math.random() * (canvasRef.current?.height || 400),
        size: Math.random() * 3 + 1,
        speedX: (Math.random() - 0.5) * 2,
        speedY: (Math.random() - 0.5) * 2,
        color: currentState?.color || '#ffffff',
        life: 1
      })
    }
    
    particlesRef.current = [...particlesRef.current, ...particles]
  }

  const drawParticles = (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => {
    particlesRef.current = particlesRef.current.filter(particle => particle.life > 0)
    
    particlesRef.current.forEach(particle => {
      particle.x += particle.speedX
      particle.y += particle.speedY
      particle.life -= 0.01
      
      // Wrap around edges
      if (particle.x < 0) particle.x = canvas.width
      if (particle.x > canvas.width) particle.x = 0
      if (particle.y < 0) particle.y = canvas.height
      if (particle.y > canvas.height) particle.y = 0
      
      ctx.beginPath()
      ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2)
      ctx.fillStyle = `${particle.color}${Math.floor(particle.life * 100).toString(16).padStart(2, '0')}`
      ctx.fill()
    })
  }

  const startSimulation = () => {
    if (client) {
      setIsSimulationRunning(true)
      // You can publish a start command here if needed
    }
  }

  const stopSimulation = () => {
    setIsSimulationRunning(false)
    setEegData([])
    // You can publish a stop command here if needed
  }

  const isAlpha = currentState?.state === 'ALPHA'
  const isBeta = currentState?.state === 'BETA'

  return (
    <div className="futuristic-app">
      {/* Animated Background */}
      <div className="animated-bg"></div>
      
      <div className="container">
        
        {/* Header */}
        <div className="header">
          <h1 className="glowing-text">🧠 NEURODRIVE CONTROL CENTER</h1>
          <p className="subtitle">Real-Time EEG Biofeedback System</p>
        </div>

        {/* Connection & Control Bar */}
        <div className="control-bar">
          <div className="connection-status">
            <div className={`status-pulse ${isConnected ? 'connected' : 'disconnected'}`}></div>
            <span>{isConnected ? 'SYSTEM ONLINE' : 'SYSTEM OFFLINE'}</span>
          </div>
          

        </div>

        {/* Main Dashboard Grid */}
        <div className="dashboard-grid">
          
          {/* State Indicator */}
          <div className="glass-card state-card">
            <div className="card-header">
              <h3>BRAIN STATE</h3>
              <div className="status-indicator">
                <div className={`pulse-dot ${isAlpha ? 'alpha' : isBeta ? 'beta' : 'idle'}`}></div>
              </div>
            </div>
            
            <div className="state-visualization">
              <div className="brain-icon">
                {isAlpha ? '🧘' : isBeta ? '⚡' : '🌊'}
              </div>
              <h2 className={`state-text ${currentState?.state?.toLowerCase()}`}>
                {currentState?.state || 'IDLE'}
              </h2>
              <p className="state-description">
                {isAlpha ? 'RELAXED STATE • CAR STOPPED' :
                 isBeta ? 'FOCUSED STATE • CAR MOVING' :
                 'AWAITING NEURAL DATA'}
              </p>
            </div>
          </div>

          {/* Band Powers */}
          <div className="glass-card">
            <div className="card-header">
              <h3>FREQUENCY SPECTRUM</h3>
            </div>
            <div className="bands-display">
              {bandPowers ? (
                <div className="spectrum-bars">
                  <SpectrumBar label="δ DELTA" value={bandPowers.delta} color="#6B7280" range="0.5-4Hz" />
                  <SpectrumBar label="θ THETA" value={bandPowers.theta} color="#10B981" range="4-8Hz" />
                  <SpectrumBar label="α ALPHA" value={bandPowers.alpha} color="#3B82F6" range="8-13Hz" />
                  <SpectrumBar label="β BETA" value={bandPowers.beta} color="#EF4444" range="13-30Hz" />
                </div>
              ) : (
                <div className="no-data">SCANNING FREQUENCIES...</div>
              )}
            </div>
          </div>
        </div>

        {/* Brain Waves Visualization */}
        <div className="glass-card">
          <div className="card-header">
            <h3>NEURAL OSCILLATIONS</h3>
            <div className="live-indicator">
              <span className="pulse-dot"></span>
              LIVE
            </div>
          </div>
          <div className="brain-waves-container">
            <canvas 
              ref={canvasRef}
              width={800}
              height={300}
              className="brain-waves-canvas"
            />
          </div>
        </div>

        {/* System Info */}
        <div className="info-grid">
          <div className="glass-card">
            <h4>SYSTEM STATUS</h4>
            <div className="status-list">
              <div className="status-item">
                <span>MQTT Connection:</span>
                <span className={isConnected ? 'status-online' : 'status-offline'}>
                  {isConnected ? 'ESTABLISHED' : 'DISCONNECTED'}
                </span>
              </div>
              <div className="status-item">
                <span>Data Stream:</span>
                <span className={eegData.length > 0 ? 'status-online' : 'status-offline'}>
                  {eegData.length > 0 ? 'ACTIVE' : 'INACTIVE'}
                </span>
              </div>
              <div className="status-item">
                <span>Simulation:</span>
                <span className={isSimulationRunning ? 'status-online' : 'status-offline'}>
                  {isSimulationRunning ? 'RUNNING' : 'STOPPED'}
                </span>
              </div>
            </div>
          </div>

          <div className="glass-card">
            <h4>CONTROL PROTOCOL</h4>
            <div className="protocol-list">
              <div className="protocol-item alpha">
                <span className="protocol-indicator"></span>
                ALPHA WAVES → CAR STOP
              </div>
              <div className="protocol-item beta">
                <span className="protocol-indicator"></span>
                BETA WAVES → CAR MOVE
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// Spectrum Bar Component
const SpectrumBar = ({ label, value, color, range }: { 
  label: string
  value: number
  color: string
  range: string 
}) => {
  const percentage = Math.min(100, (value / 100) * 100)
  
  return (
    <div className="spectrum-bar">
      <div className="bar-label">
        <span>{label}</span>
        <span className="bar-range">{range}</span>
      </div>
      <div className="bar-container">
        <div 
          className="bar-fill"
          style={{ 
            height: `${percentage}%`,
            background: `linear-gradient(to top, ${color}, ${color}80)`,
            boxShadow: `0 0 20px ${color}40`
          }}
        >
          <div className="bar-value">{value.toFixed(1)}</div>
        </div>
      </div>
    </div>
  )
}

export default App