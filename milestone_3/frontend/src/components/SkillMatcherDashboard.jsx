// src/components/SkillMatcherDashboard.jsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import ComprehensiveAnalysisResults from './ComprehensiveAnalysisResults.jsx';
import AnalysisHistory from './history/AnalysisHistory.jsx';

const SkillMatcherDashboard = ({ user, onLogout }) => {
    const navigate = useNavigate();
    const [resumeText, setResumeText] = useState('');
    const [jdText, setJdText] = useState('');
    const [resumeFile, setResumeFile] = useState(null);
    const [jobFile, setJobFile] = useState(null);
    const [results, setResults] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [activeTab, setActiveTab] = useState('input');
    const [extractionStatus, setExtractionStatus] = useState({ resume: '', job: '' });
    const [analysisId, setAnalysisId] = useState(null);
    const [ollamaStatus, setOllamaStatus] = useState('checking');
    const [comprehensiveResults, setComprehensiveResults] = useState(null);
    const [showComprehensiveModal, setShowComprehensiveModal] = useState(false);
    const [isComprehensiveLoading, setIsComprehensiveLoading] = useState(false);

    // Sample data for demo
    const sampleResume = `Senior Software Engineer with 5+ years of experience in full-stack development. 
Proficient in Python, JavaScript, React, Node.js, and AWS. 
Experience with Docker, Kubernetes, and microservices architecture.
Strong background in machine learning and data analysis using pandas, numpy, and scikit-learn.
Led teams of 3-5 developers and managed CI/CD pipelines with Jenkins.`;

    const sampleJobDescription = `We are looking for a Senior Full-Stack Developer with 4+ years of experience.
Required skills: JavaScript, React, Node.js, Python, AWS, Docker.
Experience with machine learning and data science is a plus.
Must have experience with agile development and team leadership.
Knowledge of PostgreSQL and MongoDB preferred.`;

    // Check Ollama status on component mount
    React.useEffect(() => {
        const checkOllamaStatus = async () => {
            try {
                const response = await axios.get('/api/analysis/ollama-status');
                setOllamaStatus(response.data.status);
            } catch (error) {
                console.error('Error checking Ollama status:', error);
                setOllamaStatus('unavailable');
            }
        };
        checkOllamaStatus();
    }, []);

    const loadSampleData = () => {
        setResumeText(sampleResume);
        setJdText(sampleJobDescription);
    };

    const clearData = () => {
        setResumeText('');
        setJdText('');
        setResumeFile(null);
        setJobFile(null);
        setResults(null);
        setActiveTab('input');
        setExtractionStatus({ resume: '', job: '' });
        
        // Clear file inputs
        const fileInputs = document.querySelectorAll('input[type="file"]');
        fileInputs.forEach(input => input.value = '');
    };

    const handleLogout = () => {
        if (onLogout) onLogout();
        navigate('/login');
    };

    const handleFileUpload = async (e, type) => {
        const file = e.target.files[0];
        if (!file) return;

        const allowedTypes = ['.txt', '.pdf'];
        const fileExtension = file.name.toLowerCase().slice(file.name.lastIndexOf('.'));
        
        if (!allowedTypes.includes(fileExtension)) {
            alert('Please upload a .txt or .pdf file');
            e.target.value = '';
            return;
        }

        if (type === 'resume') {
            setResumeFile(file);
            setExtractionStatus(prev => ({ ...prev, resume: 'Extracting...' }));
        } else {
            setJobFile(file);
            setExtractionStatus(prev => ({ ...prev, job: 'Extracting...' }));
        }

        if (fileExtension === '.txt') {
            // Handle text files
            const reader = new FileReader();
            reader.onload = (event) => {
                const text = event.target.result;
                if (type === 'resume') {
                    setResumeText(text);
                    setExtractionStatus(prev => ({ ...prev, resume: `✓ Extracted ${text.length} characters` }));
                } else {
                    setJdText(text);
                    setExtractionStatus(prev => ({ ...prev, job: `✓ Extracted ${text.length} characters` }));
                }
            };
            reader.readAsText(file);
        } else if (fileExtension === '.pdf') {
            // Handle PDF files
            if (type === 'resume') {
                setExtractionStatus(prev => ({ 
                    ...prev, 
                    resume: `✓ PDF file ready for analysis: ${file.name}` 
                }));
            } else {
                setExtractionStatus(prev => ({ 
                    ...prev, 
                    job: `✓ PDF file ready for analysis: ${file.name}` 
                }));
            }
        }
    };

    const handleMatch = async () => {
        if ((!resumeText.trim() && !resumeFile) || (!jdText.trim() && !jobFile)) {
            alert('Please provide both a resume and a job description.');
            return;
        }

        setIsLoading(true);
        setResults(null);

        try {
            const formData = new FormData();
            if (resumeFile) {
                formData.append('resume_file', resumeFile);
            } else {
                formData.append('resume_text', resumeText);
            }

            if (jobFile) {
                formData.append('job_description_file', jobFile);
            } else {
                formData.append('job_description_text', jdText);
            }

            const response = await axios.post('/api/analysis/match', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
            });

            setResults(response.data);
            setAnalysisId(response.data.analysis_id);
            setActiveTab('results');
        } catch (error) {
            console.error('Error performing match:', error);
            alert(error.response?.data?.error || 'Failed to perform match. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };

    const getScoreColor = (score) => {
        if (score >= 80) return '#4caf50'; // Green
        if (score >= 60) return '#ff9800'; // Orange
        return '#f44336'; // Red
    };

    const getScoreLabel = (score) => {
        if (score >= 80) return 'Excellent Match';
        if (score >= 60) return 'Good Match';
        if (score >= 40) return 'Fair Match';
        return 'Poor Match';
    };

    const handleComprehensiveAnalysis = async () => {
        if (!resumeText.trim() && !resumeFile) {
            alert('Please provide resume text or upload a resume file for comprehensive analysis.');
            return;
        }

        setIsComprehensiveLoading(true);
        setComprehensiveResults(null);

        try {
            let response;
            
            const formData = new FormData();
            if (resumeFile) {
                formData.append('resume_file', resumeFile);
            }
            if (resumeText.trim()) {
                formData.append('resumeText', resumeText.trim());
            }
            if (jdText.trim()) {
                formData.append('jobDescription', jdText.trim());
            }
            if (jobFile) {
                formData.append('job_file', jobFile);
            }

            response = await axios.post('/api/analysis/comprehensive-analyze', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
            });
            
            setComprehensiveResults(response.data);
            setShowComprehensiveModal(true);
        } catch (error) {
            console.error('Error performing comprehensive analysis:', error);
            alert(error.response?.data?.error || 'Failed to perform comprehensive analysis. Please try again.');
        } finally {
            setIsComprehensiveLoading(false);
        }
    };

    const handleQualityCheck = async () => {
        if (!resumeText.trim() && !resumeFile) {
            alert('Please provide resume text or upload a resume file for quality analysis.');
            return;
        }

        setIsComprehensiveLoading(true);

        try {
            const formData = new FormData();
            if (resumeFile) {
                formData.append('resume_file', resumeFile);
            }
            if (resumeText.trim()) {
                formData.append('resumeText', resumeText.trim());
            }

            const response = await axios.post('/api/analysis/quality-check', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
            });

            const qualityData = {
                comprehensive_analysis: {
                    quality_analysis: response.data
                },
                summary: {
                    overall_quality: response.data.quality_assessment?.overall_score || 0,
                    total_skills_found: 'N/A',
                    career_level: 'Resume Quality Analysis'
                }
            };
            
            setComprehensiveResults(qualityData);
            setShowComprehensiveModal(true);
        } catch (error) {
            console.error('Error performing quality check:', error);
            alert(error.response?.data?.error || 'Failed to perform quality analysis. Please try again.');
        } finally {
            setIsComprehensiveLoading(false);
        }
    };

    return (
        <div className="dashboard-container">
            {/* Floating icons */}
            <div className="login-floating-left">
                <div className="floating-element python-icon">🐍</div>
                <div className="floating-element database-icon">💾</div>
                <div className="floating-element torch-icon">🔦</div>
                <div className="floating-element cyber-icon">🛡️</div>
                <div className="floating-element flask-icon">⚗️</div>
                <div className="floating-element admin-icon">👨‍💼</div>
                <div className="floating-element language-icon">🌐</div>
                <div className="floating-element r-lang-icon">📊</div>
                <div className="floating-element cpp-icon">⚙️</div>
                <div className="floating-element ai-icon">🤖</div>
            </div>
            <div className="login-floating-right">
                <div className="floating-element java-icon">☕</div>
                <div className="floating-element js-icon">🟨</div>
                <div className="floating-element react-icon">⚛️</div>
                <div className="floating-element node-icon">🟢</div>
                <div className="floating-element docker-icon">🐳</div>
                <div className="floating-element git-icon">🌳</div>
                <div className="floating-element analytics-icon">📊</div>
                <div className="floating-element security-icon">🔒</div>
                <div className="floating-element api-icon">🔗</div>
                <div className="floating-element blockchain-icon">⛓️</div>
            </div>

            <div className="dashboard-header">
                <div className="dashboard-header-grid">
                    <div className="header-col dashboard-col">
                        <button 
                            className="nav-button attractive-btn" 
                            onClick={() => navigate('/dashboard')}
                            title="Go to Dashboard"
                        >
                            📊 Dashboard
                        </button>
                    </div>
                    <div className="header-col center-col">
                        <h1 className="centered-heading">AI-Powered Skill Matcher</h1>
                        <p className="centered-subtitle">Advanced skill matching and analysis</p>
                    </div>
                    <div className="header-col history-col">
                        <button 
                            className="nav-button attractive-btn" 
                            onClick={() => setActiveTab('input')}
                            title="Start New Analysis"
                        >
                            📝 New Analysis
                        </button>
                        <button 
                            className="nav-button attractive-btn" 
                            onClick={() => setActiveTab('history')}
                            title="View Analysis History"
                        >
                            📚 Analysis History
                        </button>
                        <button className="logout-button" onClick={handleLogout}>
                            Logout
                        </button>
                    </div>
                </div>
            </div>

            <div className="dashboard-tabs">
                <button
                    className={`tab-button ${activeTab === 'input' ? 'active' : ''}`}
                    onClick={() => setActiveTab('input')}
                >
                    Input & Analysis
                </button>
                <button
                    className={`tab-button ${activeTab === 'results' ? 'active' : ''}`}
                    onClick={() => setActiveTab('results')}
                    disabled={!results && !isLoading}
                >
                    Results
                </button>
                 <button
                    className={`tab-button ${activeTab === 'history' ? 'active' : ''}`}
                    onClick={() => setActiveTab('history')}
                >
                    History
                </button>
            </div>

            {activeTab === 'input' && (
                <div className="input-section">
                    <div className="section-header">
                        <h2>Input Your Data</h2>
                        <div className="action-buttons">
                            <button className="secondary-button" onClick={loadSampleData}>
                                Load Sample Data
                            </button>
                            <button className="secondary-button" onClick={clearData}>
                                Clear All
                            </button>
                        </div>
                    </div>
                    <div className="input-grid">
                        <div className="input-group">
                            <div className="input-header">
                                <label>Resume</label>
                                <div className="file-upload-section">
                                    <input
                                        type="file"
                                        accept=".txt,.pdf"
                                        onChange={(e) => handleFileUpload(e, 'resume')}
                                        className="file-input"
                                        id="resume-file"
                                    />
                                    <label htmlFor="resume-file" className="file-input-label">
                                        📄 Upload PDF/TXT
                                    </label>
                                </div>
                            </div>
                            {resumeFile && (
                                <div className="file-info">
                                    <span className="file-name">📎 {resumeFile.name}</span>
                                    <button
                                        type="button"
                                        className="remove-file"
                                        onClick={() => {
                                            setResumeFile(null);
                                            setExtractionStatus((prev) => ({ ...prev, resume: '' }));
                                            document.getElementById('resume-file').value = '';
                                        }}
                                    >
                                        ✕
                                    </button>
                                </div>
                            )}
                            {extractionStatus.resume && (
                                <div className="extraction-status">{extractionStatus.resume}</div>
                            )}
                            <textarea
                                value={resumeText}
                                onChange={(e) => setResumeText(e.target.value)}
                                placeholder="Paste your resume text here, or upload a PDF/TXT file above..."
                                rows="12"
                                className="large-textarea"
                            />
                            <div className="char-count">
                                {resumeText.length} characters
                                {resumeFile && ` • File: ${resumeFile.name}`}
                            </div>
                        </div>
                        <div className="input-group">
                            <div className="input-header">
                                <label>Job Description</label>
                                <div className="file-upload-section">
                                    <input
                                        type="file"
                                        accept=".txt,.pdf"
                                        onChange={(e) => handleFileUpload(e, 'job')}
                                        className="file-input"
                                        id="job-file"
                                    />
                                    <label htmlFor="job-file" className="file-input-label">
                                        📄 Upload PDF/TXT
                                    </label>
                                </div>
                            </div>
                            {jobFile && (
                                <div className="file-info">
                                    <span className="file-name">📎 {jobFile.name}</span>
                                    <button
                                        type="button"
                                        className="remove-file"
                                        onClick={() => {
                                            setJobFile(null);
                                            setExtractionStatus((prev) => ({ ...prev, job: '' }));
                                            document.getElementById('job-file').value = '';
                                        }}
                                    >
                                        ✕
                                    </button>
                                </div>
                            )}
                            {extractionStatus.job && (
                                <div className="extraction-status">{extractionStatus.job}</div>
                            )}
                            <textarea
                                value={jdText}
                                onChange={(e) => setJdText(e.target.value)}
                                placeholder="Paste the job description text here, or upload a PDF/TXT file above..."
                                rows="12"
                                className="large-textarea"
                            />
                            <div className="char-count">
                                {jdText.length} characters
                                {jobFile && ` • File: ${jobFile.name}`}
                            </div>
                        </div>
                    </div>
                    <div className="ollama-status-container">
                        <div className={`ollama-status ${ollamaStatus}`}>
                            {ollamaStatus === 'available' && <>🤖 <strong>Ollama AI Available</strong> - Advanced semantic analysis enabled</>}
                            {ollamaStatus === 'unavailable' && <>⚠️ <strong>Ollama AI Unavailable</strong> - Using standard analysis only</>}
                            {ollamaStatus === 'checking' && <>🔄 <strong>Checking Ollama Status...</strong></>}
                        </div>
                    </div>
                    <div className="analysis-buttons-container">
                        <div className="primary-analysis-row">
                            <button
                                className="match-button"
                                onClick={handleMatch}
                                disabled={isLoading || isComprehensiveLoading || (!resumeText.trim() && !resumeFile) || (!jdText.trim() && !jobFile)}
                            >
                                {isLoading ? <><span className="spinner"></span>Analyzing...</> : '📊 Quick Analysis & Match'}
                            </button>
                            {ollamaStatus === 'available' && (
                                <button
                                    className="comprehensive-button"
                                    onClick={handleComprehensiveAnalysis}
                                    disabled={isLoading || isComprehensiveLoading || (!resumeText.trim() && !resumeFile)}
                                    title="Advanced semantic analysis with career insights using Ollama AI"
                                >
                                    {isComprehensiveLoading ? <><span className="spinner"></span>AI Processing...</> : '🤖 Comprehensive AI Analysis'}
                                </button>
                            )}
                        </div>
                        <div className="secondary-analysis-row">
                            {ollamaStatus === 'available' && (
                                <button
                                    className="quality-check-button"
                                    onClick={handleQualityCheck}
                                    disabled={isLoading || isComprehensiveLoading || (!resumeText.trim() && !resumeFile)}
                                    title="AI-powered resume quality assessment and improvement suggestions"
                                >
                                    {isComprehensiveLoading ? <><span className="spinner"></span>Checking...</> : '✨ Resume Quality Check'}
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {activeTab === 'results' && (
                <div className="results-section">
                    {isLoading ? (
                        <div className="loading-container">
                            <div className="loading-spinner"></div>
                            <h3>Analyzing your skills...</h3>
                        </div>
                    ) : results ? (
                        <>
                            <div className="results-grid">
                                <div className="result-card score-card">
                                    <h3>Overall Match Score</h3>
                                    <div className="score-circle" style={{ background: `conic-gradient(${getScoreColor(results.summary.overall_score)} ${results.summary.overall_score}%, #e0e0e0 0)` }}>
                                        <span className="score-value">{results.summary.overall_score}%</span>
                                    </div>
                                    <p className="score-label">{getScoreLabel(results.summary.overall_score)}</p>
                                </div>
                                <div className="result-card summary-card">
                                    <h3>Analysis Summary</h3>
                                    <ul>
                                        <li><strong>Matched Skills:</strong> {results.summary.matched_skills_count}</li>
                                        <li><strong>Missing Skills:</strong> {results.summary.missing_skills_count}</li>
                                        <li><strong>Your Extra Skills:</strong> {results.summary.extra_skills_count}</li>
                                    </ul>
                                </div>
                            </div>

                            {results.comparison && results.comparison.length > 0 && (
                                <div className="result-card">
                                    <h3>Skills Matching Summary</h3>
                                    <div className="table-wrapper">
                                        <table className="skills-table">
                                            <thead>
                                                <tr>
                                                    <th>Your Skill</th>
                                                    <th>Job Requirement</th>
                                                    <th>Match Type</th>
                                                    <th>Similarity</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {results.comparison.map((match, index) => (
                                                    <tr key={index}>
                                                        <td>{match.resumeSkill}</td>
                                                        <td>{match.jobSkill}</td>
                                                        <td><span className={`match-badge ${match.matchType?.toLowerCase()}`}>{match.matchType}</span></td>
                                                        <td>
                                                            <div className="similarity-bar-container">
                                                                <div className="similarity-bar" style={{ width: `${match.similarityScore * 100}%`, backgroundColor: getScoreColor(match.similarityScore * 100) }}>
                                                                    {Math.round(match.similarityScore * 100)}%
                                                                </div>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            )}
                        </>
                    ) : (
                        <div className="no-results">
                            <h3>No results to display.</h3>
                            <p>Run an analysis to see your results.</p>
                        </div>
                    )}
                </div>
            )}

            {activeTab === 'history' && (
                <AnalysisHistory user={user} />
            )}

            {showComprehensiveModal && comprehensiveResults && (
                <ComprehensiveAnalysisResults
                    analysisData={comprehensiveResults}
                    onClose={() => {
                        setShowComprehensiveModal(false);
                        setComprehensiveResults(null);
                    }}
                />
            )}
        </div>
    );
};

export default SkillMatcherDashboard;

