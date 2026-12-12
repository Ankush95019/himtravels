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
  @Post('otp/verify')
  verifyOtp(@Body() body: { phone: string; otp?: string; code?: string; purpose?: OtpPurpose }) {
    return this.authService.verifyOtp(body.phone, body.otp || body.code || '', body.purpose || 'LOGIN');
  }
}
