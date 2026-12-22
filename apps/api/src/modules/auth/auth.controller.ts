import { Body, Controller, Get, HttpCode, HttpStatus, Post, Req, Res } from '@nestjs/common'
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger'
import { Throttle } from '@nestjs/throttler'
import type { Request, Response } from 'express'
import { AllowPendingInstitute, Public } from '../../common/auth-metadata'
import { CurrentUser } from '../../common/current-user.decorator'
import type { AuthPrincipal } from './auth.types'
import { AuthService } from './auth.service'
import { LoginDto } from './dto/login.dto'
import { RegisterInstituteDto } from './dto/register-institute.dto'

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post('register')
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  @ApiOperation({ summary: 'Register an institute and its first school administrator' })
  register(@Body() input: RegisterInstituteDto, @Req() request: Request) {
    return this.auth.registerInstitute(input, request.ip)
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOperation({ summary: 'Sign in and create a refresh-token session' })
  async login(@Body() input: LoginDto, @Req() request: Request, @Res({ passthrough: true }) response: Response) {
    const session = await this.auth.login(input, request)
    this.setRefreshCookie(response, session.refreshToken)
    return { accessToken: session.accessToken, tokenType: 'Bearer', user: session.user }
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiCookieAuth('school_refresh')
  @ApiOperation({ summary: 'Rotate the current refresh token' })
  async refresh(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    const session = await this.auth.rotateRefreshToken(this.readRefreshCookie(request), request.ip)
    this.setRefreshCookie(response, session.refreshToken)
    return { accessToken: session.accessToken, tokenType: 'Bearer', user: session.user }
  }

  @Public()
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiCookieAuth('school_refresh')
  @ApiOperation({ summary: 'Revoke the current refresh-token family' })
  async logout(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    await this.auth.revokeRefreshFamily(this.readRefreshCookie(request), request.ip)
    response.clearCookie(this.auth.cookieName, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', path: '/api/auth' })
  }

  @Post('logout-all')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Revoke all refresh-token sessions for the current account' })
  async logoutAll(@CurrentUser() user: AuthPrincipal, @Req() request: Request, @Res({ passthrough: true }) response: Response) {
    await this.auth.revokeAllSessions(user.userId, request.ip)
    response.clearCookie(this.auth.cookieName, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', path: '/api/auth' })
  }

  @Public()
  @Get('plans')
  @ApiOperation({ summary: 'List active subscription plans for registration' })
  plans() { return this.auth.getPlans() }

  @Get('me')
  @AllowPendingInstitute()
  @ApiOperation({ summary: 'Return the current user, institute membership and effective permissions' })
  me(@CurrentUser() user: AuthPrincipal) { return this.auth.profile(user) }

  private setRefreshCookie(response: Response, refreshToken: string) {
    response.cookie(this.auth.cookieName, refreshToken, this.auth.refreshCookieOptions())
  }

  private readRefreshCookie(request: Request): string {
    const cookie = request.headers.cookie?.split(';').map((part) => part.trim()).find((part) => part.startsWith(`${this.auth.cookieName}=`))
    return cookie?.slice(this.auth.cookieName.length + 1) ?? ''
  }
}
