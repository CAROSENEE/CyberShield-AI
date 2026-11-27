import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import ClassBadge from '../components/ClassBadge'
import RiskGauge from '../components/RiskGauge'
import ScanResult from '../components/ScanResult'
import { clientUrlProblem } from '../pages/Scanner'
import { passwordProblem, truncate, validEmail } from '../services/format'

const scan = {
  id: 7, url: 'http://paypal.com.evil.top/login', hostname: 'paypal.com.evil.top', risk_score: 82, classification: 'Phishing',
  confidence: null, detection_mode: 'heuristic', created_at: '2026-11-26T10:00:00Z',
  features: { url_length: 33, has_ip_host: 0 }, reasons: [{ severity: 'high', message: 'Brand used on another domain.' }],
  recommendations: ['Do not open this link.'],
}

describe('components', () => {
  it('ClassBadge shows the classification', () => {
    render(<ClassBadge value="Phishing" />)
    expect(screen.getByText('Phishing')).toBeInTheDocument()
  })
  it('RiskGauge exposes score to assistive tech', () => {
    render(<RiskGauge score={82} classification="Phishing" />)
    expect(screen.getByRole('img')).toHaveAccessibleName('Risk score 82 out of 100, Phishing')
  })
  it('ScanResult renders url, reasons, recommendations and heuristic label', () => {
    render(<MemoryRouter><ScanResult scan={scan} /></MemoryRouter>)
    expect(screen.getByTestId('scan-url')).toHaveTextContent(scan.url)
    expect(screen.getByText('Brand used on another domain.')).toBeInTheDocument()
    expect(screen.getByText('Do not open this link.')).toBeInTheDocument()
    expect(screen.getByText('Rule-based heuristic')).toBeInTheDocument()
    expect(screen.getByText('Not available')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /download pdf/i })).toBeInTheDocument()
  })
})

describe('validation helpers', () => {
  it('validates URLs client-side', () => {
    expect(clientUrlProblem('')).toMatch(/enter a url/i)
    expect(clientUrlProblem('ftp://x.com')).toMatch(/http/i)
    expect(clientUrlProblem('a b')).toMatch(/spaces/i)
    expect(clientUrlProblem('https://example.com')).toBe('')
    expect(clientUrlProblem('example.com/path')).toBe('')
  })
  it('validates email and password', () => {
    expect(validEmail('a@b.co')).toBe(true)
    expect(validEmail('nope')).toBe(false)
    expect(passwordProblem('short1')).toBeTruthy()
    expect(passwordProblem('onlyletters')).toBeTruthy()
    expect(passwordProblem('Passw0rd123')).toBe('')
  })
  it('truncates long text', () => {
    expect(truncate('abcdef', 4)).toBe('abc…')
    expect(truncate('abc', 4)).toBe('abc')
  })
})
