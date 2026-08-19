import { Body, Controller, Post, Get } from '@nestjs/common';

import { ReviewService } from './review.service';
import { ReviewDto } from './review.dto';

@Controller('review')
export class ReviewController {
  constructor(private readonly reviewService: ReviewService) {}

  @Post()
  create(@Body() dto: ReviewDto) {
    return this.reviewService.createReview(dto);
  }
  @Get()
  findAllReviews() {
    return this.reviewService.findAll();
  }
}
