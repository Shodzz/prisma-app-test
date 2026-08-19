import { Controller, Delete } from '@nestjs/common';
import { ReviewService } from './review.service';

@Controller('review')
export class ReviewController {
  constructor(private readonly reviewService: ReviewService) {}
  @Delete()
  async deleteReview() {
    return await this.reviewService.deleteReview();
  }
}
