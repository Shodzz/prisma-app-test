
import { Body, Controller, Post, Get, Delete } from '@nestjs/common';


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
  @Delete()
  }
  async deleteReview() {
    return await this.reviewService.deleteReview();
  }
}
