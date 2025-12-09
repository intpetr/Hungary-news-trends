import React, { useState, useEffect } from "react";
import { ComposableMap, Geographies, Geography } from "react-simple-maps";
import CountyStats from "./CountyStats"; 
import CommentsModal from "./CommentsModal";
import "./App.css";

// CodeForAmerica (Standard GeoJSON)
const MAP_URL = "https://raw.githubusercontent.com/codeforamerica/click_that_hood/master/public/data/hungary.geojson";


const formatFolderName = (name) => {
  if (!name) return "";
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") 
    .replace(/[- ]/g, "");           
};

const HungaryMap = ({ user }) => {
  const [hoveredCounty, setHoveredCounty] = useState(null);
  const [lockedCounty, setLockedCounty] = useState(null);
  const [countyData, setCountyData] = useState({});
  const [geoData, setGeoData] = useState(null);
  const [statsViewCounty, setStatsViewCounty] = useState(null); 
  const [mapError, setMapError] = useState(false);

  
  const [availableDates, setAvailableDates] = useState([]);
  const [dateIndex, setDateIndex] = useState(0);
  
 
  const [votes, setVotes] = useState({});
  const [activeCommentCounty, setActiveCommentCounty] = useState(null); 

  const displayedCounty = lockedCounty || hoveredCounty;
  const selectedDate = availableDates[dateIndex];

  useEffect(() => {
    fetch('http://localhost:8080/api/dates', {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
    })
    .then(res => res.json())
    .then(data => {
      setAvailableDates(data);
      if (data.length > 0) {
        
        setDateIndex(data.length - 1);
      }
    })
    .catch(err => console.error("Date Fetch Error:", err));
  }, []);

  //  orszag leirasok
  useEffect(() => {
    fetch('http://localhost:8080/api/county', {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
    })
    .then(res => res.json())
    .then(data => setCountyData(data))
    .catch(err => console.error("Flask API Error:", err));
  }, []);


  useEffect(() => {
    fetch(MAP_URL)
      .then(response => {
        if (!response.ok) throw new Error("Map Network Error");
        return response.json();
      })
      .then(data => setGeoData(data))
      .catch(err => {
        console.error("Map Load Error:", err);
        setMapError(true);
      });
  }, []);

 
  useEffect(() => {
    if (!selectedDate) return;
    
    fetch(`http://localhost:8080/api/votes/${selectedDate}`, {
      method: 'GET',
      credentials: 'include',
    })
    .then(res => res.json())
    .then(data => setVotes(data))
    .catch(err => console.error("Vote Fetch Error:", err));
  }, [selectedDate]);

  const handleVote = (countyName, type) => {
    if (!selectedDate) return;

    fetch('http://localhost:8080/api/vote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        date: selectedDate,
        county_name: countyName,
        vote_type: type
      })
    })
    .then(res => {
      if (res.ok) {
        
        return fetch(`http://localhost:8080/api/votes/${selectedDate}`, {
            credentials: 'include'
        });
      }
    })
    .then(res => res && res.json())
    .then(data => {
        if(data) setVotes(data);
    })
    .catch(err => console.error("Voting Error:", err));
  };

  const handleResetVotes = (countyName) => {
    if (!selectedDate || !user?.admin) return;
    if (!window.confirm(`Biztosan nullázni akarod a szavazatokat itt: ${countyName}?`)) return;

    fetch('http://localhost:8080/api/vote/reset', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        date: selectedDate,
        county_name: countyName
      })
    })
    .then(res => {
      if (res.ok) {
        return fetch(`http://localhost:8080/api/votes/${selectedDate}`, {
            credentials: 'include'
        });
      }
    })
    .then(res => res && res.json())
    .then(data => {
        if(data) setVotes(data);
    })
    .catch(err => console.error("Reset Error:", err));
  };

  const handleBackgroundClick = () => {
    setLockedCounty(null);
  };

  const handlePrevDate = (e) => {
    e.stopPropagation();
    setDateIndex(prev => Math.max(0, prev - 1));
  };

  const handleNextDate = (e) => {
    e.stopPropagation();
    setDateIndex(prev => Math.min(availableDates.length - 1, prev + 1));
  };

  if (mapError) return <div style={{color: '#111827'}}>Hiba a térkép betöltésekor.</div>;
  if (!geoData) return <div style={{color: '#111827'}}>Térkép betöltése...</div>;

  
  const countyList = Object.keys(countyData).sort();

  return (
    <div className="dashboard-layout" style={{ flexDirection: 'column', height: 'auto', minHeight: '100vh', overflowY: 'auto' }}>
      
      {/*ú */}
      {statsViewCounty && (
        <CountyStats 
          countyName={statsViewCounty} 
          currentDate={selectedDate}
          onClose={() => setStatsViewCounty(null)} 
        />
      )}

      
      {activeCommentCounty && (
        <CommentsModal 
            date={selectedDate} 
            countyName={activeCommentCounty} 
            onClose={() => setActiveCommentCounty(null)} 
            user={user}
        />
      )}

    
      <div style={{ display: 'flex', width: '100%', height: '85vh', gap: '24px' }}>
        
      
        <div className="map-container" onClick={handleBackgroundClick} style={{ flex: 3, position: 'relative' }}>
            
         
            {availableDates.length > 0 && (
            <div className="time-travel-control">
                <button 
                className="time-nav-btn" 
                onClick={handlePrevDate} 
                disabled={dateIndex === 0}
                >
                ←
                </button>
                <div className="time-display">
                <span className="time-label">IDŐVONAL</span>
                <span className="current-date">{availableDates[dateIndex]}</span>
                </div>
                <button 
                className="time-nav-btn" 
                onClick={handleNextDate}
                disabled={dateIndex === availableDates.length - 1}
                >
                →
                </button>
            </div>
            )}

            <button 
            className="global-stats-btn"
            onClick={(e) => {
                e.stopPropagation();
                setStatsViewCounty("Global");
            }}
            >
            Országos statisztikák 🇭🇺
            </button>

            <ComposableMap
            projection="geoMercator"
            projectionConfig={{
                center: [19.5, 47.2],
                scale: 5500
            }}
            style={{ width: "100%", height: "100%" }}
            >
            <g style={{ filter: "drop-shadow(2px 4px 6px rgba(0,0,0,0.15))" }}>
                <Geographies geography={geoData}>
                {({ geographies }) =>
                    geographies.map((geo) => {
                    const countyName = geo.properties.name; 
                    const isLocked = lockedCounty?.name === countyName;

                    return (
                        <Geography
                        key={geo.rsmKey}
                        geography={geo}
                        
                        onMouseEnter={() => {
                            const info = countyData[countyName] || {};
                            setHoveredCounty({ name: countyName, ...info });
                        }}
                        onMouseLeave={() => {
                            setHoveredCounty(null);
                        }}
                        
                        onClick={(e) => {
                            e.stopPropagation();
                            const info = countyData[countyName] || {};
                            if (lockedCounty?.name === countyName) {
                            setLockedCounty(null);
                            } else {
                            setLockedCounty({ name: countyName, ...info });
                            }
                        }}
                        
                        style={{
                            default: {
                            fill: isLocked ? "#2563eb" : "#ffffff", 
                            stroke: "#9ca3af", 
                            strokeWidth: 0.75, 
                            outline: "none", 
                            transition: "all 0.2s ease"
                            },
                            hover: {
                            fill: "#60a5fa", 
                            stroke: "#2563eb", 
                            strokeWidth: 1.5, 
                            outline: "none", 
                            cursor: "pointer", 
                            },
                            pressed: { fill: "#1e40af", outline: "none" }
                        }}
                        />
                    );
                    })
                }
                </Geographies>
            </g>
            </ComposableMap>

            {!displayedCounty && (
            <div className="map-placeholder-text">
                Mozgasd az egeret az előnézethez, kattints a rögzítéshez
            </div>
            )}
        </div>

       
        <div className={`side-window ${displayedCounty ? "active" : ""}`} style={{ flex: 1 }}>
            {displayedCounty ? (
            <div className="info-content">
                {lockedCounty && <div style={{fontSize: '0.8rem', color: '#2563eb', marginBottom: '8px', fontWeight: 'bold'}}>● KIVÁLASZTVA</div>}
                
                <h2>{displayedCounty.name}</h2>
                
                <div className="info-item">
                <span className="label">Népesség:</span>
                <span className="value">{displayedCounty.population || "N/A"}</span>
                </div>

                <div className="description">
                <p>{displayedCounty.desc || "Nincs leírás."}</p>
                </div>

                <div className="cities-section">
                <h4>Kiemelt Települések:</h4>
                {displayedCounty.cities && displayedCounty.cities.length > 0 ? (
                    <ul>
                    {displayedCounty.cities.map((city, idx) => (
                        <li key={idx}>{city}</li>
                    ))}
                    </ul>
                ) : (
                    <p style={{ fontStyle: 'italic', color: '#666' }}>Nincs elérhető adat</p>
                )}
                </div>

                <hr className="divider"/>

                <button 
                className="stats-btn"
                onClick={() => {
                    const info = countyData[displayedCounty.name] || {};
                    const targetFolder = info.folder || formatFolderName(displayedCounty.name);
                    setStatsViewCounty(targetFolder);
                }}
                >
                Statisztikák Megtekintése
                </button>

            </div>
            ) : (
            <div className="empty-state">
                <p>Válassz egy megyét a térképen</p>
            </div>
            )}
        </div>
      </div>


      <div className="voting-section" style={{ marginTop: '2rem', paddingBottom: '2rem' }}>
        <h2 style={{ textAlign: 'center', marginBottom: '1.5rem', color: '#111827' }}>
            Vélemények: {selectedDate || 'Válassz dátumot'}
        </h2>
        
        <div className="voting-grid" style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', 
            gap: '1.5rem',
            padding: '0 2rem'
        }}>
            {countyList.map(name => {
                const currentVotes = votes[name] || { up: 0, down: 0 };
                return (
                    <div key={name} className="vote-card" style={{
                        background: 'white',
                        padding: '1.5rem',
                        borderRadius: '16px',
                        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '1rem'
                    }}>
                        <div style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
                            <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#2563eb' }}>{name}</h3>
                            <button 
                                className="comment-icon-btn" 
                                onClick={() => setActiveCommentCounty(name)} 
                                title="Hozzászólások"
                            >
                                💬
                            </button>
                        </div>
                        
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <button 
                                    onClick={() => handleVote(name, 'up')}
                                    style={{
                                        background: '#dcfce7',
                                        color: '#166534',
                                        padding: '8px 12px',
                                        width: 'auto',
                                        marginTop: 0,
                                        fontSize: '0.9rem'
                                    }}
                                >
                                    👍 Tetszik
                                </button>
                                <span style={{ fontWeight: 'bold', fontSize: '1.1rem' }}>{currentVotes.up}</span>
                            </div>

                           
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <span style={{ fontWeight: 'bold', fontSize: '1.1rem' }}>{currentVotes.down}</span>
                                <button 
                                    onClick={() => handleVote(name, 'down')}
                                    style={{
                                        background: '#fee2e2',
                                        color: '#991b1b',
                                        padding: '8px 12px',
                                        width: 'auto',
                                        marginTop: 0,
                                        fontSize: '0.9rem'
                                    }}
                                >
                                    👎 Nem tetszik
                                </button>
                            </div>
                        </div>

                        {/* Admin Reset Button */}
                        {user && user.admin && (
                            <div style={{borderTop: '1px solid #eee', paddingTop: '10px', textAlign: 'center'}}>
                                <button 
                                    onClick={() => handleResetVotes(name)}
                                    style={{
                                        background: '#ef4444', 
                                        color: 'white', 
                                        padding: '5px 10px', 
                                        fontSize: '0.8rem',
                                        marginTop: '5px',
                                        width: '100%',
                                        cursor: 'pointer'
                                    }}
                                >
                                    ⚠️ Szavazatok nullázása
                                </button>
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
      </div>

    </div>
  );
};

export default HungaryMap;