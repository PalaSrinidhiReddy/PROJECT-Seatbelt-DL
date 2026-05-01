import React, { useState } from 'react';
import axios from 'axios';
import '../styles/ImageUpload.css';

const ImageUpload = () => {
  const [selectedImage, setSelectedImage] = useState(null);
  const [preview, setPreview] = useState(null);
  const [predictions, setPredictions] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [resultImage, setResultImage] = useState(null);

  const API_URL = process.env.REACT_APP_API_URL;

  const handleImageSelect = (event) => {
    const file = event.target.files[0];
    if (file) {
      setSelectedImage(file);
      setError(null);

      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handlePredict = async () => {
    if (!selectedImage) {
      setError('Please select an image first');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const formData = new FormData();
      formData.append('image', selectedImage);

      const response = await axios.post(
        `${API_URL}/predict/image`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        }
      );

      setPredictions(response.data);
      setResultImage(response.data.annotated_image);

    } catch (err) {
      setError(err.response?.data?.error || 'Failed to predict');
      console.error('Error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setSelectedImage(null);
    setPreview(null);
    setPredictions(null);
    setResultImage(null);
    setError(null);
  };

  return (
    <div className="upload-container">
      <div className="upload-wrapper">
        {/* Header */}
        <div className="header">
          <h2>📤 Upload Image</h2>
          <p>Upload an image to detect seatbelt usage</p>
        </div>

        {/* Main Content */}
        <div className="content-grid">
          {/* Upload Section */}
          <div className="upload-section">
            <div className="upload-area">
              {preview ? (
                <div className="image-preview">
                  <img src={preview} alt="Preview" />
                </div>
              ) : (
                <label className="upload-label">
                  <div className="upload-icon">
                    <svg
                      width="48"
                      height="48"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                      <polyline points="17 8 12 3 7 8"></polyline>
                      <line x1="12" y1="3" x2="12" y2="15"></line>
                    </svg>
                  </div>
                  <p className="upload-title">Click to upload</p>
                  <p className="upload-subtitle">JPG, PNG, BMP or GIF</p>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageSelect}
                    className="file-input"
                  />
                </label>
              )}
            </div>

            {error && (
              <div className="error-message">
                ❌ {error}
              </div>
            )}

            <div className="action-buttons">
              <button
                onClick={handlePredict}
                disabled={!selectedImage || loading}
                className="button predict-button"
              >
                {loading ? '⏳ Predicting...' : '✨ Predict'}
              </button>
              <button
                onClick={handleClear}
                className="button clear-button"
              >
                🗑️ Clear
              </button>
            </div>
          </div>

          {/* Results Section */}
          <div className="results-section">
            <h3>Prediction Results</h3>

            {loading && (
              <div className="loading">
                <div className="spinner"></div>
                <p>Analyzing image...</p>
              </div>
            )}

            {resultImage && (
              <>
                <div className="result-image">
                  <img src={resultImage} alt="Result" />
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

            {!resultImage && !loading && (
              <div className="waiting-message">
                <p>📸 Upload an image to see results</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ImageUpload;