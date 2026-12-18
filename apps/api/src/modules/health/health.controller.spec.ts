import { HealthController } from './health.controller'

describe('HealthController', () => {
  it('returns a valid API health response', () => {
    const result = new HealthController().check()
    expect(result.status).toBe('ok')
    expect(result.service).toBe('school-api')
    expect(Number.isNaN(Date.parse(result.timestamp))).toBe(false)
  })
})
