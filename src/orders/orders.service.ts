// @ts-expect-error NestJS dependency resolution is provided by the application runtime.
import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateOrderDto } from './dto/update-order.dto';
import { Prisma } from '../../generated/prisma/client';

const ORDER_INCLUDE = {
  user: { select: { id: true, name: true, email: true } },
  items: { include: { product: true }, orderBy: { id: 'asc' as const } },
};

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}
  findAll() {
    return this.prisma.order.findMany({
      include: ORDER_INCLUDE,
      orderBy: { id: 'asc' },
    });
  }
  async findOne(id: number) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: ORDER_INCLUDE,
    });
    if (!order) throw new NotFoundException(`Order ${id} is not Found`);
    return order;
  }

  async update(id: number, dto: UpdateOrderDto) {
    await this.findOne(id);

    if (!dto.status) {
      throw new BadRequestException('status is required to update an order');
    }

    return this.prisma.order.update({
      where: { id },
      data: { status: dto.status },
      include: ORDER_INCLUDE,
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    await this.prisma.order.delete({ where: { id } }); // items cascade
    return { message: `Order ${id} deleted` };
  }
  async checkout(userId: number) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException(`User ${userId} not found`);

    const cart = await this.prisma.cart.findUnique({
      where: { userId },
      include: { items: { include: { product: true } } },
    });

    if (!cart || cart.items.length === 0) {
      throw new UnprocessableEntityException(
        `Cannot checkout: user ${userId} has an empty cart`,
      );
    }

    return this.prisma.$transaction(async (tx) => {
      let totalPrice = new Prisma.Decimal(0);
      const orderItems: {
        productId: number;
        quantity: number;
        price: Prisma.Decimal;
      }[] = [];

      for (const item of cart.items) {
        const product = await tx.product.findUnique({
          where: { id: item.productId },
        });

        if (!product) {
          throw new NotFoundException(`Product ${item.productId} not found`);
        }

        if (product.stock < item.quantity) {
          throw new UnprocessableEntityException(
            `Insufficient stock for "${product.name}": requested ${item.quantity}, available ${product.stock}`,
          );
        }

        totalPrice = totalPrice.plus(product.price.mul(item.quantity));
        orderItems.push({
          productId: product.id,
          quantity: item.quantity,
          price: product.price,
        });
      }

      for (const item of orderItems) {
        const result = await tx.product.updateMany({
          where: { id: item.productId, stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } },
        });

        if (result.count === 0) {
          throw new UnprocessableEntityException(
            `Insufficient stock for product ${item.productId}`,
          );
        }
      }

      const order = await tx.order.create({
        data: {
          userId,
          totalPrice,
          status: 'PENDING',
          items: { create: orderItems },
        },
        include: ORDER_INCLUDE,
      });

      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });

      return order;
    });
  }
}
