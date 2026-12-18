import { ValidationPipe } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { NestFactory } from '@nestjs/core'
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger'
import { AppModule } from './app.module'

async function bootstrap() {
  const app = await NestFactory.create(AppModule)
  const config = app.get(ConfigService)
  app.enableCors({ origin: config.get<string>('WEB_ORIGIN', 'http://localhost:5173'), credentials: true })
  app.setGlobalPrefix('api')
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }))
  const swagger = new DocumentBuilder().setTitle('School Management API').setDescription('REST API for the Universal School Management platform').setVersion('0.1.0').addBearerAuth().addCookieAuth('school_refresh', { type: 'apiKey', in: 'cookie', name: 'school_refresh' }).build()
  SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, swagger))
  await app.listen(config.get<number>('API_PORT', 3000), '0.0.0.0')
}
void bootstrap()
