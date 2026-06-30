import { Routes, Route, Navigate } from 'react-router-dom'
import Login from './components/Login'
import Register from './components/Register'
import Dashboard from './components/Dashboard'
import { ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'

function App() {
    const token = localStorage.getItem('chat-token')
    console.log('App.jsx - Token exists:', !!token) // Debug log

    return (
        <>
            <ToastContainer position="top-right" autoClose={3000} />
            <Routes>
                <Route path="/" element={token ? <Navigate to="/dashboard" replace /> : <Navigate to="/login" replace />} />
                <Route path="/login" element={token ? <Navigate to="/dashboard" replace /> : <Login />} />
                <Route path="/register" element={token ? <Navigate to="/dashboard" replace /> : <Register />} />
                <Route path="/dashboard" element={token ? <Dashboard /> : <Navigate to="/login" replace />} />
            </Routes>
        </>
    )
}

export default App