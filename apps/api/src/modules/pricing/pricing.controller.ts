import { Body, Controller, Get, Post, Inject } from '@nestjs/common';
import { PricingService, type QuoteRequestDto } from './pricing.service';
import { Public } from '../../common/auth';

@Controller('pricing')
export class PricingController {
  constructor(@Inject(PricingService) private readonly pricingService: PricingService) {}

  @Public()
  @Get('routes')
  routes() {
    return { data: this.pricingService.listRoutes() };
  }

  @Public()
  @Post('quote')
  quote(@Body() body: QuoteRequestDto) {
    return { data: this.pricingService.quote(body) };
  }

  @Public()
  @Post('quote/all')
  quoteAll(@Body() body: QuoteRequestDto) {
    return { data: this.pricingService.quoteAllCategories(body) };
  }
}
