import { Type } from 'class-transformer';
import { IsInt, Min } from 'class-validator';

export class AddCartItemDto {
  @Type(() => Number)
  @IsInt()
  @Min(1, { message: 'productId must be a positive integer >0' })
  productId: number;

  @Type(() => Number)
  @IsInt()
  @Min(1, { message: 'quantity must be greater than zero' })
  quantity: number;
}
