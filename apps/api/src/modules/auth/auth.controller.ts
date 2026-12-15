import { Body, Controller, Get, Patch, Post, Inject, Req } from '@nestjs/common';
import { AuthService, type OtpPurpose } from './auth.service';
import { Public } from '../../common/auth';

@Controller('auth')
export class AuthController {
  constructor(@Inject(AuthService) private readonly authService: AuthService) {}

  @Get('me')
  async me(@Req() r: any) {
    return { data: await this.authService.getProfile(r.user.sub) };
  }

  @Patch('me')
  async updateMe(@Req() r: any, @Body() b: any) {
    return { data: await this.authService.updateProfile(r.user.sub, b || {}) };
  }

  @Post('me/password')
  changePassword(@Req() r: any, @Body() b: any) {
    return this.authService.changePassword(r.user.sub, b || {});
  }

  @Public()
  @Post('otp/request')
  requestOtp(@Body() body: { phone: string; purpose?: OtpPurpose }) {
    return this.authService.requestOtp(body.phone, body.purpose || 'LOGIN');
  }

  @Public()
  @Post('register')
  register(@Body() body: { name?: string; email?: string; password?: string }) {
    return this.authService.registerEmail(body || {});
  }

  @Public()
  @Post('login')
  login(@Body() body: { email?: string; password?: string }) {
    return this.authService.loginEmail(body || {});
  }

  @Public()
  @Post('google')
  google(@Body() body: { idToken?: string; credential?: string }) {
    return this.authService.loginGoogle(body.idToken || body.credential || '');
  }

  @Public()
  @Post('otp/verify')
  verifyOtp(@Body() body: { phone: string; otp?: string; code?: string; purpose?: OtpPurpose }) {
    return this.authService.verifyOtp(body.phone, body.otp || body.code || '', body.purpose || 'LOGIN');
  }
}
