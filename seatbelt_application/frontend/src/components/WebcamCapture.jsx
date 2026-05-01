import React, { useRef, useEffect, useState, useCallback } from 'react';
import Webcam from 'react-webcam';
import axios from 'axios';
import '../styles/WebcamCapture.css';

const WebcamCapture = () => {
  const webcamRef = useRef(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [predictions, setPredictions] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [displayImage, setDisplayImage] = useState(null);
  const [webcamError, setWebcamError] = useState(null);
  const [stats, setStats] = useState({
    total: 0,
    seatbelts: 0,
    noSeatbelts: 0
  });

  const API_URL = process.env.REACT_APP_API_URL;

  useEffect(() => {
    console.log('API_URL:', API_URL);
    if (!API_URL) {
      console.error('❌ API_URL is not set! Check .env file');
      setError('API_URL not configured');
    }
  }, []);

  const handleWebcamError = (err) => {
    console.error('❌ Webcam error:', err);
    
    if (err.name === 'NotAllowedError') {
      setWebcamError('Camera permission denied. Please allow camera access in browser settings.');
      setError('Camera permission denied');
    } else if (err.name === 'NotFoundError') {
      setWebcamError('No camera found. Please check if your camera is connected.');
      setError('No camera found');
    } else if (err.name === 'NotReadableError') {
      setWebcamError('Camera is in use by another application.');
      setError('Camera in use');
    } else {
      setWebcamError(`Camera error: ${err.message}`);
      setError('Camera error');
    }
  };

  const captureFrame = useCallback(async () => {
    if (!webcamRef.current) {
      console.warn('Webcam ref not available');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      console.log('📸 Capturing frame...');
      const imageSrc = webcamRef.current.getScreenshot();
      
      if (!imageSrc) {
        console.error('Failed to get screenshot');
        setError('Failed to capture frame');
        return;
      }

      console.log('📤 Sending to backend...');
      const base64Image = imageSrc.replace(/^data:image\/jpeg;base64,/, '');

      const response = await axios.post(`${API_URL}/predict/webcam`, {
        frame: base64Image
      }, {
        headers: {
          'Content-Type': 'application/json'
        },
        timeout: 10000
      });

      console.log('✅ Response received:', response.data);
      
      const result = response.data;
      
      if (!result.annotated_frame) {
        console.error('❌ No annotated_frame in response:', result);
        setError('Invalid response from backend');
        return;
      }

      setPredictions(result);
      setDisplayImage(result.annotated_frame);

      setStats(prev => ({
        total: prev.total + 1,
        seatbelts: prev.seatbelts + (result.class_id === 1 ? 1 : 0),
        noSeatbelts: prev.noSeatbelts + (result.class_id === 0 ? 1 : 0)
      }));

      console.log(`📊 Prediction: ${result.prediction} (${result.confidence}%)`);

    } catch (err) {
      console.error('❌ Error:', err);
      
      if (err.response) {
        console.error('Backend error:', err.response.data);
        setError(err.response.data?.error || 'Backend error');
      } else if (err.request) {
        console.error('No response from backend');
        setError('Cannot reach backend at ' + API_URL);
      } else {
        console.error('Error:', err.message);
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  }, [API_URL]);

  const toggleCapture = () => {
    console.log(isCapturing ? '⏹️ Stopping capture' : '▶️ Starting capture');
    setIsCapturing(!isCapturing);
  };

  useEffect(() => {
    let interval;
    if (isCapturing) {
      console.log('🔄 Starting interval capture every 1 second');
      interval = setInterval(() => {
        captureFrame();
      }, 1000);
    } else {
      console.log('⏹️ Capture stopped');
    }
    
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isCapturing, captureFrame]);

  const resetStats = () => {
    console.log('🔄 Resetting stats');
    setStats({ total: 0, seatbelts: 0, noSeatbelts: 0 });
    setPredictions(null);
    setDisplayImage(null);
  };

  return (
    <div className="webcam-container">
      <div className="webcam-wrapper">
        <div className="header">
          <h2>🚗 Webcam Feed</h2>
          <p>Real-time seatbelt detection</p>
        </div>

        <div className="content-grid">
          <div className="webcam-section">
            {/* Webcam Feed */}
            <div className="webcam-feed">
              {webcamError ? (
                <div className="webcam-error">
                  <p>❌ {webcamError}</p>
                  <p className="error-subtitle">Try:</p>
                  <ul>
                    <li>1. Allow camera permission in browser</li>
                    <li>2. Check if camera is connected</li>
                    <li>3. Refresh the page (F5)</li>
                    <li>4. Try a different browser</li>
                    <li>5. Restart your computer</li>
                  </ul>
                </div>
              ) : (
                <Webcam
                  ref={webcamRef}
                  screenshotFormat="image/jpeg"
                  width={416}
                  height={416}
                  mirrored={true}
                  onUserMediaError={handleWebcamError}
                  onUserMedia={() => {
                    console.log('✅ Webcam ready');
                    setWebcamError(null);
                  }}
                />
              )}
            </div>

            {/* Controls */}
            <div className="webcam-controls">
              <button
                onClick={toggleCapture}
                disabled={webcamError !== null}
                className={`control-button ${isCapturing ? 'stop' : 'start'}`}
              >
                {isCapturing ? '⏹️ Stop Capture' : '▶️ Start Capture'}
              </button>
              <button
                onClick={resetStats}
                className="control-button reset"
              >
                🔄 Reset
              </button>
            </div>
          </div>

          {/* Results Section */}
          <div className="results-section">
            <h3>Detection Results</h3>

            {loading && (
              <div className="loading">
                <div className="spinner"></div>
                <p>Processing...</p>
              </div>
            )}

            {error && (
              <div className="error-message">
                ❌ {error}
              </div>
            )}

            {displayImage && (
              <>
                <div className="result-image">
                  <img src={displayImage} alt="Annotated" />
                </div>

                {predictions && (
                  <div className="prediction-box">
                    <div className="prediction-item">
                      <label>Prediction</label>
                      <p className={`prediction-text ${
                        predictions.class_id === 1 ? 'seatbelt' : 'no-seatbelt'
                      }`}>
                        {predictions.prediction}
                      </p>
                    </div>

                    <div className="confidence-item">
                      <label>Confidence</label>
                      <p className="confidence-value">{predictions.confidence}%</p>
                      <div className="confidence-bar">
                        <div
                          className={`confidence-fill ${
                            predictions.class_id === 1 ? 'seatbelt' : 'no-seatbelt'
                          }`}
                          style={{ width: `${predictions.confidence}%` }}
                        ></div>
                      </div>
                    </div>

                    <div className="probabilities">
                      <div className="prob-item">
                        <label>No Seatbelt</label>
                        <p className="prob-value no-seatbelt">
                          {predictions.probabilities.no_seatbelt}%
                        </p>
                      </div>
                      <div className="prob-item">
                        <label>Seatbelt</label>
                        <p className="prob-value seatbelt">
                          {predictions.probabilities.seatbelt}%
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}

            {!displayImage && !loading && (
              <div className="waiting-message">
                <p>📸 Waiting for capture...</p>
              </div>
            )}
          </div>
        </div>

        {/* Statistics */}
        <div className="statistics-section">
          <h3>📊 Session Statistics</h3>
          <div className="stats-grid">
            <div className="stat-card total">
              <p className="stat-label">Total Frames</p>
              <p className="stat-value">{stats.total}</p>
            </div>
            <div className="stat-card seatbelts">
              <p className="stat-label">Seatbelts Detected</p>
              <p className="stat-value">{stats.seatbelts}</p>
            </div>
            <div className="stat-card no-seatbelts">
              <p className="stat-label">No Seatbelts</p>
              <p className="stat-value">{stats.noSeatbelts}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WebcamCapture;