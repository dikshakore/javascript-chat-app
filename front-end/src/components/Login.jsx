import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { toast } from 'react-toastify'
import api from '../utils/api'
import './style.css'

export default function Login() {
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [loading, setLoading] = useState(false)
    const navigate = useNavigate()

    const handleSubmit = async (e) => {
        e.preventDefault()
        setLoading(true)
        
        try {
            const res = await api.post('/auth/login', { email, password })
            
            if (res.data.success) {
                localStorage.setItem('chat-user', JSON.stringify(res.data.user))
                localStorage.setItem('chat-token', res.data.token)
                toast.success('Login successful!')
                navigate('/dashboard')
            } else {
                toast.error(res.data.message)
            }
        } catch (error) {
            toast.error(error.response?.data?.message || 'Login failed')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="form-container">
            <form onSubmit={handleSubmit}>
                <h2>Login here !!</h2>
                <input type="email" placeholder="Email" value={email}
                onChange={(e) => setEmail(e.target.value)} required />
                <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
                <button type="submit" disabled={loading}>{loading ? 'Logging in...' : 'Login'}</button>
                <p>New User? <Link to="/register">Click here to create an account.</Link></p>
            </form>
        </div>
    )
}