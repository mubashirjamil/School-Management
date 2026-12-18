import { Test } from '@nestjs/testing'
import { AppModule } from './app.module'
import { PrismaService } from './database/prisma.service'

describe('AppModule dependency wiring', () => {
  it('resolves controllers and providers without starting external services', async () => {
    const previousSecret = process.env.JWT_ACCESS_SECRET
    process.env.JWT_ACCESS_SECRET = 'unit-test-access-secret-that-is-long-enough'
    try {
      const testingModule = await Test.createTestingModule({ imports: [AppModule] })
        .overrideProvider(PrismaService)
        .useValue({})
        .compile()

      expect(testingModule).toBeDefined()
      await testingModule.close()
    } finally {
      if (previousSecret === undefined) delete process.env.JWT_ACCESS_SECRET
      else process.env.JWT_ACCESS_SECRET = previousSecret
    }
  })
})
