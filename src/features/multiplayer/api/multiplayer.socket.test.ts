import { afterEach, describe, expect, it, vi } from 'vitest'
import { io } from 'socket.io-client'
import { environment } from '../../../shared/config/environment.ts'
import { connectMultiplayer } from './multiplayer.socket.ts'

vi.mock('socket.io-client', () => ({
  io: vi.fn(() => ({})),
}))

describe('connectMultiplayer', () => {
  const originalApiUrl = environment.apiUrl
  const originalWsUrl = environment.wsUrl

  afterEach(() => {
    environment.apiUrl = originalApiUrl
    environment.wsUrl = originalWsUrl
    vi.mocked(io).mockClear()
    vi.unstubAllGlobals()
  })

  it('uses environment.wsUrl origin when configured', () => {
    vi.stubGlobal('location', new URL('https://synapse.example.test/multiplayer'))
    environment.apiUrl = '/api'
    environment.wsUrl = 'https://synapse-api.onrender.com'

    connectMultiplayer('jwt-token')

    expect(io).toHaveBeenCalledWith(
      'https://synapse-api.onrender.com/multiplayer',
      {
        auth: { token: 'jwt-token' },
        transports: ['websocket'],
      },
    )
  })

  it('falls back to environment.apiUrl origin when wsUrl is unset', () => {
    vi.stubGlobal('location', new URL('https://synapse.example.test/multiplayer'))
    environment.apiUrl = '/api'
    environment.wsUrl = undefined

    connectMultiplayer('jwt-token')

    expect(io).toHaveBeenCalledWith(
      'https://synapse.example.test/multiplayer',
      {
        auth: { token: 'jwt-token' },
        transports: ['websocket'],
      },
    )
  })
})
