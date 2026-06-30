import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { toast } from 'react-toastify'
import api from '../utils/api'
import './style.css'

export default function Register() {
    const [name, setName] = useState('')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [loading, setLoading] = useState(false)
    const navigate = useNavigate()

    const handleSubmit = async (e) => {
        e.preventDefault()
        setLoading(true)
        
        try {
            const res = await api.post('/auth/register', { name, email, password })
            
            if (res.data.success) {
                localStorage.setItem('chat-user', JSON.stringify(res.data.user))
                localStorage.setItem('chat-token', res.data.token)
                toast.success('Registered successfully!')
                navigate('/dashboard')
            } else {
                toast.error(res.data.message)
            }
        } catch (error) {
            toast.error(error.response?.data?.message || 'Registration failed')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="form-container">
            <form onSubmit={handleSubmit}>
                <h2>Register here !!</h2>
                <input type="text" placeholder="Full Name" value={name} onChange={(e) => setName(e.target.value)} required />
                <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
                <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
                <button type="submit" disabled={loading}>{loading ? 'Registering...' : 'Register'}</button>
                <p>Existing User? <Link to="/login">Click here to Login.</Link></p>
            </form>
        </div>
    )
}