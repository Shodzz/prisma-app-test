import { Injectable } from '@nestjs/common';
import { ReviewDto } from './review.dto';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ReviewService {
  constructor(private readonly prisma: PrismaService) {}

  createReview(dto: ReviewDto) {
    return 'hello';
  }
  findAll() {
    return this.prisma.product.findMany({ orderBy: { id: 'asc' } });
  }
  deleteReview() {
    return 'deleted';
  }
}
