import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { vi } from 'vitest'
import { AuthProvider } from '../context/AuthContext'
import { ProtectedRoute } from '../components/Guards'
import { Login, Register } from '../pages/AuthPages'
import { api } from '../services/api'

const wrap = (ui, path = '/') => render(
  <MemoryRouter initialEntries={[path]}><AuthProvider>{ui}</AuthProvider></MemoryRouter>)

beforeEach(() => { localStorage.clear(); vi.restoreAllMocks() })

describe('auth pages', () => {
  it('login blocks empty submit and does not call the API', async () => {
    const spy = vi.spyOn(api, 'login')
    wrap(<Login />)
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }))
    expect(await screen.findByText(/valid email/i)).toBeInTheDocument()
    expect(spy).not.toHaveBeenCalled()
  })
  it('login shows server errors', async () => {
    vi.spyOn(api, 'login').mockRejectedValue(new Error('Incorrect email or password.'))
    wrap(<Login />)
    await userEvent.type(screen.getByLabelText('Email'), 'a@b.co')
    await userEvent.type(screen.getByLabelText('Password'), 'wrongpass1')
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Incorrect email or password.')
  })
  it('register validates password strength', async () => {
    const spy = vi.spyOn(api, 'register')
    wrap(<Register />)
    await userEvent.type(screen.getByLabelText('Email'), 'a@b.co')
    await userEvent.type(screen.getByLabelText('Username'), 'alice')
    await userEvent.type(screen.getByLabelText('Password'), 'onlyletters')
    await userEvent.click(screen.getByRole('button', { name: /create account/i }))
    expect(await screen.findByText(/letter and one number/i)).toBeInTheDocument()
    expect(spy).not.toHaveBeenCalled()
  })
  it('successful login stores the token', async () => {
    vi.spyOn(api, 'login').mockResolvedValue({ access_token: 'tok', user: { id: 1, username: 'alice', is_admin: false } })
    wrap(<Routes><Route path="/" element={<Login />} /><Route path="/dashboard" element={<p>dash</p>} /></Routes>)
    await userEvent.type(screen.getByLabelText('Email'), 'a@b.co')
    await userEvent.type(screen.getByLabelText('Password'), 'Passw0rd123')
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }))
    await waitFor(() => expect(localStorage.getItem('cs_token')).toBe('tok'))
    expect(await screen.findByText('dash')).toBeInTheDocument()
  })
})

describe('route protection', () => {
  it('redirects anonymous users to login', async () => {
    wrap(<Routes><Route path="/secret" element={<ProtectedRoute><p>secret</p></ProtectedRoute>} /><Route path="/login" element={<p>login page</p>} /></Routes>, '/secret')
    expect(await screen.findByText('login page')).toBeInTheDocument()
    expect(screen.queryByText('secret')).not.toBeInTheDocument()
  })
})
