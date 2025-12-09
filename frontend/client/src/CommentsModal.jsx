import React, { useState, useEffect } from 'react';
import './App.css';

const CommentsModal = ({ date, countyName, onClose, user }) => {
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState('');

  useEffect(() => {
    fetchComments();
  }, [date, countyName]);

  const fetchComments = () => {
    fetch(`http://localhost:8080/api/comments/${date}/${countyName}`, {
        credentials: 'include'
    })
    .then(res => res.json())
    .then(data => setComments(data))
    .catch(err => console.error(err));
  };

  const handlePost = () => {
    if (!newComment.trim()) return;
    fetch('http://localhost:8080/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ content: newComment, date, county_name: countyName })
    })
    .then(res => {
        if(res.ok) {
            setNewComment('');
            fetchComments();
        }
    });
  };

  const handleDelete = (id) => {
    if(!window.confirm("Biztosan törölni szeretnéd ezt a hozzászólást?")) return;

    fetch(`http://localhost:8080/api/comments/${id}`, {
        method: 'DELETE',
        credentials: 'include'
    }).then(res => {
        if(res.ok) fetchComments();
    });
  };

  const startEdit = (comment) => {
    setEditingId(comment.id);
    setEditText(comment.content);
  };

  const saveEdit = (id) => {
    fetch(`http://localhost:8080/api/comments/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ content: editText })
    }).then(res => {
        if(res.ok) {
            setEditingId(null);
            fetchComments();
        }
    });
  };

  return (
    <div className="stats-overlay">
      <div className="stats-container" style={{maxWidth: '600px', height: '80%'}}>
        <div className="stats-header">
          <h3>Kommentek: {countyName} <span style={{fontSize:'0.8em', color:'#666'}}>({date})</span></h3>
          <button className="close-btn" onClick={onClose}>✕</button>
        </div>
        
        <div className="stats-content" style={{padding: '20px', display: 'flex', flexDirection: 'column', gap: '20px'}}>
            
            <div className="comment-input-area">
                <textarea 
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder="Írd le a véleményed..."
                    rows="3"
                />
                <button onClick={handlePost} disabled={!newComment.trim()}>Küldés</button>
            </div>

          
            <div className="comments-list">
                {comments.length === 0 && <p style={{textAlign:'center', color:'#999'}}>Még nincsenek hozzászólások.</p>}
                
                {comments.map(c => (
                    <div key={c.id} className="comment-item">
                        <div className="comment-meta">
                            <strong>{c.username}</strong>
                            <span>{new Date(c.created_at).toLocaleString()}</span>
                        </div>
                        
                        {editingId === c.id ? (
                            <div className="edit-mode">
                                <textarea value={editText} onChange={(e) => setEditText(e.target.value)} />
                                <div className="edit-actions">
                                    <button onClick={() => saveEdit(c.id)} className="save-btn">Mentés</button>
                                    <button onClick={() => setEditingId(null)} className="cancel-btn">Mégse</button>
                                </div>
                            </div>
                        ) : (
                            <p>{c.content}</p>
                        )}

                        {!editingId && (
                            <div className="comment-actions">
                                {c.is_owner && (
                                    <button onClick={() => startEdit(c)} className="action-link">Szerkesztés</button>
                                )}
                                {(c.is_owner || (user && user.admin)) && (
                                    <button onClick={() => handleDelete(c.id)} className="action-link delete">Törlés</button>
                                )}
                            </div>
                        )}
                    </div>
                ))}
            </div>
        </div>
      </div>
    </div>
  );
};

export default CommentsModal;