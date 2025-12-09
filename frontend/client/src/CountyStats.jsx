import React, { useState, useEffect } from 'react';
import './App.css';

const CountyStats = ({ countyName, currentDate, onClose }) => {
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(null); 

  useEffect(() => {
    if (!currentDate) return;

   
    fetch(`http://localhost:8080/api/county/${currentDate}/${countyName}/images`, {
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
    })
    .then(res => res.json())
    .then(data => {
      setImages(data);
      setLoading(false);
    })
    .catch(err => {
      console.error("Failed to load images", err);
      setLoading(false);
    });
  }, [countyName, currentDate]);

 
  const getImageUrl = (filename) => {
    return `http://localhost:8080/api/county/${currentDate}/${countyName}/image/${filename}`;
  };

  return (
    <div className="stats-overlay">
      <div className="stats-container">
        

        <div className="stats-header">
          <div>
            <h2 style={{display: 'flex', alignItems: 'center', gap: '10px'}}>
              Statisztikák: {countyName}
              <span style={{fontSize: '0.6em', background: '#dbeafe', color: '#2563eb', padding: '4px 8px', borderRadius: '12px', border: '1px solid #bfdbfe'}}>
                📅 {currentDate}
              </span>
            </h2>
          </div>
          <button className="close-btn" onClick={onClose}>✕ Bezárás</button>
        </div>


        <div className="stats-content">
          
          {!currentDate ? (
             <div className="empty-state" style={{marginTop: '4rem'}}>
               <p>Nincs kiválasztva dátum.</p>
             </div>
          ) : loading ? (
            <div style={{padding: '2rem', textAlign: 'center'}}>
              <p>Vizualizációk betöltése...</p>
            </div>
          ) : images.length > 0 ? (
            <div className="image-feed">
              {images.map((img, index) => (
                <div 
                  key={index} 
                  className="feed-item"
                  onClick={() => setSelectedImage(getImageUrl(img))}
                >
                  <img src={getImageUrl(img)} alt={`Stat ${index}`} />
                </div>
              ))}
            </div> 
          ) : (
            <div className="empty-state" style={{marginTop: '4rem'}}>
              <p>Nem található vizualizáció ehhez a régióhoz ebben az időszakban.</p>
              <small>Válassz egy másik dátumot  {countyName}/</small>
            </div>
          )}
        </div>
      </div>


      {selectedImage && (
        <div className="lightbox" onClick={() => setSelectedImage(null)}>
          <button className="lightbox-close">✕</button>
          <img src={selectedImage} alt="Nagyított nézet" onClick={(e) => e.stopPropagation()} />
        </div>
      )}
    </div>
  );
};

export default CountyStats;