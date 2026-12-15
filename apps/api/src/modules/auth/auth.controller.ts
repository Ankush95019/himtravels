import { Body, Controller, Post, Inject } from '@nestjs/common';
import { AuthService, type OtpPurpose } from './auth.service';
import { Public } from '../../common/auth';

@Controller('auth')
export class AuthController {
  constructor(@Inject(AuthService) private readonly authService: AuthService) {}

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
