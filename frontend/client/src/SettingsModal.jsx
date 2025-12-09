import React, { useState } from 'react';
import './App.css';

const SettingsModal = ({ user, onClose, onUpdateUser }) => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newUsername, setNewUsername] = useState(user.username);
  const [newPassword, setNewPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    setIsLoading(true);

    try {
      const response = await fetch('http://localhost:8080/api/user', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          current_password: currentPassword,
          new_username: newUsername,
          new_password: newPassword
        })
      });

      const data = await response.json();

      if (response.ok) {
        setMessage('Sikeres frissítés!');
        onUpdateUser(data.user);
        // Clear sensitive fields
        setCurrentPassword('');
        setNewPassword('');
        setTimeout(onClose, 1500);
      } else {
        setError(data.error || 'Hiba történt a frissítés során');
      }
    } catch (err) {
      setError('Hálózati hiba. Próbáld újra később.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="stats-overlay">
      <div className="stats-container" style={{ maxWidth: '400px', height: 'auto', padding: '0', overflow: 'hidden' }}>
        
        {/* Header */}
        <div className="stats-header">
          <h3 style={{ margin: 0 }}>Fiók Beállítások</h3>
          <button className="close-btn" onClick={onClose}>✕</button>
        </div>

        {/* Content */}
        <div className="stats-content" style={{ padding: '2rem' }}>
          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            
            <div>
              <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.9rem', fontWeight: '500', color: '#374151' }}>
                Jelenlegi jelszó <span style={{color: 'red'}}>*</span>
              </label>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
                placeholder="A módosításhoz add meg"
                style={{ margin: 0, width: '100%' }}
              />
            </div>

            <hr style={{ width: '100%', border: '0', borderTop: '1px solid #e5e7eb', margin: '0.5rem 0' }} />

            <div>
              <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.9rem', fontWeight: '500', color: '#374151' }}>
                Felhasználónév
              </label>
              <input
                type="text"
                value={newUsername}
                onChange={(e) => setNewUsername(e.target.value)}
                style={{ margin: 0, width: '100%' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.9rem', fontWeight: '500', color: '#374151' }}>
                Új jelszó
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Hagyd üresen, ha nem változik"
                style={{ margin: 0, width: '100%' }}
              />
            </div>

            {error && (
              <div style={{ padding: '10px', background: '#fee2e2', color: '#991b1b', borderRadius: '8px', fontSize: '0.9rem' }}>
                {error}
              </div>
            )}
            
            {message && (
              <div style={{ padding: '10px', background: '#dcfce7', color: '#166534', borderRadius: '8px', fontSize: '0.9rem' }}>
                {message}
              </div>
            )}

            <button 
              type="submit" 
              disabled={isLoading || !currentPassword}
              style={{ marginTop: '10px', opacity: (isLoading || !currentPassword) ? 0.7 : 1 }}
            >
              {isLoading ? 'Mentés...' : 'Mentés'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;