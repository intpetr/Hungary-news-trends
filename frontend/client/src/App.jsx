import { useState, useEffect } from 'react'
import HungaryMap from './HungaryMap'
import SettingsModal from './SettingsModal'
import './App.css'

function App() {
  const [user, setUser] = useState(null)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isRegistering, setIsRegistering] = useState(false)
  const [showSettings, setShowSettings] = useState(false)

  // Check login 
  useEffect(() => {
    fetch('http://localhost:8080/me', {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
    })
    .then(res => {
      if (res.ok) return res.json()
      throw new Error('Not logged in')
    })
    .then(data => setUser(data.user))
    .catch(() => setUser(null))
  }, [])

  const handleAuth = async (e) => {
    e.preventDefault()
    setError('')
    const endpoint = isRegistering ? 'register' : 'login'
    
    try {
      const response = await fetch(`http://localhost:8080/${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ username, password })
      })

      const data = await response.json()

      if (response.ok) {
        if (isRegistering) {
          setError('Fiók létrehozva! Kérlek, jelentkezz be.')
          setIsRegistering(false)
        } else {
          setUser(data.user)
          setUsername('')
          setPassword('')
        }
      } else {
        setError(data.error || 'Sikertelen művelet')
      }
    } catch (err) {
      setError('Nem sikerült elérni a szervert')
    }
  }

  const handleLogout = async () => {
    await fetch('http://localhost:8080/logout', {
      method: 'POST',
      credentials: 'include'
    })
    setUser(null)
    setShowSettings(false)
  }

  return (
    <div className="app-container">
      
      <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', padding: '0 2rem', alignItems: 'center' }}>
        <h1>Magyarország, regionális és országos hír témák NLP elemzés</h1>
        {user && (
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            {/* Show badge if admin */}
            {user.admin && <span style={{background:'#dc2626', color:'white', padding:'4px 8px', borderRadius:'6px', fontSize:'0.8em', fontWeight:'bold'}}>ADMIN</span>}
            <button 
              onClick={() => setShowSettings(true)} 
              style={{ width: 'auto', margin: 0, background: '#4b5563', display: 'flex', alignItems: 'center', gap: '5px' }}
            >
              <span>⚙️</span> Beállítások
            </button>
            <button onClick={handleLogout} style={{ width: 'auto', margin: 0, background: '#ff4757' }}>
              Kijelentkezés ({user.username})
            </button>
          </div>
        )}
      </div>


      {showSettings && user && (
        <SettingsModal 
          user={user}
          onClose={() => setShowSettings(false)}
          onUpdateUser={(updatedUser) => setUser(updatedUser)}
        />
      )}

 
      {user ? (
        <HungaryMap user={user} />
      ) : (
        <div className="card" style={{ marginTop: '5rem' }}>
          <h2>{isRegistering ? 'Fiók Létrehozása' : 'Bejelentkezés'}</h2>
          <form onSubmit={handleAuth}>
            <div style={{ marginBottom: '10px' }}>
              <input
                type="text"
                placeholder="Felhasználónév"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>
            <div style={{ marginBottom: '10px' }}>
              <input
                type="password"
                placeholder="Jelszó"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <button type="submit">
              {isRegistering ? 'Regisztráció' : 'Bejelentkezés'}
            </button>
          </form>
          
          {error && <p style={{ color: isRegistering && !error.includes('létrehozva') ? 'red' : 'green', marginTop: '10px' }}>{error}</p>}

          <p style={{ marginTop: '15px', fontSize: '0.9em' }}>
            {isRegistering ? "Már van fiókod?" : "Nincs még fiókod?"}
            <br />
            <button 
              onClick={() => { setIsRegistering(!isRegistering); setError('') }}
              style={{ background: 'transparent', color: '#646cff', border: 'none', cursor: 'pointer', textDecoration: 'underline' }}
            >
              {isRegistering ? "Jelentkezz be itt" : "Regisztrálj itt"}
            </button>
          </p>
        </div>
      )}
    </div>
  )
}

export default App